<script lang="ts">
	import { enhance } from '$app/forms';
	import { ExternalLink, Link2, Send, Users } from '@lucide/svelte';
	import TurnstileWidget from '#lib/components/TurnstileWidget.svelte';
	import { Alert } from '#lib/components/ui/alert/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Textarea } from '#lib/components/ui/textarea/index.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let showApply = $state(false);
	let submitting = $state(false);
	let turnstileToken = $state('');
	let turnstileReset = $state(0);
</script>

<svelte:head>
	<title>Friends — {data.site.title}</title>
	<meta name="description" content={`Blogs and sites recommended by ${data.site.title}.`} />
</svelte:head>

<div class="mx-auto max-w-5xl space-y-8">
	<header class="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
		<div class="space-y-1.5">
			<div class="flex items-center gap-2.5">
				<Users class="text-primary size-6" />
				<h1 class="text-3xl font-bold tracking-tight">Friends</h1>
			</div>
			<p class="text-muted-foreground text-sm">
				Awesome blogs, makers, and neighbors around the indie web.
			</p>
		</div>
		<div class="flex items-center gap-2">
			{#if data.allowApply}
				<Button variant="outline" size="sm" onclick={() => (showApply = !showApply)}>
					<Link2 class="size-3.5" />
					{showApply ? 'Close Form' : 'Apply for Link'}
				</Button>
			{/if}
			{#if data.user?.role === 'admin'}
				<Button href="/admin/friends" variant="ghost" size="sm">Manage</Button>
			{/if}
		</div>
	</header>

	{#if form?.error}
		<Alert variant="destructive">{form.error}</Alert>
	{/if}
	{#if form?.success}
		<Alert>{form.success}</Alert>
	{/if}

	{#if showApply && data.allowApply}
		<Card class="p-5">
			<h2 class="mb-4 text-base font-semibold">Apply for Friend Link</h2>
			<form
				method="POST"
				action="?/apply"
				class="space-y-4"
				{@attach enhance(() => {
					submitting = true;
					return async ({ result, update }) => {
						await update();
						submitting = false;
						if (data.turnstileSiteKey) turnstileReset += 1;
						if (result.type === 'success') showApply = false;
					};
				})}
			>
				<div class="grid gap-3 sm:grid-cols-2">
					<div class="space-y-1">
						<Label for="friend-name">Site Name *</Label>
						<Input id="friend-name" name="name" maxlength={80} placeholder="My Blog" required />
					</div>
					<div class="space-y-1">
						<Label for="friend-url">Site URL *</Label>
						<Input
							id="friend-url"
							name="url"
							type="url"
							placeholder="https://example.com"
							required
						/>
					</div>
					<div class="space-y-1">
						<Label for="friend-avatar">Avatar / Favicon URL (optional)</Label>
						<Input
							id="friend-avatar"
							name="avatarUrl"
							type="url"
							placeholder="https://example.com/avatar.png"
						/>
					</div>
					<div class="space-y-1">
						<Label for="friend-email">Contact Email (optional, private)</Label>
						<Input
							id="friend-email"
							name="applicantEmail"
							type="email"
							placeholder="you@example.com"
						/>
					</div>
				</div>
				<div class="space-y-1">
					<Label for="friend-desc">Short Description</Label>
					<Textarea
						id="friend-desc"
						name="description"
						rows={2}
						maxlength={200}
						class="min-h-16"
						placeholder="What do you write about?"
					/>
				</div>
				{#if data.turnstileSiteKey}
					<TurnstileWidget
						siteKey={data.turnstileSiteKey}
						bind:token={turnstileToken}
						resetCounter={turnstileReset}
					/>
				{/if}
				<div class="flex justify-end">
					<Button
						type="submit"
						size="sm"
						disabled={submitting || Boolean(data.turnstileSiteKey && !turnstileToken)}
					>
						<Send class="size-3.5" />
						{submitting ? 'Submitting...' : 'Submit Application'}
					</Button>
				</div>
			</form>
		</Card>
	{/if}

	{#if data.groups.length === 0}
		<Card class="border-dashed p-10 text-center">
			<p class="text-muted-foreground text-sm">No friend links listed yet.</p>
		</Card>
	{:else}
		<div class="space-y-8">
			{#each data.groups as group (group.name)}
				<section class="space-y-3">
					<h2 class="text-lg font-semibold tracking-tight">{group.name}</h2>
					<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each group.items as item (item.id)}
							<a
								href={item.url}
								target="_blank"
								rel="noopener noreferrer"
								class="bg-card hover:bg-accent/50 group flex items-start gap-3.5 rounded-xl border p-4 transition-colors"
							>
								{#if item.avatarUrl}
									<img
										src={item.avatarUrl}
										alt={item.name}
										loading="lazy"
										class="size-12 shrink-0 rounded-full border object-cover"
									/>
								{:else}
									<div
										class="bg-muted text-muted-foreground flex size-12 shrink-0 items-center justify-center rounded-full border text-sm font-bold uppercase"
									>
										{item.name.slice(0, 1)}
									</div>
								{/if}
								<div class="min-w-0 flex-1 space-y-1">
									<div class="flex items-center justify-between gap-2">
										<span class="truncate font-semibold group-hover:underline">{item.name}</span>
										<ExternalLink class="text-muted-foreground size-3.5 shrink-0 opacity-60" />
									</div>
									{#if item.description}
										<p class="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
											{item.description}
										</p>
									{/if}
								</div>
							</a>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{/if}
</div>
