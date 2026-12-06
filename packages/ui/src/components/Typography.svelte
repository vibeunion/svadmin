<script lang="ts" module>
  export type TitleLevel = 1 | 2 | 3 | 4 | 5 | 6;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import TypographyText, { type TypographyEllipsisConfig, type TypographyType } from './TypographyText.svelte';
  import { cn } from '../utils.js';

  let {
    level = 1,
    heading,
    text = $bindable(''),
    type = 'default',
    bold = false,
    disabled = false,
    italic = false,
    underline = false,
    delete: strikethrough = false,
    mark = false,
    code = false,
    blockquote = false,
    spacing = 'default',
    copyable = false,
    editable = false,
    ellipsis = false,
    class: className = '',
    children,
    onchange,
    oncopied,
  }: {
    level?: TitleLevel;
    heading?: TitleLevel;
    text?: string;
    type?: TypographyType;
    bold?: boolean;
    disabled?: boolean;
    italic?: boolean;
    underline?: boolean;
    delete?: boolean;
    mark?: boolean;
    code?: boolean;
    blockquote?: boolean;
    spacing?: 'default' | 'close';
    copyable?: boolean;
    editable?: boolean;
    ellipsis?: boolean | TypographyEllipsisConfig;
    class?: string;
    children?: Snippet;
    onchange?: ((text: string) => void) | undefined;
    oncopied?: (text: string) => void;
  } = $props();

  const effectiveLevel = $derived(heading ?? level);
  const useTypographyFeatures = $derived(
    type !== 'default' ||
      disabled ||
      italic ||
      underline ||
      strikethrough ||
      mark ||
      code ||
      blockquote ||
      spacing !== 'default' ||
      copyable ||
      editable ||
      Boolean(ellipsis),
  );
</script>

<svelte:element
  this={`h${effectiveLevel}`}
  class={cn('svadmin-title', bold && 'font-bold', className)}
  data-level={effectiveLevel}
  data-heading={effectiveLevel}
  data-type={type !== 'default' ? type : undefined}
>
  {#if useTypographyFeatures}
    <TypographyText
      bind:text
      {type}
      {bold}
      {disabled}
      {italic}
      {underline}
      delete={strikethrough}
      {mark}
      {code}
      {blockquote}
      {spacing}
      {copyable}
      {editable}
      {ellipsis}
      {onchange}
      {oncopied}
      class="text-[length:inherit] font-[weight:inherit] leading-[inherit] text-[color:inherit]"
    >
      {#if children}{@render children()}{:else}{text}{/if}
    </TypographyText>
  {:else}
    {#if children}{@render children()}{:else}{text}{/if}
  {/if}
</svelte:element>
