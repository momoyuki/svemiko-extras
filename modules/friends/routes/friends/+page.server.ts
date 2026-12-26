import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { normalizeSiteUrl } from '#lib/seo.ts';
import { invalidateBlogCache } from '#lib/server/cache.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import {
	checkFriendApplyRateLimit,
	createFriend,
	FriendValidationError,
	listPublicFriendsGrouped
} from '#lib/server/repositories/friends.ts';
import { applySettingsToEnv, getSiteSettings } from '#lib/server/repositories/settings.ts';
import {
	getTurnstileSiteKey,
	isTurnstileEnabled,
	verifyTurnstileToken
} from '#lib/server/turnstile.ts';
import { runInBackground, sendWebhookNotification } from '#lib/server/webhook.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.db) {
		error(503, 'Database is not available');
	}

	const rawEnv = getCloudflareEnv();
	const settings = await getSiteSettings(locals.db, rawEnv);
	if (!settings.friendsEnabled) {
		error(404, 'Friend links are disabled');
	}

	const env = applySettingsToEnv(rawEnv, settings);
	const groups = await listPublicFriendsGrouped(locals.db);

	return {
		groups,
		allowApply: settings.friendsAllowApply,
		turnstileSiteKey: getTurnstileSiteKey(env)
	};
};

export const actions: Actions = {
	apply: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });

		const rawEnv = getCloudflareEnv();
		const settings = await getSiteSettings(locals.db, rawEnv);
		if (!settings.friendsEnabled || !settings.friendsAllowApply) {
			return fail(403, { error: 'Friend link applications are currently closed.' });
		}

		const clientKey = request.headers.get('cf-connecting-ip') ?? 'local';
		if (!checkFriendApplyRateLimit(clientKey)) {
			return fail(429, { error: 'Too many applications. Please try again later.' });
		}

		const env = applySettingsToEnv(rawEnv, settings);
		const formData = await request.formData();

		if (isTurnstileEnabled(env)) {
			const token = String(formData.get('cf-turnstile-response') ?? '');
			const verification = await verifyTurnstileToken({
				token,
				secretKey: env.TURNSTILE_SECRET_KEY!,
				remoteIp: request.headers.get('cf-connecting-ip')
			});
			if (!verification.ok) {
				return fail(400, {
					error: verification.error ?? 'Human verification failed. Please try again.'
				});
			}
		}

		const name = String(formData.get('name') ?? '');
		const targetUrl = String(formData.get('url') ?? '');
		const avatarUrl = String(formData.get('avatarUrl') ?? '');
		const description = String(formData.get('description') ?? '');
		const applicantEmail = String(formData.get('applicantEmail') ?? '');

		try {
			const created = await createFriend(locals.db, {
				name,
				url: targetUrl,
				avatarUrl,
				description,
				applicantEmail,
				status: 'pending'
			});

			const siteUrl = normalizeSiteUrl(env.SITE_URL, url.origin);
			await invalidateBlogCache([url.origin, siteUrl], { paths: ['/friends'] });

			if (settings.webhookUrl && settings.webhookOnFriendApply) {
				runInBackground(
					sendWebhookNotification({
						webhookUrl: settings.webhookUrl,
						event: 'friend_apply',
						title: `New Friend Link Application: ${created.name}`,
						message: `${created.url}${created.description ? ` — ${created.description}` : ''}`,
						url: `${siteUrl}/admin/friends`
					})
				);
			}

			return { success: 'Application submitted! It will appear once approved.' };
		} catch (err) {
			if (err instanceof FriendValidationError) {
				return fail(err.status, { error: err.message });
			}
			throw err;
		}
	}
};
