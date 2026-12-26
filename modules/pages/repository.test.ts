import { beforeEach, describe, expect, it } from 'vitest';
import { upsertGitHubUser } from '../auth.ts';
import { getDb, type Database } from '../db/index.ts';
import { createTestD1 } from '../db/test-utils.ts';
import { createPost } from './posts.ts';
import {
	createPage,
	CustomPageValidationError,
	deletePage,
	getPublishedPageBySlug,
	listNavPages,
	updatePage
} from './pages.ts';

describe('custom pages repository', () => {
	let db: Database;
	let authorId: string;

	beforeEach(async () => {
		db = getDb(createTestD1());
		authorId = (await upsertGitHubUser(db, { id: 1, login: 'owner' }, '1')).id;
	});

	it('rejects reserved and conflicting slugs, lists nav pages, and updates/deletes', async () => {
		await expect(
			createPage(db, authorId, { title: 'Admin', slug: 'admin', contentMd: 'no' })
		).rejects.toBeInstanceOf(CustomPageValidationError);

		await createPost(db, authorId, {
			title: 'Existing',
			slug: 'my-post',
			contentMd: 'post body',
			status: 'published'
		});
		await expect(
			createPage(db, authorId, { title: 'Dup', slug: 'my-post', contentMd: 'conflict' })
		).rejects.toMatchObject({ status: 409 });

		const page = await createPage(db, authorId, {
			title: 'Now',
			slug: 'now',
			contentMd: '## What I am doing now',
			status: 'published',
			showInNav: true,
			navOrder: 1
		});
		expect(page.slug).toBe('now');
		expect((await listNavPages(db)).map((p) => p.slug)).toEqual(['now']);
		expect((await getPublishedPageBySlug(db, 'now'))?.title).toBe('Now');

		const updated = await updatePage(db, page.id, { showInNav: false, title: 'Now 2026' });
		expect(updated?.title).toBe('Now 2026');
		expect(await listNavPages(db)).toEqual([]);

		expect(await deletePage(db, page.id)).toBe(true);
		expect(await getPublishedPageBySlug(db, 'now')).toBeNull();
	});
});
