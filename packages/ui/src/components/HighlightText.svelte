<script lang="ts">
  import { cn } from '../utils.js';
  import { splitHighlights } from './highlight.js';

  export type HighlightTone = 'warning' | 'primary' | 'success';

  interface Props {
    text: string;
    query?: string | readonly string[];
    keyword?: string | readonly string[];
    keywords?: string | readonly string[];
    tone?: HighlightTone;
    caseSensitive?: boolean;
    wholeWord?: boolean;
    class?: string;
    highlightClass?: string;
    highlightClassName?: string;
  }

  let {
    text,
    query,
    keyword,
    keywords,
    tone = 'warning',
    caseSensitive = false,
    wholeWord = false,
    class: className = '',
    highlightClass = '',
    highlightClassName = '',
  }: Props = $props();

  const effectiveQuery = $derived(query ?? keyword ?? keywords);
  const effectiveHighlightClass = $derived(highlightClassName || highlightClass);
  const toneMarkClass = $derived(
    tone === 'primary'
      ? 'bg-primary/20 text-foreground'
      : tone === 'success'
        ? 'bg-emerald-500/22 text-foreground'
        : 'bg-amber-400/28 text-foreground',
  );

  const segments = $derived(
    splitHighlights(text, effectiveQuery, { caseSensitive, wholeWord }),
  );
</script>

<span
  class={cn('svadmin-highlight-text text-inherit wrap-anywhere', className)}
  data-slot="highlight-text"
  data-tone={tone}
>
  {#each segments as segment, index (index)}{#if segment.match}<mark
        class={cn(
          'svadmin-highlight-text__mark rounded-[2px] px-0.5',
          toneMarkClass,
          effectiveHighlightClass,
        )}>{segment.text}</mark
      >{:else}{segment.text}{/if}{/each}
</span>
