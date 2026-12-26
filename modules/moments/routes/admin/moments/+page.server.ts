import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { normalizeSiteUrl } from '#lib/seo.ts';
import { invalidateBlogCache } from '#lib/server/cache.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import {
	createMoment,
	deleteMoment,
	listAdminMoments,
	MomentValidationError,
	updateMoment,
	type MomentStatus
} from '#lib/server/repositories/moments.ts';

function splitLines(raw: string): string[] {
	return raw
		.split(/[\n,]+/)
		.map((s) => s.trim())
		.filter(Boolean);
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.db) {
		error(503, 'Database is not available');
	}
	const rawStatus = url.searchParams.get('status');
	const status: 'all' | MomentStatus =
		rawStatus === 'published' || rawStatus === 'draft' ? rawStatus : 'all';

	const result = await listAdminMoments(locals.db, { status });
	return {
		...result,
		status,
		r2Enabled: Boolean(getCloudflareEnv().MEDIA)
	};
};

export const actions: Actions = {
	create: async ({ request, locals, url }) => {
		if (!locals.db || !locals.user) return fail(503, { error: 'Service unavailable.' });

		const formData = await request.formData();
		const contentMd = String(formData.get('contentMd') ?? '');
		const images = splitLines(String(formData.get('images') ?? ''));
		const tags = splitLines(String(formData.get('tags') ?? ''));
		const mood = String(formData.get('mood') ?? '');
		const location = String(formData.get('location') ?? '');
		const pinned = formData.get('pinned') === 'true';
		const status: MomentStatus = formData.get('status') === 'draft' ? 'draft' : 'published';

		try {
			await createMoment(locals.db, locals.user.id, {
				contentMd,
				images,
				tags,
				mood,
				location,
				pinned,
				status
			});
			const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
			await invalidateBlogCache([url.origin, siteUrl], { paths: ['/moments'] });
			return { success: 'Moment posted!' };
		} catch (err) {
			if (err instanceof MomentValidationError) {
				return fail(err.status, { error: err.message });
			}
			throw err;
		}
	},

	togglePin: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const pinned = formData.get('pinned') === 'true';
		if (!id) return fail(400, { error: 'Missing moment ID.' });

		await updateMoment(locals.db, id, { pinned });
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: ['/moments'] });
		return { success: 'Updated.' };
	},

	toggleStatus: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		const status: MomentStatus = formData.get('status') === 'published' ? 'published' : 'draft';
		if (!id) return fail(400, { error: 'Missing moment ID.' });

		await updateMoment(locals.db, id, { status });
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: ['/moments'] });
		return { success: 'Status updated.' };
	},

	delete: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '').trim();
		if (!id) return fail(400, { error: 'Missing moment ID.' });

		await deleteMoment(locals.db, id);
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: ['/moments'] });
		return { success: 'Moment deleted.' };
	}
};
