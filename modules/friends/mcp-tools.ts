// Reference MCP tool definition & handler extracted from Svemiko's `src/lib/server/mcp.ts`.

export const FRIEND_MCP_TOOLS = [
	{
		name: 'list_friends',
		description: 'List friend links and pending applications.',
		scope: 'read' as const,
		inputSchema: {
			type: 'object',
			properties: { status: { type: 'string', enum: ['all', 'approved', 'pending', 'hidden'] } },
			additionalProperties: false
		}
	}
];

/*
Switch case to paste into `mcp.ts`:

case 'list_friends': {
	const rawStatus = typeof args.status === 'string' ? args.status : 'all';
	const status =
		rawStatus === 'approved' || rawStatus === 'pending' || rawStatus === 'hidden'
			? rawStatus
			: 'all';
	return toolJson(await listAdminFriends(ctx.db, { status }));
}
*/
