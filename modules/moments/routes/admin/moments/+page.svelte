<script lang="ts">
	import { enhance } from '$app/forms';
	import { Eye, EyeOff, FolderOpen, MapPin, Pin, Send, Trash2 } from '@lucide/svelte';
	import MediaPickerModal from '#lib/components/admin/MediaPickerModal.svelte';
	import { Alert } from '#lib/components/ui/alert/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Textarea } from '#lib/components/ui/textarea/index.ts';
	import { formatDate } from '#lib/utils.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let contentMd = $state('');
	let imagesText = $state('');
	let tagsText = $state('');
	let mood = $state('');
	let location = $state('');
	let pinned = $state(false);
	let submitting = $state(false);
	let pickerOpen = $state(false);

	function appendImageUrl(item: { url: string }) {
		imagesText = imagesText.trim() ? `${imagesText.trim()}\n${item.url}` : item.url;
	}
</script>

<svelte:head>
	<title>Moments — Admin</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-bold tracking-tight">Moments</h1>
			<p class="text-muted-foreground text-sm">
				Post short updates, notes, and photos to your public <code>/moments</code> timeline.
			</p>
		</div>
		<Button href="/moments" variant="outline" size="sm">View /moments</Button>
	</div>

	{#if form?.error}
		<Alert variant="destructive">{form.error}</Alert>
	{/if}
	{#if form?.success}
		<Alert>{form.success}</Alert>
	{/if}

	<Card class="p-5">
		<form
			method="POST"
			action="?/create"
			class="space-y-4"
			{@attach enhance(() => {
				submitting = true;
				return async ({ result, update }) => {
					await update();
					submitting = false;
					if (result.type === 'success') {
						contentMd = '';
						imagesText = '';
						tagsText = '';
						mood = '';
						location = '';
						pinned = false;
					}
				};
			})}
		>
			<div class="space-y-1.5">
				<Label for="moment-content">What's on your mind? (Markdown supported)</Label>
				<Textarea
					id="moment-content"
					name="contentMd"
					bind:value={contentMd}
					rows={4}
					maxlength={4000}
					placeholder="Quick thought, link, or status update..."
					required
				/>
			</div>

			<div class="grid gap-3 sm:grid-cols-3">
				<div class="space-y-1">
					<Label for="moment-mood" class="text-xs">Mood (optional)</Label>
					<Input
						id="moment-mood"
						name="mood"
						bind:value={mood}
						placeholder="☕ Coffee, ✨ Inspired"
					/>
				</div>
				<div class="space-y-1">
					<Label for="moment-location" class="text-xs">Location (optional)</Label>
					<Input id="moment-location" name="location" bind:value={location} placeholder="Bangkok" />
				</div>
				<div class="space-y-1">
					<Label for="moment-tags" class="text-xs">Tags (comma-separated)</Label>
					<Input id="moment-tags" name="tags" bind:value={tagsText} placeholder="life, dev" />
				</div>
			</div>

			<div class="space-y-1.5">
				<div class="flex items-center justify-between gap-2">
					<Label for="moment-images" class="text-xs">Image URLs (one per line, optional)</Label>
					{#if data.r2Enabled}
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="h-7 text-xs"
							onclick={() => (pickerOpen = true)}
						>
							<FolderOpen class="size-3" />
							From Media Library
						</Button>
					{/if}
				</div>
				<Textarea
					id="moment-images"
					name="images"
					bind:value={imagesText}
					rows={2}
					class="min-h-16 font-mono text-xs"
					placeholder="https://example.com/photo.jpg"
				/>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3">
				<label class="inline-flex cursor-pointer items-center gap-2 text-sm">
					<input
						type="checkbox"
						name="pinned"
						value="true"
						bind:checked={pinned}
						class="border-input accent-primary size-4 rounded"
					/>
					<span>Pin to top</span>
				</label>

				<div class="flex items-center gap-2">
					<Button
						type="submit"
						name="status"
						value="draft"
						variant="outline"
						size="sm"
						disabled={submitting}
					>
						Save Draft
					</Button>
					<Button type="submit" name="status" value="published" size="sm" disabled={submitting}>
						<Send class="size-3.5" />
						Publish Moment
					</Button>
				</div>
			</div>
		</form>
	</Card>

	<div class="grid grid-cols-3 gap-3">
		<Card class="p-4">
			<p class="text-muted-foreground text-xs">Total</p>
			<p class="mt-1 text-2xl font-bold">{data.stats.total}</p>
		</Card>
		<Card class="p-4">
			<p class="text-muted-foreground text-xs">Published</p>
			<p class="mt-1 text-2xl font-bold">{data.stats.published}</p>
		</Card>
		<Card class="p-4">
			<p class="text-muted-foreground text-xs">Drafts</p>
			<p class="mt-1 text-2xl font-bold">{data.stats.draft}</p>
		</Card>
	</div>

	{#if data.items.length === 0}
		<Card class="border-dashed p-10 text-center">
			<p class="text-muted-foreground text-sm">No moments yet. Write your first note above.</p>
		</Card>
	{:else}
		<Card class="divide-y">
			{#each data.items as item (item.id)}
				<div class="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
					<div class="min-w-0 flex-1 space-y-2">
						<div class="flex flex-wrap items-center gap-2 text-xs">
							<Badge variant={item.status === 'published' ? 'success' : 'secondary'}>
								{item.status}
							</Badge>
							{#if item.pinned}
								<Badge variant="outline">Pinned</Badge>
							{/if}
							{#if item.mood}
								<Badge variant="secondary">{item.mood}</Badge>
							{/if}
							{#if item.location}
								<span class="text-muted-foreground inline-flex items-center gap-0.5">
									<MapPin class="size-3" />
									{item.location}
								</span>
							{/if}
							<span class="text-muted-foreground">
								{formatDate(item.createdAt, data.site.timeZone)}
							</span>
						</div>
						<div class="prose prose-sm prose-neutral dark:prose-invert max-w-none">
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							{@html item.contentHtml}
						</div>
						{#if item.tags.length > 0}
							<p class="text-muted-foreground text-xs">
								{item.tags.map((t) => `#${t}`).join(' ')}
							</p>
						{/if}
					</div>

					<div class="flex shrink-0 items-center gap-1">
						<form method="POST" action="?/togglePin" {@attach enhance()}>
							<input type="hidden" name="id" value={item.id} />
							<input type="hidden" name="pinned" value={item.pinned ? 'false' : 'true'} />
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="size-8"
								title={item.pinned ? 'Unpin' : 'Pin'}
								aria-label={item.pinned ? 'Unpin moment' : 'Pin moment'}
							>
								<Pin class="size-4 {item.pinned ? 'text-primary' : ''}" />
							</Button>
						</form>
						<form method="POST" action="?/toggleStatus" {@attach enhance()}>
							<input type="hidden" name="id" value={item.id} />
							<input
								type="hidden"
								name="status"
								value={item.status === 'published' ? 'draft' : 'published'}
							/>
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="size-8"
								title={item.status === 'published' ? 'Move to draft' : 'Publish'}
								aria-label={item.status === 'published' ? 'Move to draft' : 'Publish moment'}
							>
								{#if item.status === 'published'}
									<EyeOff class="size-4" />
								{:else}
									<Eye class="size-4" />
								{/if}
							</Button>
						</form>
						<form
							method="POST"
							action="?/delete"
							onsubmit={(e) => {
								if (!confirm('Delete this moment?')) e.preventDefault();
							}}
							{@attach enhance()}
						>
							<input type="hidden" name="id" value={item.id} />
							<Button
								type="submit"
								variant="ghost"
								size="icon"
								class="text-destructive hover:bg-destructive/10 hover:text-destructive size-8"
								aria-label="Delete moment"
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

<MediaPickerModal bind:open={pickerOpen} title="Pick Image for Moment" onSelect={appendImageUrl} />
