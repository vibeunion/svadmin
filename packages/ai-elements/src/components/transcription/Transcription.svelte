<script module lang="ts">
  export interface TranscriptSegment {
    id?: string;
    text: string;
    start?: number;
    end?: number;
    startSecond?: number;
    endSecond?: number;
    speaker?: string;
    confidence?: number;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { Check, Copy, Search } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> {
    segments?: TranscriptSegment[];
    text?: string;
    title?: string;
    activeSegmentId?: string;
    currentTime?: number;
    search?: string;
    class?: string;
    children?: Snippet<[TranscriptSegment, number]>;
    onseek?: (time: number) => void;
    onSeek?: (time: number) => void;
    onsegmentclick?: (segment: TranscriptSegment) => void;
  }

  interface IndexedSegment { segment: TranscriptSegment; index: number; key: string; }

  let {
    segments = [],
    text,
    title = 'Transcript',
    activeSegmentId = $bindable<string | undefined>(undefined),
    currentTime = $bindable(0),
    search = $bindable(''),
    class: className = '',
    children,
    onseek,
    onSeek,
    onsegmentclick,
    ...rest
  }: Props = $props();

  import { provideTranscriptionContext, segmentEnd, segmentStart } from './context.svelte.js';

  let copied = $state(false);
  const transcriptText = $derived(text ?? segments.map((segment) => segment.text).join(' '));
  const indexedSegments = $derived(segments.map((segment, index): IndexedSegment => ({ segment, index, key: `${segment.id ?? 'segment'}-${segmentStart(segment)}-${segmentEnd(segment)}-${index}` })));
  const activeIndex = $derived(activeSegmentId === undefined
    ? segments.findIndex((segment) => segmentStart(segment) <= currentTime && currentTime < segmentEnd(segment))
    : segments.findIndex((segment) => segment.id === activeSegmentId));
  const visibleSegments = $derived(search.trim()
    ? indexedSegments.filter(({ segment }) => segment.text.toLowerCase().includes(search.trim().toLowerCase()) || segment.speaker?.toLowerCase().includes(search.trim().toLowerCase()))
    : indexedSegments);

  function formatTime(value?: number): string {
    if (value === undefined || !Number.isFinite(value)) return '';
    return `${Math.floor(value / 60)}:${Math.floor(value % 60).toString().padStart(2, '0')}`;
  }

  async function copyTranscript(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(transcriptText);
      copied = true;
      setTimeout(() => { copied = false; }, 1600);
    } catch {
      copied = false;
    }
  }

  function selectSegment(segment: TranscriptSegment): void {
    activeSegmentId = segment.id;
    currentTime = segmentStart(segment);
    onseek?.(segmentStart(segment));
    if (onSeek !== onseek) onSeek?.(segmentStart(segment));
    onsegmentclick?.(segment);
  }

  provideTranscriptionContext({
    get segments() { return segments; },
    get currentTime() { return currentTime; },
    get activeIndex() { return activeIndex; },
    seek(time) { currentTime = time; onseek?.(time); if (onSeek !== onseek) onSeek?.(time); },
    get canSeek() { return Boolean(onseek || onSeek); },
  });
</script>

<section aria-label={title} {...rest} class={cn('svadmin-ai-transcription overflow-hidden rounded-lg border border-border bg-card text-card-foreground', children ? 'svadmin-ai-transcription--compound flex flex-wrap gap-1 p-2' : 'grid gap-2.5', className)} data-slot="transcription">
  {#if children}
    {#each indexedSegments.filter(({ segment }) => segment.text.trim()) as entry (entry.key)}
      {@render children(entry.segment, entry.index)}
    {/each}
  {:else}
  <header class="svadmin-ai-transcription__header flex items-center justify-between gap-3 px-3 pt-2.5 pb-0.5">
    <div class="grid min-w-0 gap-0.5"><h3 class="m-0 text-[0.82rem] font-semibold">{title}</h3><span class="text-[0.7rem] text-muted-foreground">{segments.length ? `${segments.length} segments` : `${transcriptText.length} characters`}</span></div>
    <button type="button" class="svadmin-ai-transcription__copy inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-transparent text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45" aria-label={copied ? 'Transcript copied' : 'Copy transcript'} title={copied ? 'Copied' : 'Copy transcript'} onclick={() => void copyTranscript()} disabled={!transcriptText}>
      {#if copied}<Check size={14} aria-hidden="true" />{:else}<Copy size={14} aria-hidden="true" />{/if}<span class="svadmin-ai__sr-only sr-only">{copied ? 'Copied' : 'Copy transcript'}</span>
    </button>
  </header>
  <div class="svadmin-ai-transcription__toolbar px-3">
    <label class="flex items-center gap-1.5 text-muted-foreground"><Search size={14} aria-hidden="true" /><span class="svadmin-ai__sr-only sr-only">Search transcript</span><input class="svadmin-ai__input min-h-8 w-full rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="search" bind:value={search} placeholder="Search transcript" /></label>
  </div>
  {#if segments.length}
    <ol class="svadmin-ai-transcription__segments m-0 grid max-h-96 list-none gap-0.5 overflow-auto px-2 pb-2" aria-label="Transcript segments">
      {#each visibleSegments as entry (entry.key)}
        <li class={cn('svadmin-ai-transcription__segment rounded-md', activeIndex === entry.index && 'svadmin-ai-transcription__segment--active bg-accent')}>
          <button class="grid w-full cursor-pointer grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-2 rounded-[inherit] border-0 bg-transparent p-2 text-left text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" onclick={() => selectSegment(entry.segment)} aria-current={activeIndex === entry.index ? 'true' : undefined}>
            <span class="svadmin-ai-transcription__time text-[0.68rem] tabular-nums text-muted-foreground">{formatTime(segmentStart(entry.segment))}</span>
            <span class="svadmin-ai-transcription__segment-copy grid min-w-0 gap-0.5 leading-[1.45]">{#if entry.segment.speaker}<strong class="text-[0.7rem] text-primary">{entry.segment.speaker}</strong>{/if}<span class="text-[0.78rem] wrap-anywhere">{entry.segment.text}</span></span>
            {#if entry.segment.confidence !== undefined}<span class="svadmin-ai-transcription__confidence text-[0.68rem] tabular-nums text-muted-foreground" aria-label={`${Math.round(entry.segment.confidence * 100)} percent confidence`}>{Math.round(entry.segment.confidence * 100)}%</span>{/if}
          </button>
        </li>
      {:else}
        <li class="svadmin-ai-transcription__empty m-0 p-3 text-[0.78rem] leading-[1.55] text-muted-foreground">No matching transcript segments.</li>
      {/each}
    </ol>
  {:else}
    <p class="svadmin-ai-transcription__plain m-0 p-3 text-[0.78rem] leading-[1.55] text-muted-foreground">{transcriptText || 'No transcript available.'}</p>
  {/if}
  {/if}
</section>
