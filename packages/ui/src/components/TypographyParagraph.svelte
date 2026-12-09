<script lang="ts">
  import type { Snippet } from 'svelte';
  import TypographyText, {
    type TypographyCopyableConfig,
    type TypographyEditableConfig,
    type TypographyEllipsisConfig,
    type TypographyType,
  } from './TypographyText.svelte';
  import { cn } from '../utils.js';

  let {
    text = $bindable(''),
    type = 'default',
    bold = false,
    strong = false,
    italic = false,
    underline = false,
    delete: strikethrough = false,
    mark = false,
    code = false,
    blockquote = false,
    spacing = 'default',
    disabled = false,
    copyable = false,
    ellipsis = false,
    editable = false,
    class: className = '',
    children,
    onchange,
    oncopied,
  }: {
    text?: string;
    type?: TypographyType;
    bold?: boolean;
    strong?: boolean;
    italic?: boolean;
    underline?: boolean;
    delete?: boolean;
    mark?: boolean;
    code?: boolean;
    blockquote?: boolean;
    spacing?: 'default' | 'close';
    disabled?: boolean;
    copyable?: boolean | TypographyCopyableConfig;
    ellipsis?: boolean | TypographyEllipsisConfig;
    editable?: boolean | TypographyEditableConfig;
    class?: string;
    children?: Snippet;
    onchange?: ((text: string) => void) | undefined;
    oncopied?: (text: string) => void;
  } = $props();
</script>

<div
  class={cn('svadmin-typography-paragraph mb-4 text-sm leading-relaxed text-foreground', className)}
  data-svadmin-component="TypographyParagraph"
>
  <TypographyText
    bind:text
    {type}
    {bold}
    {strong}
    {italic}
    {underline}
    delete={strikethrough}
    {mark}
    {code}
    {blockquote}
    {spacing}
    {disabled}
    {copyable}
    {ellipsis}
    {editable}
    multiline={true}
    {onchange}
    {oncopied}
  >
    {#if children}{@render children()}{:else}{text}{/if}
  </TypographyText>
</div>
