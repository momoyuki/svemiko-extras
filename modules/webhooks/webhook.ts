import { isBlockedRemoteHost } from './net.ts';

export type WebhookEventType = 'comment' | 'guestbook' | 'friend_apply';

export interface WebhookNotificationPayload {
	webhookUrl: string;
	event: WebhookEventType;
	title: string;
	message: string;
	url?: string;
}

function formatWebhookBody(payload: WebhookNotificationPayload): Record<string, unknown> {
	const textLine = payload.url
		? `${payload.title}\n${payload.message}\n${payload.url}`
		: `${payload.title}\n${payload.message}`;

	let host: string;
	try {
		host = new URL(payload.webhookUrl).hostname.toLowerCase();
	} catch {
		host = '';
	}

	if (host === 'discord.com' || host.endsWith('.discord.com') || host === 'discordapp.com') {
		return {
			content: textLine.slice(0, 1900)
		};
	}

	if (host === 'hooks.slack.com') {
		return {
			text: textLine.slice(0, 3000)
		};
	}

	return {
		event: payload.event,
		title: payload.title,
		message: payload.message,
		url: payload.url ?? null,
		timestamp: new Date().toISOString()
	};
}

/**
 * Dispatches an outbound webhook notification for Discord, Slack, or generic JSON endpoints.
 * Enforces SSRF protection and never throws on network failures.
 */
export async function sendWebhookNotification(
	payload: WebhookNotificationPayload,
	fetchImpl: typeof fetch = fetch
): Promise<boolean> {
	const target = payload.webhookUrl.trim();
	if (!target || isBlockedRemoteHost(target)) {
		return false;
	}

	try {
		const res = await fetchImpl(target, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'User-Agent': 'svemiko-webhook/1.0'
			},
			body: JSON.stringify(formatWebhookBody(payload)),
			redirect: 'error',
			signal: AbortSignal.timeout(4000)
		});
		return res.ok;
	} catch {
		return false;
	}
}

/**
 * Safely schedules a background promise via Cloudflare Workers `waitUntil` when available,
 * without crashing in local Node/Vitest environments.
 */
export function runInBackground(promise: Promise<unknown>): void {
	const safePromise = promise.catch(() => {});
	void import('cloudflare:workers')
		.then((mod) => {
			if (typeof mod.waitUntil === 'function') {
				mod.waitUntil(safePromise);
			}
		})
		.catch(() => {
			// Running outside Workers runtime; promise already has catch handler.
		});
}
