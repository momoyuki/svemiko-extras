import { beforeEach, describe, expect, it } from 'vitest';
import { upsertGitHubUser } from '../auth.ts';
import { getDb, type Database } from '../db/index.ts';
import { createTestD1 } from '../db/test-utils.ts';
import {
	createMoment,
	deleteMoment,
	listAdminMoments,
	listPublicMoments,
	MomentValidationError,
	updateMoment
} from './moments.ts';

describe('moments repository', () => {
	let db: Database;
	let authorId: string;

	beforeEach(async () => {
		db = getDb(createTestD1());
		authorId = (await upsertGitHubUser(db, { id: 1, login: 'owner' }, '1')).id;
	});

	it('creates, filters by tag, pins, updates, and deletes moments with URL sanitization', async () => {
		await expect(createMoment(db, authorId, { contentMd: '   ' })).rejects.toBeInstanceOf(
			MomentValidationError
		);

		const m1 = await createMoment(db, authorId, {
			contentMd: 'Hello **Moments**!',
			images: ['https://example.com/a.jpg', 'javascript:alert(1)'],
			mood: 'happy',
			location: 'Bangkok',
			tags: ['life', 'Life', 'dev'],
			status: 'published',
			createdAt: new Date('2026-12-01T00:00:00Z')
		});
		expect(m1.images).toEqual(['https://example.com/a.jpg']);
		expect(m1.tags).toEqual(['life', 'dev']);

		const m2 = await createMoment(db, authorId, {
			contentMd: 'Pinned thought',
			pinned: true,
			status: 'published',
			createdAt: new Date('2026-11-01T00:00:00Z')
		});
		await createMoment(db, authorId, { contentMd: 'Secret draft', status: 'draft' });

		const pub = await listPublicMoments(db);
		expect(pub.total).toBe(2);
		expect(pub.items.map((m) => m.id)).toEqual([m2.id, m1.id]);
		expect(pub.allTags).toEqual(['dev', 'life']);

		const filtered = await listPublicMoments(db, { tag: 'DEV' });
		expect(filtered.items.map((m) => m.id)).toEqual([m1.id]);

		const updated = await updateMoment(db, m1.id, { pinned: false, mood: 'coffee' });
		expect(updated?.mood).toBe('coffee');

		const admin = await listAdminMoments(db);
		expect(admin.stats).toEqual({ total: 3, published: 2, draft: 1 });

		expect(await deleteMoment(db, m2.id)).toBe(true);
		expect(await deleteMoment(db, 'missing')).toBe(false);
	});
});
