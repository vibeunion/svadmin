<script lang="ts">
	import { useStreamdown, type LinkSafetyModalProps } from '../context.svelte.js';
	import { useCopy } from '../utils/copy.svelte.js';
	import { lockBodyScroll } from '../utils/scroll-lock.js';
	import { checkIcon, copyIcon, resolveIcon } from './icons.js';

	let { url, isOpen, onClose, onConfirm }: LinkSafetyModalProps = $props();

	const streamdown = useStreamdown();
	const copy = useCopy({
		get content() {
			return url;
		}
	});

	const handleCopy = async () => {
		await copy.copy();
	};

	const handleConfirm = () => {
		onConfirm();
		onClose();
	};

	$effect(() => {
		if (!isOpen || typeof document === 'undefined') {
			return;
		}

		const releaseBodyScroll = lockBodyScroll(document);

		const handleEscape = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				onClose();
			}
		};

		document.addEventListener('keydown', handleEscape);

		return () => {
			document.removeEventListener('keydown', handleEscape);
			releaseBodyScroll();
		};
	});
</script>

{#if isOpen}
	<div
		data-streamdown="link-safety-modal"
		class="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 px-4 backdrop-blur-sm"
		role="button"
		tabindex="0"
		aria-label={streamdown.translations.close}
		onclick={onClose}
		onkeydown={(event) => {
			if (event.key === 'Escape') {
				onClose();
			}
		}}
	>
		<div
			role="presentation"
			class="relative flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl"
			onclick={(event) => event.stopPropagation()}
			onkeydown={(event) => event.stopPropagation()}
		>
			<button
				type="button"
				class="absolute top-4 right-4 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
				title={streamdown.translations.close}
				aria-label={streamdown.translations.close}
				onclick={onClose}
			>
				{streamdown.translations.close}
			</button>

			<div class="flex flex-col gap-2 pr-12">
				<h2 class="text-lg font-semibold text-foreground">
					{streamdown.translations.openExternalLink}
				</h2>
				<p class="text-sm text-muted-foreground">{streamdown.translations.externalLinkWarning}</p>
			</div>

			<div
				class={`rounded-md border border-border bg-muted/60 p-3 font-mono text-sm break-all text-foreground ${
					url.length > 100 ? 'max-h-32 overflow-y-auto' : ''
				}`}
			>
				{url}
			</div>

			<div class="flex gap-2">
				<button
					type="button"
					class="flex flex-1 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
					onclick={() => void handleCopy()}
				>
					<span class="h-4 w-4">
						{#if copy.isCopied}
							{@render resolveIcon(streamdown.icons, 'check', checkIcon)()}
						{:else}
							{@render resolveIcon(streamdown.icons, 'copy', copyIcon)()}
						{/if}
					</span>
					<span
						>{copy.isCopied
							? streamdown.translations.copied
							: streamdown.translations.copyLink}</span
					>
				</button>
				<button
					type="button"
					class="flex flex-1 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
					onclick={handleConfirm}
				>
					{streamdown.translations.openLink}
				</button>
			</div>
		</div>
	</div>
{/if}
