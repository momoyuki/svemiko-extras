<script lang="ts">
	import { List, PenLine } from '@lucide/svelte';
	import ArticleEnhancer from '#lib/components/ArticleEnhancer.svelte';
	import PostDetailView from '#lib/components/PostDetailView.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let pageArticleEl = $state<HTMLElement | null>(null);
</script>

<svelte:head>
	{#if data.kind === 'page'}
		<title>{data.customPage.title} — {data.site.title}</title>
		<meta name="description" content={data.customPage.summary || data.site.description} />
		<link rel="canonical" href={`${data.site.url}/${data.customPage.slug}`} />
	{/if}
</svelte:head>

{#if data.kind === 'page'}
	<ArticleEnhancer container={pageArticleEl} />

	<div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
		<article class="min-w-0 space-y-6">
			<header class="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
				<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">{data.customPage.title}</h1>
				{#if data.user?.role === 'admin'}
					<Button href={`/admin/pages/${data.customPage.id}/edit`} variant="outline" size="sm">
						<PenLine class="size-3.5" />
						Edit Page
					</Button>
				{/if}
			</header>

			<div
				bind:this={pageArticleEl}
				class="prose prose-neutral dark:prose-invert lg:prose-lg prose-headings:scroll-mt-20 max-w-none"
			>
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html data.customPage.contentHtml}
			</div>
		</article>

		{#if data.customPage.toc.length > 0}
			<aside class="hidden lg:block">
				<div class="sticky top-20 space-y-3">
					<p class="flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
						<List class="size-3.5" />
						On this page
					</p>
					<ul class="space-y-1.5 border-l pl-3 text-xs leading-relaxed">
						{#each data.customPage.toc as item (item.id)}
							<li style:padding-left={`${(item.depth - 2) * 0.75}rem`}>
								<a
									href={`#${item.id}`}
									class="text-muted-foreground hover:text-foreground block transition-colors"
								>
									{item.text}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</aside>
		{/if}
	</div>
{:else}
	<PostDetailView
		post={data.post}
		locked={data.locked}
		canonicalPath={data.canonicalPath}
		comments={data.comments}
		categoryBreadcrumbs={data.categoryBreadcrumbs}
		adjacentPosts={data.adjacentPosts}
		relatedPosts={data.relatedPosts}
		allowGuestComments={data.allowGuestComments}
		oauthConfigured={data.oauthConfigured}
		turnstileSiteKey={data.turnstileSiteKey}
		site={data.site}
		user={data.user}
		errorMessage={form && 'commentError' in form ? (form.commentError ?? null) : null}
		successMessage={form && 'commentSuccess' in form ? (form.commentSuccess ?? null) : null}
		unlockError={form && 'unlockError' in form ? (form.unlockError ?? null) : null}
	/>
{/if}
