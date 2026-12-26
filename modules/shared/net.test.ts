import { describe, expect, it, vi } from 'vitest';
import { isBlockedRemoteHost, safeFetchWithRedirectCheck } from './net.ts';

describe('SSRF network guards', () => {
	it('blocks loopback, private, link-local, metadata, internal hosts, and non-http schemes', () => {
		const blocked = [
			'not-a-url',
			'ftp://example.com/file',
			'javascript:alert(1)',
			'http://localhost:8080',
			'http://sub.localhost/test',
			'http://printer.local',
			'http://db.internal',
			'http://127.0.0.1/',
			'http://127.0.1.2/',
			'http://0.0.0.0/',
			'http://10.0.0.5/',
			'http://172.16.0.1/',
			'http://172.31.255.254/',
			'http://192.168.1.10/',
			'http://169.254.169.254/latest/meta-data/',
			'http://100.64.0.1/',
			'http://[::1]/',
			'http://[fe80::1]/',
			'http://[fc00::1]/',
			'http://[::ffff:127.0.0.1]/'
		];
		for (const url of blocked) {
			expect(isBlockedRemoteHost(url), `expected blocked: ${url}`).toBe(true);
		}
	});

	it('allows public http/https URLs', () => {
		expect(isBlockedRemoteHost('https://example.com/blog')).toBe(false);
		expect(isBlockedRemoteHost('https://discord.com/api/webhooks/123/abc')).toBe(false);
		expect(isBlockedRemoteHost('http://8.8.8.8/')).toBe(false);
		expect(isBlockedRemoteHost('https://172.32.0.1/')).toBe(false);
	});

	it('validates redirect hops and blocks redirect to private hosts', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(
				new Response(null, { status: 302, headers: { location: 'https://public.example.com/ok' } })
			)
			.mockResolvedValueOnce(new Response('ok', { status: 200 }));

		const res = await safeFetchWithRedirectCheck(
			'https://start.example.com/',
			{},
			{ fetchImpl: fetchMock }
		);
		expect(res.status).toBe(200);
		expect(fetchMock).toHaveBeenCalledTimes(2);

		const ssrfRedirect = vi.fn<typeof fetch>().mockResolvedValueOnce(
			new Response(null, {
				status: 302,
				headers: { location: 'http://169.254.169.254/latest/meta-data/' }
			})
		);
		await expect(
			safeFetchWithRedirectCheck('https://evil.example.com/', {}, { fetchImpl: ssrfRedirect })
		).rejects.toThrow(/Blocked remote host/i);
	});
});
