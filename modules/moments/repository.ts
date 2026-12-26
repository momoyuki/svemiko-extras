import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/index.ts';
import { moments, users, type MomentRow } from '../db/schema.ts';
import { renderMarkdown, sanitizeUrl } from '../markdown.ts';

export type MomentStatus = 'published' | 'draft';

export interface MomentItem {
	id: string;
	authorId: string;
	authorName: string;
	authorAvatar: string | null;
	contentMd: string;
	contentHtml: string;
	images: string[];
	mood: string | null;
	location: string | null;
	tags: string[];
	pinned: boolean;
	status: MomentStatus;
	createdAt: Date;
	updatedAt: Date;
}

export interface PaginatedMoments {
	items: MomentItem[];
	allTags: string[];
	total: number;
	page: number;
	pageSize: number;
	totalPages: number;
}

export class MomentValidationError extends Error {
	readonly status: number;

	constructor(message: string, status = 400) {
		super(message);
		this.name = 'MomentValidationError';
		this.status = status;
	}
}

function parseStringArray(raw: string): string[] {
	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.map((v) => String(v ?? '').trim()).filter(Boolean) : [];
	} catch {
		return [];
	}
}

function sanitizeImageList(raw: string[] | undefined): string[] {
	if (!raw || raw.length === 0) return [];
	const out: string[] = [];
	for (const candidate of raw) {
		const safe = sanitizeUrl(candidate);
		if (!safe) continue;
		out.push(safe);
		if (out.length >= 9) break;
	}
	return out;
}

function normalizeTagList(raw: string[] | undefined): string[] {
	if (!raw || raw.length === 0) return [];
	const seen = new Set<string>();
	const out: string[] = [];
	for (const tag of raw) {
		const cleaned = tag.trim().slice(0, 32);
		if (!cleaned) continue;
		const key = cleaned.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(cleaned);
		if (out.length >= 10) break;
	}
	return out;
}

function toMomentItem(row: MomentRow, authorName: string, authorAvatar: string | null): MomentItem {
	return {
		id: row.id,
		authorId: row.authorId,
		authorName,
		authorAvatar,
		contentMd: row.contentMd,
		contentHtml: row.contentHtml,
		images: parseStringArray(row.imagesJson),
		mood: row.mood,
		location: row.location,
		tags: parseStringArray(row.tagsJson),
		pinned: row.pinned,
		status: row.status,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt
	};
}

export async function listPublicMoments(
	db: Database,
	options: { page?: number; pageSize?: number; tag?: string } = {}
): Promise<PaginatedMoments> {
	const pageSize = Math.min(Math.max(options.pageSize ?? 20, 1), 50);
	const page = Math.max(options.page ?? 1, 1);
	const offset = (page - 1) * pageSize;

	const rows = await db
		.select({
			moment: moments,
			authorName: users.displayName,
			authorAvatar: users.avatarUrl
		})
		.from(moments)
		.innerJoin(users, eq(moments.authorId, users.id))
		.where(eq(moments.status, 'published'))
		.orderBy(desc(moments.pinned), desc(moments.createdAt));

	const allTagSet = new Set<string>();
	const items = rows.map((r) => {
		const item = toMomentItem(r.moment, r.authorName, r.authorAvatar);
		for (const t of item.tags) allTagSet.add(t);
		return item;
	});

	const filterTag = options.tag?.trim().toLowerCase() ?? '';
	const filtered = filterTag
		? items.filter((item) => item.tags.some((t) => t.toLowerCase() === filterTag))
		: items;

	const total = filtered.length;
	const totalPages = Math.ceil(total / pageSize);
	return {
		items: filtered.slice(offset, offset + pageSize),
		allTags: [...allTagSet].sort((a, b) => a.localeCompare(b)),
		total,
		page,
		pageSize,
		totalPages
	};
}

export async function listAdminMoments(
	db: Database,
	options: { status?: 'all' | MomentStatus } = {}
): Promise<{ items: MomentItem[]; stats: { total: number; published: number; draft: number } }> {
	const allRows = await db.select({ status: moments.status }).from(moments);
	const published = allRows.filter((r) => r.status === 'published').length;
	const draft = allRows.length - published;

	const whereClause =
		options.status === 'published' || options.status === 'draft'
			? eq(moments.status, options.status)
			: undefined;

	const rows = await db
		.select({
			moment: moments,
			authorName: users.displayName,
			authorAvatar: users.avatarUrl
		})
		.from(moments)
		.innerJoin(users, eq(moments.authorId, users.id))
		.where(whereClause)
		.orderBy(desc(moments.pinned), desc(moments.createdAt));

	return {
		items: rows.map((r) => toMomentItem(r.moment, r.authorName, r.authorAvatar)),
		stats: { total: allRows.length, published, draft }
	};
}

