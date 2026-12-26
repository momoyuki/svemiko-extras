// Reference MCP tool definitions & handlers extracted from Svemiko's `src/lib/server/mcp.ts`.

export const MOMENT_MCP_TOOLS = [
	{
		name: 'list_moments',
		description: 'List short-form moments/status updates with optional status filter.',
		scope: 'read' as const,
		inputSchema: {
			type: 'object',
			properties: { status: { type: 'string', enum: ['all', 'published', 'draft'] } },
			additionalProperties: false
		}
	},
	{
		name: 'create_moment',
		description: 'Create a new short-form moment.',
		scope: 'write' as const,
		inputSchema: {
			type: 'object',
			required: ['contentMd'],
			properties: {
				contentMd: { type: 'string' },
				images: { type: 'array', items: { type: 'string' } },
				mood: { type: 'string' },
				location: { type: 'string' },
				tags: { type: 'array', items: { type: 'string' } },
				pinned: { type: 'boolean' },
				status: { type: 'string', enum: ['published', 'draft'] }
			},
			additionalProperties: false
		}
	},
	{
		name: 'delete_moment',
		description: 'Delete a moment by id.',
		scope: 'write' as const,
		inputSchema: {
			type: 'object',
			required: ['id'],
			properties: { id: { type: 'string' } },
			additionalProperties: false
		}
	}
];

/*
Switch cases to paste into `mcp.ts`:

case 'list_moments': {
	const rawStatus = typeof args.status === 'string' ? args.status : 'all';
	const status = rawStatus === 'published' || rawStatus === 'draft' ? rawStatus : 'all';
	return toolJson(await listAdminMoments(ctx.db, { status }));
}

case 'create_moment': {
	const authorId = await resolveAdminAuthorId(ctx.db, ctx.env.ADMIN_GITHUB_ID, ctx.actorUserId);
	if (!authorId) return toolError('No admin user found.');
	const created = await createMoment(ctx.db, authorId, {
		contentMd: typeof args.contentMd === 'string' ? args.contentMd : '',
		images: Array.isArray(args.images) ? args.images.map(String) : undefined,
		mood: typeof args.mood === 'string' ? args.mood : undefined,
		location: typeof args.location === 'string' ? args.location : undefined,
		tags: normalizeTags(args.tags),
		pinned: typeof args.pinned === 'boolean' ? args.pinned : false,
		status: args.status === 'draft' ? 'draft' : 'published'
	});
	await invalidateBlogCache(ctx.origins, { paths: ['/moments'] }, ctx.cacheOverride);
	return toolJson(created);
}

case 'delete_moment': {
	const id = typeof args.id === 'string' ? args.id.trim() : '';
	if (!id) return toolError('Missing required argument "id".');
	const deleted = await deleteMoment(ctx.db, id);
	if (!deleted) return toolError('Moment not found.');
	await invalidateBlogCache(ctx.origins, { paths: ['/moments'] }, ctx.cacheOverride);
	return toolJson({ deleted: true, id });
}
*/
