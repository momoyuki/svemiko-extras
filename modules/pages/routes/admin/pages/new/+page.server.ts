import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { normalizeSiteUrl } from '#lib/seo.ts';
import { invalidateBlogCache } from '#lib/server/cache.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import {
	createPage,
	CustomPageValidationError,
	type PageStatus
} from '#lib/server/repositories/pages.ts';

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		if (!locals.db || !locals.user)
			return fail(503, { error: 'Service unavailable.', values: undefined });

		const formData = await request.formData();
		const title = String(formData.get('title') ?? '');
		const slug = String(formData.get('slug') ?? '');
		const summary = String(formData.get('summary') ?? '');
		const contentMd = String(formData.get('contentMd') ?? '');
		const showInNav = formData.get('showInNav') === 'true';
		const navOrder = Number.parseInt(String(formData.get('navOrder') ?? '0'), 10) || 0;
		const status: PageStatus = formData.get('status') === 'published' ? 'published' : 'draft';

		try {
			const created = await createPage(locals.db, locals.user.id, {
				title,
				slug,
				summary,
				contentMd,
				showInNav,
				navOrder,
				status
			});
			const siteUrl = normalizeSiteUrl(getCloudflareEnv().SITE_URL, url.origin);
			await invalidateBlogCache([url.origin, siteUrl], { paths: [`/${created.slug}`] });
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
