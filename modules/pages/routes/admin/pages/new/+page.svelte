<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowLeft, Save, Send } from '@lucide/svelte';
	import { Alert } from '#lib/components/ui/alert/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Textarea } from '#lib/components/ui/textarea/index.ts';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
	let submitting = $state(false);
</script>

<svelte:head>
	<title>New Page — Admin</title>
</svelte:head>

<form
	method="POST"
	class="space-y-5"
	{@attach enhance(() => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	})}
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<Button href="/admin/pages" variant="ghost" size="sm" class="-ml-2">
				<ArrowLeft class="size-4" />
				Back
			</Button>
			<h1 class="text-xl font-bold tracking-tight">New Page</h1>
		</div>
		<div class="flex items-center gap-2">
			<Button type="submit" name="status" value="draft" variant="outline" disabled={submitting}>
				<Save class="size-4" />
				Save Draft
			</Button>
			<Button type="submit" name="status" value="published" disabled={submitting}>
				<Send class="size-4" />
				Publish Page
			</Button>
		</div>
	</div>

	{#if form?.error}
		<Alert variant="destructive">{form.error}</Alert>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<div class="space-y-1.5 sm:col-span-2">
			<Label for="page-title">Title</Label>
			<Input
				id="page-title"
				name="title"
				value={form?.values?.title ?? ''}
				required
				placeholder="Now"
			/>
		</div>
		<div class="space-y-1.5">
			<Label for="page-slug">Slug</Label>
			<Input id="page-slug" name="slug" value={form?.values?.slug ?? ''} placeholder="now" />
		</div>
		<div class="space-y-1.5">
			<Label for="page-nav-order">Nav Order</Label>
			<Input
				id="page-nav-order"
				name="navOrder"
				type="number"
				value={String(form?.values?.navOrder ?? 0)}
			/>
		</div>
	</div>

	<div class="space-y-1.5">
		<Label for="page-summary">Meta Description (optional)</Label>
		<Input
			id="page-summary"
			name="summary"
			value={form?.values?.summary ?? ''}
			placeholder="Short description for SEO"
		/>
	</div>

	<label class="inline-flex cursor-pointer items-center gap-2 text-sm">
		<input
			type="checkbox"
			name="showInNav"
			value="true"
			checked={form?.values?.showInNav ?? false}
			class="border-input accent-primary size-4 rounded"
		/>
		<span>Show link in site navigation bar &amp; footer</span>
	</label>

	<div class="space-y-1.5">
		<Label for="page-content">Content (Markdown)</Label>
		<Textarea
			id="page-content"
			name="contentMd"
			value={form?.values?.contentMd ?? ''}
			rows={18}
			class="min-h-[26rem] font-mono text-sm"
			required
			placeholder="## What I'm doing now&#10;&#10;Write your standalone page in Markdown."
		/>
	</div>
</form>
