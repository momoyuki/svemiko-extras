import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { normalizeSiteUrl } from '#lib/seo.ts';
import { invalidateBlogCache } from '#lib/server/cache.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import {
	CustomPageValidationError,
	getPageById,
	updatePage,
	type PageStatus
} from '#lib/server/repositories/pages.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.db) error(503, 'Database is not available');
	const item = await getPageById(locals.db, params.id);
	if (!item) error(404, 'Page not found');
	return { item };
};

export const actions: Actions = {
	default: async ({ params, request, locals, url }) => {
		if (!locals.db) return fail(503, { error: 'Database is not available.', values: undefined });
		const existing = await getPageById(locals.db, params.id);
		if (!existing) return fail(404, { error: 'Page not found.', values: undefined });

		const formData = await request.formData();
		const title = String(formData.get('title') ?? '');
		const slug = String(formData.get('slug') ?? '');
		const summary = String(formData.get('summary') ?? '');
		const contentMd = String(formData.get('contentMd') ?? '');
		const showInNav = formData.get('showInNav') === 'true';
		const navOrder = Number.parseInt(String(formData.get('navOrder') ?? '0'), 10) || 0;
		const status: PageStatus = formData.get('status') === 'published' ? 'published' : 'draft';

		try {
			const updated = await updatePage(locals.db, params.id, {
				title,
				slug,
				summary,
				contentMd,
				showInNav,
				navOrder,
				status
			});
			const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
			await invalidateBlogCache([url.origin, siteUrl], {
				paths: [`/${existing.slug}`, updated ? `/${updated.slug}` : ''].filter(Boolean)
			});
		} catch (err) {
			if (err instanceof CustomPageValidationError) {
				return fail(err.status, {
					error: err.message,
					values: { title, slug, summary, contentMd, showInNav, navOrder }
				});
			}
			throw err;
		}

		redirect(303, '/admin/pages');
	}
};
