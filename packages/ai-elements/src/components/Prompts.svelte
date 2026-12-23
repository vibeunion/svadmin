<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { AIProviderDirection } from '../ai-provider-context.js';

  export interface PromptsItem {
    readonly key: string;
    readonly label?: string | undefined;
    readonly description?: string | undefined;
    readonly icon?: string | undefined;
    readonly badge?: string | undefined;
    readonly disabled?: boolean | undefined;
    readonly children?: readonly PromptsItem[] | undefined;
  }

  export type PromptsSemanticSlot =
    | 'root'
    | 'title'
    | 'list'
    | 'item'
    | 'itemTitle'
    | 'itemDescription'
    | 'subList'
    | 'subItem';

  export interface PromptsProps {
    readonly title?: string | Snippet | undefined;
    readonly items: readonly PromptsItem[];
    readonly wrap?: boolean | undefined;
    readonly vertical?: boolean | undefined;
    readonly disabled?: boolean | undefined;
    readonly onItemClick?: ((info: { readonly data: PromptsItem }) => void) | undefined;
    readonly locale?: string | undefined;
    readonly direction?: AIProviderDirection | undefined;
    readonly class?: string | undefined;
    readonly style?: string | undefined;
    readonly classNames?: Partial<Readonly<Record<PromptsSemanticSlot, string>>> | undefined;
    readonly styles?: Partial<Readonly<Record<PromptsSemanticSlot, string>>> | undefined;
  }
</script>

<script lang="ts">
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';
  import { applyAIProviderClassPrefix, resolveAIProviderDefaults } from './copilot-provider-defaults.js';

  let {
    title,
    items = [],
    wrap = true,
    vertical = false,
    disabled = false,
    onItemClick,
    locale,
    direction,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
  }: PromptsProps = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );
  const semantic = $derived(
    resolveAISemanticContext<PromptsSemanticSlot>(aiContext, 'Prompts', classNames, styles),
  );
  const mergedRootStyle = $derived(
    [rootStyle, semantic.styles.root].filter(Boolean).join('; ') || undefined,
  );

  function handleSelect(item: PromptsItem): void {
    if (disabled || item.disabled) return;
    onItemClick?.({ data: item });
  }
</script>

<div
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-prompts'),
    'flex w-full min-w-0 flex-col gap-2.5 text-foreground',
    semantic.classes.root,
    className,
  )}
  style={mergedRootStyle}
  dir={defaults.direction}
  data-locale={defaults.localeTag}
  data-svadmin-component="Prompts"
  data-wrap={wrap ? 'true' : 'false'}
  data-vertical={vertical ? 'true' : 'false'}
  data-testid="ai-prompts"
>
  {#if title}
    <div
      class={cn('text-xs font-semibold tracking-wide text-muted-foreground', semantic.classes.title)}
      style={semantic.styles.title}
      data-slot="prompts-title"
    >
      {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
    </div>
  {/if}

  <div
    class={cn(
      'flex gap-2.5',
      vertical ? 'flex-col items-stretch' : wrap ? 'flex-row flex-wrap' : 'flex-row overflow-x-auto',
      semantic.classes.list,
    )}
    style={semantic.styles.list}
    data-slot="prompts-list"
  >
    {#each items as item (item.key)}
      {@const itemDisabled = Boolean(disabled || item.disabled)}
      {#if item.children && item.children.length > 0}
        <div
          data-prompt-group={item.key}
          class={cn(
            'flex min-w-52 flex-1 flex-col gap-2 rounded-xl border border-border bg-muted/25 p-3.5',
            semantic.classes.item,
          )}
          style={semantic.styles.item}
        >
          <div class="flex items-center gap-2">
            {#if item.icon}
              <span class="text-sm" aria-hidden="true">{item.icon}</span>
            {/if}
            {#if item.label}
              <span
                class={cn('text-sm font-semibold text-foreground', semantic.classes.itemTitle)}
                style={semantic.styles.itemTitle}
              >
                {item.label}
              </span>
            {/if}
            {#if item.badge}
              <span class="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                {item.badge}
              </span>
            {/if}
          </div>
          {#if item.description}
            <p
              class={cn('m-0 text-xs text-muted-foreground', semantic.classes.itemDescription)}
              style={semantic.styles.itemDescription}
            >
              {item.description}
            </p>
          {/if}
          <div
            class={cn('mt-1 flex flex-col gap-1.5', semantic.classes.subList)}
            style={semantic.styles.subList}
          >
            {#each item.children as child (child.key)}
              {@const childDisabled = Boolean(itemDisabled || child.disabled)}
              <button
                type="button"
                data-prompt-key={child.key}
                disabled={childDisabled}
                class={cn(
                  'flex w-full items-start gap-2 rounded-lg border border-transparent bg-card px-3 py-2 text-start text-xs text-foreground transition-colors cursor-pointer hover:border-primary/40 hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-50',
                  semantic.classes.subItem,
                )}
                style={semantic.styles.subItem}
                onclick={() => handleSelect(child)}
              >
                {#if child.icon}
                  <span class="shrink-0" aria-hidden="true">{child.icon}</span>
                {/if}
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                  {#if child.label}
                    <span class="font-medium text-foreground">{child.label}</span>
                  {/if}
                  {#if child.description}
                    <span class="text-[11px] text-muted-foreground">{child.description}</span>
                  {/if}
                </span>
              </button>
            {/each}
          </div>
        </div>
      {:else}
        <button
          type="button"
          data-prompt-key={item.key}
          disabled={itemDisabled}
          class={cn(
            'flex items-start gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-start transition-colors cursor-pointer hover:border-primary/50 hover:bg-muted/60 focus-visible:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
            vertical ? 'w-full' : 'min-w-44',
            semantic.classes.item,
          )}
          style={semantic.styles.item}
          onclick={() => handleSelect(item)}
        >
          {#if item.icon}
            <span class="mt-0.5 shrink-0 text-sm" aria-hidden="true">{item.icon}</span>
          {/if}
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="flex items-center gap-1.5">
              {#if item.label}
                <span
                  class={cn('text-sm font-medium text-foreground', semantic.classes.itemTitle)}
                  style={semantic.styles.itemTitle}
                >
                  {item.label}
                </span>
              {/if}
              {#if item.badge}
                <span class="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  {item.badge}
                </span>
              {/if}
            </span>
            {#if item.description}
              <span
                class={cn('text-xs text-muted-foreground', semantic.classes.itemDescription)}
                style={semantic.styles.itemDescription}
              >
                {item.description}
              </span>
            {/if}
          </span>
        </button>
      {/if}
    {/each}
  </div>
</div>
