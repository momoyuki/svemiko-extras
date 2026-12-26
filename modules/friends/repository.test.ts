import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb, type Database } from '../db/index.ts';
import { createTestD1 } from '../db/test-utils.ts';
import {
	checkFriendLinkHealth,
	countPendingFriends,
	createFriend,
	deleteFriend,
	FriendValidationError,
	listAdminFriends,
	listPublicFriendsGrouped,
	updateFriend
} from './friends.ts';

describe('friends repository', () => {
	let db: Database;

	beforeEach(() => {
		db = getDb(createTestD1());
	});

	it('validates URLs, rejects duplicates, supports moderation queue and SSRF-safe health checks', async () => {
		await expect(
			createFriend(db, { name: 'Bad', url: 'javascript:alert(1)' })
		).rejects.toBeInstanceOf(FriendValidationError);

		const f1 = await createFriend(db, {
			name: 'OpenRin',
			url: 'https://openrin.org/',
			groupName: 'Tech',
			description: 'Edge blog',
			status: 'approved'
		});
		const f2 = await createFriend(db, {
			name: 'Pending Blog',
			url: 'https://pending.example.com',
			status: 'pending'
		});

		await expect(
			createFriend(db, { name: 'Dup', url: 'https://openrin.org' })
		).rejects.toMatchObject({ status: 409 });

		expect(await countPendingFriends(db)).toBe(1);
		const grouped = await listPublicFriendsGrouped(db);
		expect(grouped).toHaveLength(1);
		expect(grouped[0].name).toBe('Tech');
		expect(grouped[0].items.map((i) => i.id)).toEqual([f1.id]);

		await updateFriend(db, f2.id, { status: 'approved', groupName: 'Friends' });
		expect(await countPendingFriends(db)).toBe(0);

		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(new Response(null, { status: 200 }));
		const code = await checkFriendLinkHealth(db, f1.id, fetchMock);
		expect(code).toBe(200);

		const admin = await listAdminFriends(db);
		expect(admin.stats).toEqual({ total: 2, approved: 2, pending: 0, hidden: 0 });
		expect(admin.items.find((i) => i.id === f1.id)?.lastCheckStatus).toBe(200);

		expect(await deleteFriend(db, f2.id)).toBe(true);
	});
});
