import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { normalizeSiteUrl } from '#lib/seo.ts';
import { invalidateBlogCache } from '#lib/server/cache.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import {
	deletePage,
	getPageById,
	listAdminPages,
	updatePage
} from '#lib/server/repositories/pages.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.db) error(503, 'Database is not available');
	const items = await listAdminPages(locals.db);
	return { pages: items };
};

export const actions: Actions = {
	toggleStatus: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const id = String((await request.formData()).get('id') ?? '').trim();
		const existing = id ? await getPageById(locals.db, id) : null;
		if (!existing) return fail(404, { error: 'Page not found.' });

		await updatePage(locals.db, id, {
			status: existing.status === 'published' ? 'draft' : 'published'
		});
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: [`/${existing.slug}`] });
		return { success: 'Updated.' };
	},

	delete: async ({ request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.' });
		const id = String((await request.formData()).get('id') ?? '').trim();
		const existing = id ? await getPageById(locals.db, id) : null;
		if (!existing) return fail(404, { error: 'Page not found.' });

		await deletePage(locals.db, id);
		const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
		await invalidateBlogCache([url.origin, siteUrl], { paths: [`/${existing.slug}`] });
		return { success: 'Page deleted.' };
	}
};
