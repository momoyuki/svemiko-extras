import { asc, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/index.ts';
import { friends, type FriendRow } from '../db/schema.ts';
import { sanitizeUrl } from '../markdown.ts';
import { isBlockedRemoteHost, safeFetchWithRedirectCheck } from '../net.ts';

export type FriendStatus = 'approved' | 'pending' | 'hidden';

export interface FriendItem {
	id: string;
	name: string;
	url: string;
	avatarUrl: string | null;
	description: string;
	groupName: string;
	sortOrder: number;
	status: FriendStatus;
	applicantEmail: string | null;
	lastCheckedAt: Date | null;
	lastCheckStatus: number | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface FriendGroup {
	name: string;
	items: FriendItem[];
}

export class FriendValidationError extends Error {
	readonly status: number;

	constructor(message: string, status = 400) {
		super(message);
		this.name = 'FriendValidationError';
		this.status = status;
	}
}

const applyRateCache = new Map<string, number[]>();
const APPLY_RATE_WINDOW_MS = 10 * 60 * 1000;
const APPLY_RATE_MAX = 3;

export function checkFriendApplyRateLimit(key: string, nowMs = Date.now()): boolean {
	// Keep in-memory rate-limit map bounded.
	if (applyRateCache.size > 500) {
		applyRateCache.clear();
	}
	const prev = (applyRateCache.get(key) ?? []).filter((ts) => nowMs - ts < APPLY_RATE_WINDOW_MS);
	if (prev.length >= APPLY_RATE_MAX) {
		applyRateCache.set(key, prev);
		return false;
	}
	prev.push(nowMs);
	applyRateCache.set(key, prev);
	return true;
}

function normalizeHttpUrl(raw: string, label: string): string {
	const safe = sanitizeUrl(raw.trim());
	if (!safe || !/^https?:\/\//i.test(safe)) {
		throw new FriendValidationError(`${label} must be a valid http:// or https:// URL.`);
	}
	try {
		const parsed = new URL(safe);
		return parsed.toString().replace(/\/$/, parsed.pathname === '/' ? '' : '/');
	} catch {
		throw new FriendValidationError(`${label} must be a valid URL.`);
	}
}

function toFriendItem(row: FriendRow): FriendItem {
	return {
		id: row.id,
		name: row.name,
		url: row.url,
		avatarUrl: row.avatarUrl,
		description: row.description,
		groupName: row.groupName,
		sortOrder: row.sortOrder,
		status: row.status,
		applicantEmail: row.applicantEmail,
		lastCheckedAt: row.lastCheckedAt,
		lastCheckStatus: row.lastCheckStatus,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt
	};
}

export async function listPublicFriendsGrouped(db: Database): Promise<FriendGroup[]> {
	const rows = await db
		.select()
		.from(friends)
		.where(eq(friends.status, 'approved'))
		.orderBy(asc(friends.groupName), asc(friends.sortOrder), desc(friends.createdAt));

	const groupMap = new Map<string, FriendItem[]>();
	for (const row of rows) {
		const item = toFriendItem(row);
		const list = groupMap.get(item.groupName) ?? [];
		list.push(item);
		groupMap.set(item.groupName, list);
	}

	return [...groupMap.entries()].map(([name, items]) => ({ name, items }));
}

export async function listAdminFriends(
	db: Database,
	options: { status?: 'all' | FriendStatus } = {}
): Promise<{
	items: FriendItem[];
	stats: { total: number; approved: number; pending: number; hidden: number };
}> {
	const allRows = await db.select({ status: friends.status }).from(friends);
	const stats = {
		total: allRows.length,
		approved: allRows.filter((r) => r.status === 'approved').length,
		pending: allRows.filter((r) => r.status === 'pending').length,
		hidden: allRows.filter((r) => r.status === 'hidden').length
	};

	const whereClause =
		options.status === 'approved' || options.status === 'pending' || options.status === 'hidden'
			? eq(friends.status, options.status)
			: undefined;

	const rows = await db
		.select()
		.from(friends)
		.where(whereClause)
		.orderBy(asc(friends.sortOrder), desc(friends.createdAt));

	return {
		items: rows.map(toFriendItem),
		stats
	};
}

export async function countPendingFriends(db: Database): Promise<number> {
	const row = (
		await db
			.select({ count: sql<number>`count(*)` })
			.from(friends)
			.where(eq(friends.status, 'pending'))
	)[0];
	return Number(row?.count ?? 0);
}

export async function createFriend(
	db: Database,
	input: {
		name: string;
		url: string;
		avatarUrl?: string;
		description?: string;
		groupName?: string;
		sortOrder?: number;
		status?: FriendStatus;
		applicantEmail?: string;
	},
	now = new Date()
): Promise<FriendItem> {
	const name = input.name.trim();
	if (!name || name.length > 80) {
		throw new FriendValidationError('Site name must be between 1 and 80 characters.');
	}

	const url = normalizeHttpUrl(input.url, 'Site URL');
	const duplicate = (
		await db.select({ id: friends.id }).from(friends).where(eq(friends.url, url)).limit(1)
	)[0];
	if (duplicate) {
		throw new FriendValidationError('This site URL is already registered.', 409);
	}

	let avatarUrl: string | null = null;
	if (input.avatarUrl && input.avatarUrl.trim()) {
		avatarUrl = normalizeHttpUrl(input.avatarUrl, 'Avatar URL');
	}

	const description = (input.description ?? '').trim().slice(0, 200);
	const groupName = (input.groupName ?? '').trim().slice(0, 40) || 'Friends';
	const sortOrder = Number.isFinite(input.sortOrder) ? Math.trunc(input.sortOrder!) : 0;
	const status: FriendStatus =
		input.status === 'pending' || input.status === 'hidden' ? input.status : 'approved';
	const applicantEmail = (input.applicantEmail ?? '').trim().slice(0, 120) || null;
	const id = crypto.randomUUID();

	await db.insert(friends).values({
		id,
		name,
		url,
		avatarUrl,
		description,
		groupName,
		sortOrder,
		status,
		applicantEmail,
		createdAt: now,
		updatedAt: now
	});

	const row = (await db.select().from(friends).where(eq(friends.id, id)).limit(1))[0];
	if (!row) throw new Error('Failed to load created friend link.');
	return toFriendItem(row);
}

export async function updateFriend(
	db: Database,
	id: string,
	input: {
		name?: string;
		url?: string;
		avatarUrl?: string | null;
		description?: string;
		groupName?: string;
		sortOrder?: number;
		status?: FriendStatus;
	},
	now = new Date()
): Promise<FriendItem | null> {
	const existing = (await db.select().from(friends).where(eq(friends.id, id)).limit(1))[0];
	if (!existing) return null;

	const name = input.name !== undefined ? input.name.trim() : existing.name;
	if (!name || name.length > 80) {
		throw new FriendValidationError('Site name must be between 1 and 80 characters.');
	}

	const url = input.url !== undefined ? normalizeHttpUrl(input.url, 'Site URL') : existing.url;
	if (url !== existing.url) {
		const dup = (
			await db.select({ id: friends.id }).from(friends).where(eq(friends.url, url)).limit(1)
		)[0];
		if (dup && dup.id !== id) {
			throw new FriendValidationError('Another entry already uses this URL.', 409);
		}
	}

	let avatarUrl = existing.avatarUrl;
	if (input.avatarUrl !== undefined) {
		avatarUrl =
			input.avatarUrl && input.avatarUrl.trim()
				? normalizeHttpUrl(input.avatarUrl, 'Avatar URL')
				: null;
	}

	const description =
		input.description !== undefined ? input.description.trim().slice(0, 200) : existing.description;
	const groupName =
		input.groupName !== undefined
			? input.groupName.trim().slice(0, 40) || 'Friends'
			: existing.groupName;
	const sortOrder =
		input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
			? Math.trunc(input.sortOrder)
			: existing.sortOrder;
	const status: FriendStatus =
		input.status === 'approved' || input.status === 'pending' || input.status === 'hidden'
			? input.status
			: existing.status;

	await db
		.update(friends)
		.set({ name, url, avatarUrl, description, groupName, sortOrder, status, updatedAt: now })
		.where(eq(friends.id, id));

	const row = (await db.select().from(friends).where(eq(friends.id, id)).limit(1))[0];
	return row ? toFriendItem(row) : null;
}

export async function deleteFriend(db: Database, id: string): Promise<boolean> {
	const existing = (
		await db.select({ id: friends.id }).from(friends).where(eq(friends.id, id)).limit(1)
	)[0];
	if (!existing) return false;
	await db.delete(friends).where(eq(friends.id, id));
	return true;
}

/**
 * Checks a single friend link's HTTP reachability using SSRF-safe redirect-checked fetch.
 */
export async function checkFriendLinkHealth(
	db: Database,
	id: string,
	fetchImpl: typeof fetch = fetch,
	now = new Date()
): Promise<number | null> {
	const row = (await db.select().from(friends).where(eq(friends.id, id)).limit(1))[0];
	if (!row) return null;

	let statusCode = 0;
	if (!isBlockedRemoteHost(row.url)) {
		try {
			let res = await safeFetchWithRedirectCheck(
				row.url,
				{ method: 'HEAD', headers: { 'User-Agent': 'svemiko-link-check/1.0' } },
				{ fetchImpl, timeoutMs: 5000 }
			);
			if (res.status === 405 || res.status === 403) {
				res = await safeFetchWithRedirectCheck(
					row.url,
					{ method: 'GET', headers: { 'User-Agent': 'svemiko-link-check/1.0' } },
					{ fetchImpl, timeoutMs: 5000 }
				);
			}
			statusCode = res.status;
		} catch {
			statusCode = 0;
		}
	}

	await db
		.update(friends)
		.set({ lastCheckedAt: now, lastCheckStatus: statusCode, updatedAt: now })
		.where(eq(friends.id, id));

	return statusCode;
}
