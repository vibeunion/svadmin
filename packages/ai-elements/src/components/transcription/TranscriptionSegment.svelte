<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import type { TranscriptSegment } from './Transcription.svelte';
  import { segmentEnd, segmentStart, useTranscriptionContext } from './context.svelte.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class'> { segment: TranscriptSegment; index: number; class?: string; children?: Snippet<[TranscriptSegment, boolean, boolean]>; }
  let { segment, index, class: className = '', children, onclick, type = 'button', ...rest }: Props = $props();
  const transcription = useTranscriptionContext('TranscriptionSegment');
  const active = $derived(transcription.activeIndex === index);
  const past = $derived(transcription.currentTime >= segmentEnd(segment));
  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): void { onclick?.(event); if (!event.defaultPrevented && transcription.canSeek) transcription.seek(segmentStart(segment)); }
</script>

<button
  {...rest}
  {type}
  class={cn(
    'svadmin-ai-transcription-part__segment inline cursor-default rounded-sm border-0 px-1 py-0.5 text-left text-[0.8rem] leading-[1.55] [font:inherit] enabled:hover:cursor-pointer enabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    active
      ? 'svadmin-ai-transcription-part__segment--active bg-accent text-primary'
      : past
        ? 'svadmin-ai-transcription-part__segment--past bg-transparent text-muted-foreground'
        : 'bg-transparent text-muted-foreground/60',
    className,
  )}
  data-active={active}
  data-index={index}
  data-slot="transcription-segment"
  aria-current={active ? 'true' : undefined}
  onclick={handleClick}
>
  {#if children}{@render children(segment, active, past)}{:else}{segment.text}{/if}
</button>
