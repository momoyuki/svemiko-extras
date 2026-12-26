import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { RESERVED_ROOT_SLUGS } from '#lib/permalink.ts';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import { loadPostDetailPage, postDetailActions } from '#lib/server/post-page.ts';
import { getPublishedPageBySlug } from '#lib/server/repositories/pages.ts';
import { getSiteSettings } from '#lib/server/repositories/settings.ts';

export const load: PageServerLoad = async ({ params, locals, url, cookies, setHeaders }) => {
	if (RESERVED_ROOT_SLUGS.has(params.slug.toLowerCase()) || params.slug.includes('.')) {
		error(404, 'Not found');
	}

	if (locals.db) {
		const settings = await getSiteSettings(locals.db, getCloudflareEnv());
		if (settings.pagesEnabled) {
			const customPage = await getPublishedPageBySlug(locals.db, params.slug);
			if (customPage) {
				return {
					kind: 'page' as const,
					customPage
				};
			}
		}
	}

	const postData = await loadPostDetailPage({
		slug: params.slug,
		locals,
		url,
		cookies,
		setHeaders
	});
	return {
		kind: 'post' as const,
		...postData
	};
};

export const actions: Actions = postDetailActions;
