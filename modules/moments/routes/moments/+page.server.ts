import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCloudflareEnv } from '#lib/server/cf.ts';
import { listPublicMoments } from '#lib/server/repositories/moments.ts';
import { getSiteSettings } from '#lib/server/repositories/settings.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.db) {
		error(503, 'Database is not available');
	}

	const settings = await getSiteSettings(locals.db, getCloudflareEnv());
	if (!settings.momentsEnabled) {
		error(404, 'Moments is disabled');
	}

	const pageParam = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
	const tag = url.searchParams.get('tag')?.trim() ?? '';

	const result = await listPublicMoments(locals.db, {
		page,
		pageSize: 20,
		tag: tag || undefined
	});

	return {
		...result,
		activeTag: tag
	};
};