export async function createMoment(
	db: Database,
	authorId: string,
	input: {
		contentMd: string;
		images?: string[];
		mood?: string;
		location?: string;
		tags?: string[];
		pinned?: boolean;
		status?: MomentStatus;
		createdAt?: Date;
	},
	now = new Date()
): Promise<MomentItem> {
	const contentMd = input.contentMd.trim();
	if (!contentMd) {
		throw new MomentValidationError('Moment content cannot be empty.');
	}
	if (contentMd.length > 4000) {
		throw new MomentValidationError('Moment content must be 4000 characters or fewer.');
	}

	const rendered = renderMarkdown(contentMd);
	const images = sanitizeImageList(input.images);
	const tags = normalizeTagList(input.tags);
	const mood = input.mood?.trim().slice(0, 32) || null;
	const location = input.location?.trim().slice(0, 64) || null;
	const status: MomentStatus = input.status === 'draft' ? 'draft' : 'published';
	const pinned = Boolean(input.pinned);
	const createdAt = input.createdAt ?? now;
	const id = crypto.randomUUID();

	await db.insert(moments).values({
		id,
		authorId,
		contentMd,
		contentHtml: rendered.html,
		imagesJson: JSON.stringify(images),
		mood,
		location,
		tagsJson: JSON.stringify(tags),
		pinned,
		status,
		createdAt,
		updatedAt: now
	});

	const row = (
		await db
			.select({
				moment: moments,
				authorName: users.displayName,
				authorAvatar: users.avatarUrl
			})
			.from(moments)
			.innerJoin(users, eq(moments.authorId, users.id))
			.where(eq(moments.id, id))
			.limit(1)
	)[0];

	if (!row) {
		throw new Error('Failed to load created moment.');
	}
	return toMomentItem(row.moment, row.authorName, row.authorAvatar);
}

export async function updateMoment(
	db: Database,
	id: string,
	input: {
		contentMd?: string;
		images?: string[];
		mood?: string | null;
		location?: string | null;
		tags?: string[];
		pinned?: boolean;
		status?: MomentStatus;
	},
	now = new Date()
): Promise<MomentItem | null> {
	const existing = (await db.select().from(moments).where(eq(moments.id, id)).limit(1))[0];
	if (!existing) return null;

	const contentMd = input.contentMd !== undefined ? input.contentMd.trim() : existing.contentMd;
	if (!contentMd) {
		throw new MomentValidationError('Moment content cannot be empty.');
	}
	const rendered = renderMarkdown(contentMd);
	const imagesJson =
		input.images !== undefined
			? JSON.stringify(sanitizeImageList(input.images))
			: existing.imagesJson;
	const tagsJson =
		input.tags !== undefined ? JSON.stringify(normalizeTagList(input.tags)) : existing.tagsJson;
	const mood = input.mood !== undefined ? input.mood?.trim().slice(0, 32) || null : existing.mood;
	const location =
		input.location !== undefined ? input.location?.trim().slice(0, 64) || null : existing.location;
	const pinned = input.pinned !== undefined ? Boolean(input.pinned) : existing.pinned;
	const status: MomentStatus =
		input.status === 'published' || input.status === 'draft' ? input.status : existing.status;

	await db
		.update(moments)
		.set({
			contentMd,
			contentHtml: rendered.html,
			imagesJson,
			mood,
			location,
			tagsJson,
			pinned,
			status,
			updatedAt: now
		})
		.where(eq(moments.id, id));

	const row = (
		await db
			.select({
				moment: moments,
				authorName: users.displayName,
				authorAvatar: users.avatarUrl
			})
			.from(moments)
			.innerJoin(users, eq(moments.authorId, users.id))
			.where(and(eq(moments.id, id)))
			.limit(1)
	)[0];

	return row ? toMomentItem(row.moment, row.authorName, row.authorAvatar) : null;
}

export async function deleteMoment(db: Database, id: string): Promise<boolean> {
	const existing = (
		await db.select({ id: moments.id }).from(moments).where(eq(moments.id, id)).limit(1)
	)[0];
	if (!existing) return false;
	await db.delete(moments).where(eq(moments.id, id));
	return true;
}

export async function countPublishedMoments(db: Database): Promise<number> {
	const row = (
		await db
			.select({ count: sql<number>`count(*)` })
			.from(moments)
			.where(eq(moments.status, 'published'))
	)[0];
	return Number(row?.count ?? 0);
}
