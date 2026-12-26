import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { normalizeSiteUrl } from '#lib/seo.ts';
import { invalidateBlogCache } from '#lib/server/cache.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import {
	checkFriendLinkHealth,
	createFriend,
	deleteFriend,
	FriendValidationError,
	listAdminFriends,
	updateFriend,
	type FriendStatus
} from '#lib/server/repositories/friends.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.db) error(503, 'Database is not available');
	const rawStatus = url.searchParams.get('status');
	const status: 'all' | FriendStatus =
		rawStatus === 'approved' || rawStatus === 'pending' || rawStatus === 'hidden'
			? rawStatus
			: 'all';
	const result = await listAdminFriends(locals.db, { status });
	return { ...result, status };
};

export const actions: Actions = {
	create: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		try {
			await createFriend(locals.db, {
				name: String(formData.get('name') ?? ''),
				url: String(formData.get('url') ?? ''),
				avatarUrl: String(formData.get('avatarUrl') ?? ''),
				description: String(formData.get('description') ?? ''),
				groupName: String(formData.get('groupName') ?? 'Friends'),
				sortOrder: Number.parseInt(String(formData.get('sortOrder') ?? '0'), 10) || 0,
				status: 'approved'
			});
			const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
			await invalidateBlogCache([url.origin, siteUrl], { paths: ['/friends'] });
			return { success: 'Friend link added.' };
		} catch (err) {
			if (err instanceof FriendValidationError) return fail(err.status, { error: err.message });
			throw err;
		}
	},

	setStatus: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const raw = String(formData.get('status') ?? 'approved');
		const status: FriendStatus = raw === 'pending' || raw === 'hidden' ? raw : 'approved';
		if (!id) return fail(400, { error: 'Missing ID.' });
		await updateFriend(locals.db, id, { status });
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: ['/friends'] });
		return { success: 'Status updated.' };
	},

	checkHealth: async ({ request, locals }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id) return fail(400, { error: 'Missing ID.' });
		const status = await checkFriendLinkHealth(locals.db, id);
		return { success: `Health check complete (HTTP ${status || 'ERR'}).` };
	},

	delete: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id) return fail(400, { error: 'Missing ID.' });
		await deleteFriend(locals.db, id);
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: ['/friends'] });
		return { success: 'Friend link deleted.' };
	}
};
