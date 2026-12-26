/**
 * Network safety helpers to prevent Server-Side Request Forgery (SSRF)
 * when fetching user-supplied URLs (webhooks, friend link health checks).
 */

const BLOCKED_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.arpa'];

function isBlockedIpv4(host: string): boolean {
	const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
	if (!match) return false;
	const octets = match.slice(1).map((part) => Number.parseInt(part, 10));
	if (octets.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return true;

	const [a, b] = octets;
	// 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
	if (a === 0 || a === 10 || a === 127) return true;
	// 100.64.0.0/10 (CGNAT)
	if (a === 100 && b >= 64 && b <= 127) return true;
	// 169.254.0.0/16 (link-local / cloud metadata)
	if (a === 169 && b === 254) return true;
	// 172.16.0.0/12 (RFC1918)
	if (a === 172 && b >= 16 && b <= 31) return true;
	// 192.168.0.0/16 (RFC1918)
	if (a === 192 && b === 168) return true;
	// 192.0.2.0/24, 198.18.0.0/15, 224.0.0.0/4+
	if (a === 198 && (b === 18 || b === 19)) return true;
	if (a >= 224) return true;
	return false;
}

function isBlockedIpv6(rawHost: string): boolean {
	const host = rawHost.replace(/^\[|\]$/g, '').toLowerCase();
	if (!host.includes(':')) return false;

	if (host === '::' || host === '::1' || host === '0:0:0:0:0:0:0:1') return true;
	// Unique local (fc00::/7) and link-local (fe80::/10)
	if (/^f[cd][0-9a-f]{2}:/.test(host) || /^fe[89ab][0-9a-f]:/.test(host)) return true;
	// IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
	const mapped = host.match(/^::ffff:(.+)$/);
	if (mapped) {
		const tail = mapped[1];
		if (isBlockedIpv4(tail)) return true;
		// Hex form like ::ffff:7f00:0001
		const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
		if (hexMatch) {
			const hi = Number.parseInt(hexMatch[1], 16);
			const lo = Number.parseInt(hexMatch[2], 16);
			const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
			if (isBlockedIpv4(ipv4)) return true;
		}
		return true;
	}
	return false;
}

/**
 * Returns `true` when `urlStr` is invalid, uses a non-http(s) scheme,
 * or targets a loopback, private, link-local, or internal hostname/IP.
 */
export function isBlockedRemoteHost(urlStr: string): boolean {
	let parsed: URL;
	try {
		parsed = new URL(urlStr.trim());
	} catch {
		return true;
	}

	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		return true;
	}

	const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '');
	if (!hostname) return true;
	if (hostname === 'localhost') return true;
	if (BLOCKED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return true;
	if (isBlockedIpv4(hostname)) return true;
	if (isBlockedIpv6(hostname)) return true;

	return false;
}

/**
 * Fetches an external URL safely by validating every redirect hop against `isBlockedRemoteHost`
 * and enforcing a strict timeout.
 */
export async function safeFetchWithRedirectCheck(
	urlStr: string,
	init: RequestInit = {},
	options: { maxRedirects?: number; timeoutMs?: number; fetchImpl?: typeof fetch } = {}
): Promise<Response> {
	const maxRedirects = options.maxRedirects ?? 3;
	const timeoutMs = options.timeoutMs ?? 5000;
	const fetchImpl = options.fetchImpl ?? fetch;

	let currentUrl = urlStr.trim();
	for (let hop = 0; hop <= maxRedirects; hop += 1) {
		if (isBlockedRemoteHost(currentUrl)) {
			throw new Error('Blocked remote host.');
		}

		const response = await fetchImpl(currentUrl, {
			...init,
			redirect: 'manual',
			signal: init.signal ?? AbortSignal.timeout(timeoutMs)
		});

		const location = response.headers.get('location');
		if (response.status >= 300 && response.status < 400 && location) {
			if (hop === maxRedirects) {
				throw new Error('Too many redirects.');
			}
			currentUrl = new URL(location, currentUrl).toString();
			continue;
		}

		return response;
	}

	throw new Error('Too many redirects.');
}
