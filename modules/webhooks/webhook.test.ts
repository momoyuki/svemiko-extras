import { describe, expect, it, vi } from 'vitest';
import { sendWebhookNotification } from './webhook.ts';

describe('webhook notifications', () => {
	it('blocks private/SSRF URLs without calling fetch', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		const ok = await sendWebhookNotification(
			{
				webhookUrl: 'http://127.0.0.1:9000/hook',
				event: 'comment',
				title: 'New comment',
				message: 'Hello'
			},
			fetchMock
		);
		expect(ok).toBe(false);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('formats Discord, Slack, and generic JSON payloads properly', async () => {
		const calls: Array<{ url: string; body: Record<string, unknown>; redirect?: RequestRedirect }> =
			[];
		const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
			calls.push({
				url: String(url),
				body: JSON.parse(String(init?.body ?? '{}')),
				redirect: init?.redirect
			});
			return new Response('ok', { status: 200 });
		});

		await sendWebhookNotification(
			{
				webhookUrl: 'https://discord.com/api/webhooks/123/token',
				event: 'comment',
				title: 'New Comment',
				message: 'Hi!',
				url: 'https://blog.example.com/posts/hi'
			},
			fetchMock
		);
		expect(calls[0].body).toHaveProperty('content');
		expect(calls[0].redirect).toBe('error');

		await sendWebhookNotification(
			{
				webhookUrl: 'https://hooks.slack.com/services/T0/B0/X',
				event: 'guestbook',
				title: 'New Postcard',
				message: 'Nice site!'
			},
			fetchMock
		);
		expect(calls[1].body).toHaveProperty('text');

		await sendWebhookNotification(
			{
				webhookUrl: 'https://notify.example.com/hook',
				event: 'friend_apply',
				title: 'Friend Link Request',
				message: 'Example Blog'
			},
			fetchMock
		);
		expect(calls[2].body).toMatchObject({
			event: 'friend_apply',
			title: 'Friend Link Request',
			message: 'Example Blog'
		});
	});
});
