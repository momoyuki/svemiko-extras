import { and, asc, desc, eq } from 'drizzle-orm';
import { RESERVED_ROOT_SLUGS } from '../../permalink.ts';
import type { Database } from '../db/index.ts';
import { pages, posts, type PageRow } from '../db/schema.ts';
import { renderMarkdown, slugify, type TocItem } from '../markdown.ts';

export type PageStatus = 'draft' | 'published';

export interface CustomPageItem {
	id: string;
	slug: string;
	title: string;
	summary: string;
	contentMd: string;
	contentHtml: string;
	toc: TocItem[];
	status: PageStatus;
	showInNav: boolean;
	navOrder: number;
	authorId: string;
	createdAt: Date;
	updatedAt: Date;
}

export interface NavPageLink {
	id: string;
	slug: string;
	title: string;
}

export class CustomPageValidationError extends Error {
	readonly status: number;

	constructor(message: string, status = 400) {
		super(message);
		this.name = 'CustomPageValidationError';
		this.status = status;
	}
}

function parseToc(raw: string): TocItem[] {
	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? (parsed as TocItem[]) : [];
	} catch {
		return [];
	}
}

function toPageItem(row: PageRow): CustomPageItem {
	return {
		id: row.id,
		slug: row.slug,
		title: row.title,
		summary: row.summary,
		contentMd: row.contentMd,
		contentHtml: row.contentHtml,
		toc: parseToc(row.tocJson),
		status: row.status,
		showInNav: row.showInNav,
		navOrder: row.navOrder,
		authorId: row.authorId,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt
	};
}

async function validateSlug(db: Database, rawSlug: string, excludeId?: string): Promise<string> {
	const slug = slugify(rawSlug);
	if (!slug) {
		throw new CustomPageValidationError('A valid URL slug is required.');
	}
	if (slug.includes('.') || RESERVED_ROOT_SLUGS.has(slug.toLowerCase())) {
		throw new CustomPageValidationError(`"${slug}" is a reserved route slug.`);
	}

	const existingPage = (
		await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1)
	)[0];
	if (existingPage && existingPage.id !== excludeId) {
		throw new CustomPageValidationError(`A page with slug "${slug}" already exists.`, 409);
	}

	const existingPost = (
		await db.select({ id: posts.id }).from(posts).where(eq(posts.slug, slug)).limit(1)
	)[0];
	if (existingPost) {
		throw new CustomPageValidationError(`A blog post already uses slug "${slug}".`, 409);
	}

	return slug;
}

export async function listNavPages(db: Database | null): Promise<NavPageLink[]> {
	if (!db) return [];
	return db
		.select({ id: pages.id, slug: pages.slug, title: pages.title })
		.from(pages)
		.where(and(eq(pages.status, 'published'), eq(pages.showInNav, true)))
		.orderBy(asc(pages.navOrder), asc(pages.title));
}

export async function listPublishedPagesForSitemap(
	db: Database
): Promise<Array<{ slug: string; updatedAt: Date }>> {
	return db
		.select({ slug: pages.slug, updatedAt: pages.updatedAt })
		.from(pages)
		.where(eq(pages.status, 'published'))
		.orderBy(asc(pages.navOrder), asc(pages.title));
}

export async function listAdminPages(db: Database): Promise<CustomPageItem[]> {
	const rows = await db.select().from(pages).orderBy(asc(pages.navOrder), desc(pages.updatedAt));
	return rows.map(toPageItem);
}

export async function getPageById(db: Database, id: string): Promise<CustomPageItem | null> {
	const row = (await db.select().from(pages).where(eq(pages.id, id)).limit(1))[0];
	return row ? toPageItem(row) : null;
}

export async function getPublishedPageBySlug(
	db: Database,
	slug: string
): Promise<CustomPageItem | null> {
	const row = (
		await db
			.select()
			.from(pages)
			.where(and(eq(pages.slug, slug), eq(pages.status, 'published')))
			.limit(1)
	)[0];
	return row ? toPageItem(row) : null;
}

export async function createPage(
	db: Database,
	authorId: string,
	input: {
		title: string;
		slug?: string;
		summary?: string;
		contentMd: string;
		status?: PageStatus;
		showInNav?: boolean;
		navOrder?: number;
	},
	now = new Date()
): Promise<CustomPageItem> {
	const title = input.title.trim();
	const contentMd = input.contentMd.trim();
	if (!title) throw new CustomPageValidationError('Title is required.');
	if (!contentMd) throw new CustomPageValidationError('Content is required.');

	const slug = await validateSlug(db, input.slug?.trim() || title);
	const rendered = renderMarkdown(contentMd);
	const summary = input.summary?.trim() || rendered.summary;
	const status: PageStatus = input.status === 'published' ? 'published' : 'draft';
	const showInNav = Boolean(input.showInNav);
	const navOrder = Number.isFinite(input.navOrder) ? Math.trunc(input.navOrder!) : 0;
	const id = crypto.randomUUID();

	await db.insert(pages).values({
		id,
		slug,
		title,
		summary,
		contentMd,
		contentHtml: rendered.html,
		tocJson: JSON.stringify(rendered.toc),
		status,
		showInNav,
		navOrder,
		authorId,
		createdAt: now,
		updatedAt: now
	});

	const created = await getPageById(db, id);
	if (!created) throw new Error('Failed to load created page.');
	return created;
}

export async function updatePage(
	db: Database,
	id: string,
	input: {
		title?: string;
		slug?: string;
		summary?: string;
		contentMd?: string;
		status?: PageStatus;
		showInNav?: boolean;
		navOrder?: number;
	},
	now = new Date()
): Promise<CustomPageItem | null> {
	const existing = await getPageById(db, id);
	if (!existing) return null;

	const title = input.title !== undefined ? input.title.trim() : existing.title;
	const contentMd = input.contentMd !== undefined ? input.contentMd.trim() : existing.contentMd;
	if (!title) throw new CustomPageValidationError('Title is required.');
	if (!contentMd) throw new CustomPageValidationError('Content is required.');

	const slug = await validateSlug(db, input.slug?.trim() || existing.slug, id);
	const rendered = renderMarkdown(contentMd);
	const summary =
		input.summary !== undefined ? input.summary.trim() || rendered.summary : existing.summary;
	const status: PageStatus =
		input.status === 'published' || input.status === 'draft' ? input.status : existing.status;
	const showInNav = input.showInNav !== undefined ? Boolean(input.showInNav) : existing.showInNav;
	const navOrder =
		input.navOrder !== undefined && Number.isFinite(input.navOrder)
			? Math.trunc(input.navOrder)
			: existing.navOrder;

	await db
		.update(pages)
		.set({
			slug,
			title,
			summary,
			contentMd,
			contentHtml: rendered.html,
			tocJson: JSON.stringify(rendered.toc),
			status,
			showInNav,
			navOrder,
			updatedAt: now
		})
		.where(eq(pages.id, id));

	return getPageById(db, id);
}

export async function deletePage(db: Database, id: string): Promise<boolean> {
	const existing = (
		await db.select({ id: pages.id }).from(pages).where(eq(pages.id, id)).limit(1)
	)[0];
	if (!existing) return false;
	await db.delete(pages).where(eq(pages.id, id));
	return true;
}
