// Reference MCP tool definitions & handlers extracted from Svemiko's `src/lib/server/mcp.ts`.

export const PAGE_MCP_TOOLS = [
	{
		name: 'list_pages',
		description: 'List custom standalone pages.',
		scope: 'read' as const,
		inputSchema: { type: 'object', properties: {}, additionalProperties: false }
	},
	{
		name: 'create_page',
		description: 'Create a custom standalone page.',
		scope: 'write' as const,
		inputSchema: {
			type: 'object',
			required: ['title', 'contentMd'],
			properties: {
				title: { type: 'string' },
				slug: { type: 'string' },
				summary: { type: 'string' },
				contentMd: { type: 'string' },
				status: { type: 'string', enum: ['draft', 'published'] },
				showInNav: { type: 'boolean' },
				navOrder: { type: 'number' }
			},
			additionalProperties: false
		}
	}
];

/*
Switch cases to paste into `mcp.ts`:

case 'list_pages': {
	return toolJson({ pages: await listAdminPages(ctx.db) });
}

case 'create_page': {
	const authorId = await resolveAdminAuthorId(ctx.db, ctx.env.ADMIN_GITHUB_ID, ctx.actorUserId);
	if (!authorId) return toolError('No admin user found.');
	const created = await createPage(ctx.db, authorId, {
		title: typeof args.title === 'string' ? args.title : '',
		slug: typeof args.slug === 'string' ? args.slug : undefined,
		summary: typeof args.summary === 'string' ? args.summary : undefined,
		contentMd: typeof args.contentMd === 'string' ? args.contentMd : '',
		status: args.status === 'published' ? 'published' : 'draft',
		showInNav: typeof args.showInNav === 'boolean' ? args.showInNav : false,
		navOrder: typeof args.navOrder === 'number' ? args.navOrder : 0
	});
	await invalidateBlogCache(ctx.origins, { paths: [`/${created.slug}`] }, ctx.cacheOverride);
	return toolJson(created);
}
*/
