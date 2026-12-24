<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'; import { cn } from '../../utils.js'; import { sanitizePreviewUrl, useWebPreviewContext } from './context.svelte.js';
  interface Props extends Omit<HTMLInputAttributes, 'class' | 'value'> { value?: string; class?: string; onnavigate?: (url: string) => void; }
  let { value = $bindable(), class: className = '', onnavigate, oninput, onkeydown, ...rest }: Props = $props(); const preview = useWebPreviewContext('WebPreviewUrl'); let draft = $state(value ?? preview.url); let lastContextUrl = $state(''); const invalid = $derived(Boolean(draft.trim()) && !sanitizePreviewUrl(draft));
  $effect(() => { const currentUrl = preview.url; if (currentUrl !== lastContextUrl) { lastContextUrl = currentUrl; draft = currentUrl; value = currentUrl; } });
  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }): void { draft = event.currentTarget.value; value = draft; oninput?.(event); }
  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }): void { if (event.key === 'Enter' && preview.navigate(draft)) { value = draft.trim(); onnavigate?.(value); } onkeydown?.(event); }
</script>

<input {...rest} class={cn('svadmin-ai-web-part__url min-h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-1 text-xs text-foreground [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[invalid=true]:border-destructive', className)} value={draft} inputmode="url" placeholder="Enter URL…" aria-invalid={invalid} data-slot="web-preview-url" oninput={handleInput} onkeydown={handleKeydown} />
