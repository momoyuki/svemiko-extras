<script lang="ts">
	import { enhance } from '$app/forms';
	import { ExternalLink, Eye, EyeOff, PenLine, Plus, Trash2 } from '@lucide/svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import { formatDate } from '#lib/utils.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Pages — Admin</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-bold tracking-tight">Standalone Pages</h1>
			<p class="text-muted-foreground text-sm">
				Create custom pages like <code>/now</code>, <code>/uses</code>, or <code>/privacy</code>.
			</p>
		</div>
		<Button href="/admin/pages/new">
			<Plus class="size-4" />
			New Page
		</Button>
	</div>

	{#if data.pages.length === 0}
		<Card class="border-dashed p-12 text-center">
			<p class="font-medium">No custom pages yet.</p>
			<Button href="/admin/pages/new" size="sm" class="mt-4">
				<Plus class="size-4" />
				Create First Page
			</Button>
		</Card>
	{:else}
		<Card class="divide-y">
			{#each data.pages as p (p.id)}
				<div class="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
					<div class="min-w-0 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<a
								href={`/admin/pages/${p.id}/edit`}
								class="truncate font-medium underline-offset-4 hover:underline"
							>
								{p.title}
							</a>
							<Badge variant={p.status === 'published' ? 'success' : 'secondary'}>
								{p.status}
							</Badge>
							{#if p.showInNav}
								<Badge variant="outline">In Navbar (#{p.navOrder})</Badge>
							{/if}
						</div>
						<p class="text-muted-foreground text-xs">
							<span class="font-mono">/{p.slug}</span> · Updated
							{formatDate(p.updatedAt, data.site.timeZone)}
						</p>
					</div>

					<div class="flex shrink-0 items-center gap-1.5">
						{#if p.status === 'published'}
							<Button
								href={`/${p.slug}`}
								variant="ghost"
								size="icon"
								class="size-8"
								title="View page"
								aria-label="View page"
							>
								<ExternalLink class="size-4" />
							</Button>
						{/if}
						<form method="POST" action="?/toggleStatus" {@attach enhance()}>
							<input type="hidden" name="id" value={p.id} />
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="size-8"
								title={p.status === 'published' ? 'Move to draft' : 'Publish'}
								aria-label="Toggle status"
							>
								{#if p.status === 'published'}
									<EyeOff class="size-4" />
								{:else}
									<Eye class="size-4" />
								{/if}
							</Button>
						</form>
						<Button href={`/admin/pages/${p.id}/edit`} variant="outline" size="sm">
							<PenLine class="size-3.5" />
							Edit
						</Button>
						<form
							method="POST"
							action="?/delete"
							onsubmit={(e) => {
								if (!confirm(`Delete page "${p.title}"?`)) e.preventDefault();
							}}
							{@attach enhance()}
						>
							<input type="hidden" name="id" value={p.id} />
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="text-destructive hover:bg-destructive/10 hover:text-destructive size-8"
								aria-label="Delete page"
							>
								<Trash2 class="size-4" />
							</Button>
						</form>
					</div>
				</div>
			{/each}
		</Card>
	{/if}
</div>
