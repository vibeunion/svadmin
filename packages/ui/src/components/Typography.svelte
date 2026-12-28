<script lang="ts" module>
  export type TitleLevel = 1 | 2 | 3 | 4 | 5 | 6;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import TypographyText, {
    type TypographyEllipsisConfig,
    type TypographyType,
  } from './TypographyText.svelte';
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
    classNames,
    styles,
    style,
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
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Typography'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Typography'>> | undefined;
    style?: string;
    class?: string;
    children?: Snippet;
    onchange?: ((text: string) => void) | undefined;
    oncopied?: (text: string) => void;
  } = $props();

  const config = useComponentConfig();
  const effectiveLevel = $derived(heading ?? level);

  const levelSizeClass = $derived(
    effectiveLevel === 1
      ? '[font-size:var(--svadmin-text-display-1,2.25rem)]'
      : effectiveLevel === 2
        ? '[font-size:var(--svadmin-text-heading-2,2rem)]'
        : effectiveLevel === 3
          ? '[font-size:var(--svadmin-text-heading-3,1.75rem)]'
          : effectiveLevel === 4
            ? '[font-size:var(--svadmin-text-title-3,1.5rem)]'
            : effectiveLevel === 5
              ? '[font-size:var(--svadmin-text-title,1.25rem)]'
              : '[font-size:var(--svadmin-text-section,1rem)]',
  );

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Typography',
      props: { level: effectiveLevel, type, bold, disabled, copyable, editable },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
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
  class={cn(
    'svadmin-title m-0 leading-[1.35] text-foreground data-[level=4]:text-[length:var(--svadmin-text-body)] data-[level=5]:text-[length:var(--font-size-body-2,var(--svadmin-text-label))] data-[level=6]:text-[length:var(--font-size-body-1,var(--svadmin-text-caption))] [&_.svadmin-title__text]:text-inherit [&_.svadmin-title__text]:[font-size:inherit] [&_.svadmin-title__text]:[font-weight:inherit] [&_.svadmin-title__text]:[line-height:inherit]',
    bold ? 'font-bold' : 'font-medium',
    levelSizeClass,
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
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
      class={cn('svadmin-title__text', slotMap.classes.content)}
    >
      {#if children}{@render children()}{:else}{text}{/if}
    </TypographyText>
  {:else}
    {#if children}{@render children()}{:else}{text}{/if}
  {/if}
</svelte:element>
