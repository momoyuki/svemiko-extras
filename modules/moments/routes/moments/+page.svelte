<script lang="ts">
	import { MapPin, Pin, Sparkles, X } from '@lucide/svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import { formatDate } from '#lib/utils.ts';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let lightboxSrc = $state<string | null>(null);

	function pageHref(targetPage: number): string {
		const params = new SvelteURLSearchParams();
		if (data.activeTag) params.set('tag', data.activeTag);
		if (targetPage > 1) params.set('page', String(targetPage));
		const qs = params.toString();
		return qs ? `/moments?${qs}` : '/moments';
	}
</script>

<svelte:head>
	<title>Moments — {data.site.title}</title>
	<meta name="description" content={`Short thoughts and updates from ${data.site.title}.`} />
</svelte:head>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && lightboxSrc) lightboxSrc = null;
	}}
/>

<div class="mx-auto max-w-3xl space-y-6">
	<header class="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
		<div class="space-y-1.5">
			<div class="flex items-center gap-2.5">
				<Sparkles class="text-primary size-6" />
				<h1 class="text-3xl font-bold tracking-tight">Moments</h1>
			</div>
			<p class="text-muted-foreground text-sm">
				Quick notes, status updates, and snapshots from day to day.
			</p>
		</div>
		{#if data.user?.role === 'admin'}
			<Button href="/admin/moments" variant="outline" size="sm">Post Moment</Button>
		{/if}
	</header>

	{#if data.allTags.length > 0}
		<div class="flex flex-wrap items-center gap-1.5">
			<Badge href="/moments" variant={!data.activeTag ? 'default' : 'secondary'}>All</Badge>
			{#each data.allTags as tag (tag)}
				<Badge
					href={`/moments?tag=${encodeURIComponent(tag)}`}
					variant={data.activeTag.toLowerCase() === tag.toLowerCase() ? 'default' : 'secondary'}
				>
					#{tag}
				</Badge>
			{/each}
		</div>
	{/if}

	{#if data.items.length === 0}
		<Card class="border-dashed p-10 text-center">
			<p class="text-muted-foreground text-sm">No moments posted yet.</p>
		</Card>
	{:else}
		<div class="space-y-4">
			{#each data.items as moment (moment.id)}
				<Card class="space-y-3 p-5">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex items-center gap-2.5">
							{#if moment.authorAvatar}
								<img
									src={moment.authorAvatar}
									alt={moment.authorName}
									class="size-8 rounded-full border object-cover"
								/>
							{/if}
							<div>
								<p class="text-sm font-medium">{moment.authorName}</p>
								<p class="text-muted-foreground text-xs">
									{formatDate(moment.createdAt, data.site.timeZone)}
								</p>
							</div>
						</div>

						<div class="flex flex-wrap items-center gap-1.5">
							{#if moment.pinned}
								<Badge variant="outline" class="gap-1 text-[10px]">
									<Pin class="size-2.5" />
									Pinned
								</Badge>
							{/if}
							{#if moment.mood}
								<Badge variant="secondary" class="text-[10px]">{moment.mood}</Badge>
							{/if}
							{#if moment.location}
								<span class="text-muted-foreground inline-flex items-center gap-0.5 text-[11px]">
									<MapPin class="size-3" />
									{moment.location}
								</span>
							{/if}
						</div>
					</div>

					<div class="prose prose-sm prose-neutral dark:prose-invert max-w-none">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						{@html moment.contentHtml}
					</div>

					{#if moment.images.length > 0}
						<div
							class="grid gap-2 {moment.images.length === 1
								? 'grid-cols-1 sm:max-w-md'
								: moment.images.length === 2
									? 'grid-cols-2'
									: 'grid-cols-2 sm:grid-cols-3'}"
						>
							{#each moment.images as imgUrl (imgUrl)}
								<button
									type="button"
									class="overflow-hidden rounded-md border"
									onclick={() => (lightboxSrc = imgUrl)}
								>
									<img
										src={imgUrl}
										alt="Moment attachment"
										loading="lazy"
										class="aspect-square w-full object-cover transition-transform hover:scale-105"
									/>
								</button>
							{/each}
						</div>
					{/if}

					{#if moment.tags.length > 0}
						<div class="flex flex-wrap items-center gap-1.5 pt-1">
							{#each moment.tags as tag (tag)}
								<Badge
									href={`/moments?tag=${encodeURIComponent(tag)}`}
									variant="outline"
									class="text-[10px] font-normal"
								>
									#{tag}
								</Badge>
							{/each}
						</div>
					{/if}
				</Card>
			{/each}
		</div>

		{#if data.totalPages > 1}
			<nav class="flex items-center justify-center gap-2 pt-2" aria-label="Pagination">
				{#if data.page > 1}
					<Button href={pageHref(data.page - 1)} variant="outline" size="sm">Previous</Button>
				{/if}
				<span class="text-muted-foreground text-xs tabular-nums">
					Page {data.page} of {data.totalPages}
				</span>
				{#if data.page < data.totalPages}
					<Button href={pageHref(data.page + 1)} variant="outline" size="sm">Next</Button>
				{/if}
			</nav>
		{/if}
	{/if}
</div>

{#if lightboxSrc}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-label="Image preview"
		tabindex="-1"
		onclick={(e) => {
			if (e.target === e.currentTarget) lightboxSrc = null;
		}}
		onkeydown={(e) => {
			if (e.key === 'Escape') lightboxSrc = null;
		}}
	>
		<button
			type="button"
			onclick={() => (lightboxSrc = null)}
			aria-label="Close preview"
			class="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
		>
			<X class="size-5" />
		</button>
		<img
			src={lightboxSrc}
			alt="Moment preview"
			class="max-h-[90vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
		/>
	</div>
{/if}
