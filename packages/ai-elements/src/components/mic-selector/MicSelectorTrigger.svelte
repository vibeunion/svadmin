<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown, Mic } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useMicSelectorContext } from './context.svelte.js';

  type Props = { class?: string; children?: Snippet; disabled?: boolean; ariaLabel?: string };
  let { class: className = '', children, disabled = false, ariaLabel = 'Select microphone' }: Props = $props();
  const selector = useMicSelectorContext();
</script>

<button type="button" class={cn('inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-border bg-transparent text-foreground hover:bg-muted svadmin-ai-mic-selector__trigger justify-between min-w-[12rem]', className)} {disabled} aria-label={ariaLabel} aria-expanded={selector.open} onclick={() => selector.setOpen(!selector.open)}><Mic size={15} aria-hidden="true" />{#if children}{@render children()}{:else}<span>{selector.value ? selector.devices.find((device) => device.deviceId === selector.value)?.label || 'Selected microphone' : 'Select microphone'}</span>{/if}<ChevronDown size={14} aria-hidden="true" /></button>
