<script lang="ts">
	import { enhance } from '$app/forms';
	import { Activity, Check, ExternalLink, EyeOff, Plus, Trash2 } from '@lucide/svelte';
	import { Alert } from '#lib/components/ui/alert/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { formatDate } from '#lib/utils.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Friends — Admin</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-bold tracking-tight">Friend Links</h1>
			<p class="text-muted-foreground text-sm">
				Manage blogroll links, review applications, and check link health.
			</p>
		</div>
		<Button href="/friends" variant="outline" size="sm">View /friends</Button>
	</div>

	{#if form?.error}
		<Alert variant="destructive">{form.error}</Alert>
	{/if}
	{#if form?.success}
		<Alert>{form.success}</Alert>
	{/if}

	<Card class="p-5">
		<h2 class="mb-4 text-base font-semibold">Add Friend Link</h2>
		<form method="POST" action="?/create" class="grid gap-3 md:grid-cols-3" {@attach enhance()}>
			<div class="space-y-1">
				<Label for="add-friend-name" class="text-xs">Name *</Label>
				<Input id="add-friend-name" name="name" placeholder="Site name" required />
			</div>
			<div class="space-y-1">
				<Label for="add-friend-url" class="text-xs">URL *</Label>
				<Input id="add-friend-url" name="url" type="url" placeholder="https://..." required />
			</div>
			<div class="space-y-1">
				<Label for="add-friend-avatar" class="text-xs">Avatar URL</Label>
				<Input id="add-friend-avatar" name="avatarUrl" type="url" placeholder="https://..." />
			</div>
			<div class="space-y-1 md:col-span-2">
				<Label for="add-friend-desc" class="text-xs">Description</Label>
				<Input id="add-friend-desc" name="description" placeholder="Short bio" />
			</div>
			<div class="grid grid-cols-2 gap-2">
				<div class="space-y-1">
					<Label for="add-friend-group" class="text-xs">Group</Label>
					<Input id="add-friend-group" name="groupName" value="Friends" />
				</div>
				<div class="space-y-1">
					<Label for="add-friend-order" class="text-xs">Order</Label>
					<Input id="add-friend-order" name="sortOrder" type="number" value="0" />
				</div>
			</div>
			<div class="flex justify-end md:col-span-3">
				<Button type="submit" size="sm">
					<Plus class="size-3.5" />
					Add Link
				</Button>
			</div>
		</form>
	</Card>

	<div class="flex flex-wrap items-center gap-1 rounded-md border p-1">
		{#each ['all', 'pending', 'approved', 'hidden'] as tab (tab)}
			<a
				href={tab === 'all' ? '/admin/friends' : `/admin/friends?status=${tab}`}
				class="rounded px-3 py-1 text-xs font-medium capitalize transition-colors {data.status ===
				tab
					? 'bg-primary text-primary-foreground'
					: 'text-muted-foreground hover:text-foreground'}"
			>
				{tab}
				{#if tab === 'pending' && data.stats.pending > 0}
					({data.stats.pending})
				{/if}
			</a>
		{/each}
	</div>

	{#if data.items.length === 0}
		<Card class="border-dashed p-10 text-center">
			<p class="text-muted-foreground text-sm">No friend links match this filter.</p>
		</Card>
	{:else}
		<Card class="divide-y">
			{#each data.items as item (item.id)}
				<div class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
					<div class="flex min-w-0 items-center gap-3">
						{#if item.avatarUrl}
							<img
								src={item.avatarUrl}
								alt={item.name}
								class="size-10 shrink-0 rounded-full border object-cover"
							/>
						{/if}
						<div class="min-w-0 space-y-0.5">
							<div class="flex flex-wrap items-center gap-2">
								<span class="font-medium">{item.name}</span>
								<Badge
									variant={item.status === 'approved'
										? 'success'
										: item.status === 'pending'
											? 'default'
											: 'secondary'}
								>
									{item.status}
								</Badge>
								<Badge variant="outline" class="text-[10px]">{item.groupName}</Badge>
								{#if item.lastCheckStatus !== null}
									<span
										class="text-[11px] tabular-nums {item.lastCheckStatus >= 200 &&
										item.lastCheckStatus < 400
											? 'text-emerald-600 dark:text-emerald-400'
											: 'text-destructive'}"
									>
										HTTP {item.lastCheckStatus || 'ERR'}
									</span>
								{/if}
							</div>
							<a
								href={item.url}
								target="_blank"
								rel="noopener noreferrer"
								class="text-muted-foreground inline-flex items-center gap-1 text-xs hover:underline"
							>
								{item.url}
								<ExternalLink class="size-3" />
							</a>
							{#if item.description}
								<p class="text-muted-foreground text-xs">{item.description}</p>
							{/if}
							{#if item.lastCheckedAt}
								<p class="text-muted-foreground text-[11px]">
									Checked {formatDate(item.lastCheckedAt, data.site.timeZone)}
								</p>
							{/if}
						</div>
					</div>

					<div class="flex shrink-0 items-center gap-1">
						{#if item.status !== 'approved'}
							<form method="POST" action="?/setStatus" {@attach enhance()}>
								<input type="hidden" name="id" value={item.id} />
								<input type="hidden" name="status" value="approved" />
								<Button type="submit" variant="outline" size="sm">
									<Check class="size-3.5" />
									Approve
								</Button>
							</form>
						{:else}
							<form method="POST" action="?/setStatus" {@attach enhance()}>
								<input type="hidden" name="id" value={item.id} />
								<input type="hidden" name="status" value="hidden" />
								<Button type="submit" variant="ghost" size="icon" class="size-8" title="Hide">
									<EyeOff class="size-4" />
								</Button>
							</form>
						{/if}
						<form method="POST" action="?/checkHealth" {@attach enhance()}>
							<input type="hidden" name="id" value={item.id} />
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="size-8"
								title="Check link health"
								aria-label="Check link health"
							>
								<Activity class="size-4" />
							</Button>
						</form>
						<form
							method="POST"
							action="?/delete"
							onsubmit={(e) => {
								if (!confirm(`Delete "${item.name}"?`)) e.preventDefault();
							}}
							{@attach enhance()}
						>
							<input type="hidden" name="id" value={item.id} />
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="text-destructive hover:bg-destructive/10 hover:text-destructive size-8"
								aria-label="Delete friend link"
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
