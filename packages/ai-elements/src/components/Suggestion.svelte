<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type SuggestionSemanticSlot = 'root' | 'popup' | 'breadcrumb' | 'list' | 'item' | 'empty';

  export interface SuggestionEntry {
    readonly value: string;
    readonly label: string;
    readonly description?: string;
    readonly badge?: string;
    readonly disabled?: boolean;
    readonly triggerChar?: string;
    readonly children?: readonly SuggestionEntry[];
  }

  export type SuggestionItemsSource =
    | readonly SuggestionEntry[]
    | ((ctx: { readonly triggerChar: string; readonly query: string }) => readonly SuggestionEntry[]);

  export interface SuggestionChildContext {
    readonly isOpen: boolean;
    readonly activeTrigger: string;
    readonly query: string;
    readonly onTriggerInput: (text: string, cursorIndex?: number) => boolean;
    readonly onTriggerKeyDown: (event: KeyboardEvent) => boolean;
    readonly close: () => void;
  }

  export interface SuggestionProps {
    items: SuggestionItemsSource;
    open?: boolean;
    query?: string;
    activeTrigger?: string;
    triggerChars?: readonly string[];
    placement?: 'top' | 'bottom';
    emptyText?: string;
    onSelect?: (
      value: string,
      item: SuggestionEntry,
      trail: readonly SuggestionEntry[],
    ) => void;
    onOpenChange?: (open: boolean) => void;
    children?: Snippet<[SuggestionChildContext]>;
    classNames?: Partial<Readonly<Record<SuggestionSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<SuggestionSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    items,
    open = $bindable(false),
    query = $bindable(''),
    activeTrigger = $bindable('/'),
    triggerChars = ['/', '@'],
    placement = 'top',
    emptyText,
    onSelect,
    onOpenChange,
    children,
    classNames,
    styles,
    class: className = '',
    style,
  }: SuggestionProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<SuggestionSemanticSlot>(aiContext, 'Suggestion', classNames, styles),
  );
  const resolvedEmptyText = $derived(
    emptyText ?? (aiContext.locale === 'zh-CN' ? '无匹配指令' : 'No matching suggestions'),
  );

  let parentTrail = $state<SuggestionEntry[]>([]);
  let activeIndex = $state(0);

  function setOpen(next: boolean): void {
    if (open === next) return;
    open = next;
    if (!next) {
      parentTrail = [];
      activeIndex = 0;
    }
    onOpenChange?.(next);
  }

  const rootItems = $derived.by<readonly SuggestionEntry[]>(() => {
    const resolved = typeof items === 'function' ? items({ triggerChar: activeTrigger, query }) : items;
    return resolved.filter((it) => !it.triggerChar || it.triggerChar === activeTrigger);
  });

  const currentLevelItems = $derived.by<readonly SuggestionEntry[]>(() => {
    const lastParent = parentTrail[parentTrail.length - 1];
    const base = lastParent?.children ?? rootItems;
    const q = query.trim().toLowerCase();
    if (!q || parentTrail.length > 0) return base;
    return base.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.value.toLowerCase().includes(q) ||
        (it.description?.toLowerCase().includes(q) ?? false),
    );
  });

  $effect(() => {
    if (activeIndex >= currentLevelItems.length) {
      activeIndex = Math.max(0, currentLevelItems.length - 1);
    }
  });

  export function close(): void {
    setOpen(false);
  }

  export function handleInputText(text: string, cursorIndex = text.length): boolean {
    const head = text.slice(0, Math.max(0, cursorIndex));
    for (const ch of triggerChars) {
      if (!ch) continue;
      const escaped = ch.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
      const re = new RegExp(`(?:^|\\s)(${escaped})([^\\s]*)$`, 'u');
      const match = re.exec(head);
      if (match) {
        const nextTrigger = match[1] ?? ch;
        const nextQuery = match[2] ?? '';
        if (activeTrigger !== nextTrigger) {
          parentTrail = [];
        }
        activeTrigger = nextTrigger;
        query = nextQuery;
        activeIndex = 0;
        setOpen(true);
        return true;
      }
    }
    if (open) setOpen(false);
    return false;
  }

  function commitEntry(entry: SuggestionEntry): void {
    if (entry.disabled) return;
    if (entry.children && entry.children.length > 0) {
      parentTrail = [...parentTrail, entry];
      activeIndex = 0;
      return;
    }
    const fullTrail = [...parentTrail, entry];
    onSelect?.(entry.value, entry, fullTrail);
    setOpen(false);
  }

  export function handleKeyDown(event: KeyboardEvent): boolean {
    if (!open) return false;
    const count = currentLevelItems.length;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return true;
    }
    if (event.key === 'ArrowDown') {
      if (count === 0) return false;
      event.preventDefault();
      activeIndex = (activeIndex + 1) % count;
      return true;
    }
    if (event.key === 'ArrowUp') {
      if (count === 0) return false;
      event.preventDefault();
      activeIndex = (activeIndex - 1 + count) % count;
      return true;
    }
    if (event.key === 'ArrowRight') {
      const active = currentLevelItems[activeIndex];
      if (active && !active.disabled && active.children && active.children.length > 0) {
        event.preventDefault();
        parentTrail = [...parentTrail, active];
        activeIndex = 0;
        return true;
      }
      return false;
    }
    if (event.key === 'ArrowLeft' && parentTrail.length > 0) {
      event.preventDefault();
      parentTrail = parentTrail.slice(0, -1);
      activeIndex = 0;
      return true;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      const active = currentLevelItems[activeIndex];
      if (!active || active.disabled) return false;
      event.preventDefault();
      commitEntry(active);
      return true;
    }
    return false;
  }
</script>

<div
  class={cn('relative flex w-full flex-col', semantic.classes['root'], className)}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  dir={aiContext.dir}
  data-svadmin-component="Suggestion"
  data-slot="suggestion-root"
  data-testid="ai-suggestion-root"
>
  {#if open}
    <div
      class={cn(
        'z-40 flex max-h-64 w-full min-w-[220px] flex-col overflow-hidden rounded-[4px] border border-border bg-popover py-1 text-popover-foreground shadow-md',
        placement === 'top' ? 'mb-1.5' : 'mt-1.5 order-2',
        semantic.classes['popup'],
      )}
      style={semantic.styles['popup']}
      role="listbox"
      aria-label={aiContext.locale === 'zh-CN' ? '快捷指令建议' : 'Quick suggestions'}
      data-slot="suggestion-popup"
      data-testid="ai-suggestion-popup"
    >
      {#if parentTrail.length > 0}
        <button
          type="button"
          class={cn(
            'flex h-8 w-full items-center gap-1.5 border-b border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2)] hover:text-foreground cursor-pointer',
            semantic.classes['breadcrumb'],
          )}
          style={semantic.styles['breadcrumb']}
          data-slot="suggestion-breadcrumb"
          data-testid="ai-suggestion-back"
          onclick={() => {
            parentTrail = parentTrail.slice(0, -1);
            activeIndex = 0;
          }}
        >
          <ChevronLeft class="size-3.5 rtl:rotate-180" aria-hidden="true" />
          <span class="truncate">{parentTrail.map((p) => p.label).join(' / ')}</span>
        </button>
      {/if}

      {#if currentLevelItems.length === 0}
        <div
          class={cn('px-3 py-3 text-center text-xs text-muted-foreground', semantic.classes['empty'])}
          style={semantic.styles['empty']}
          data-slot="suggestion-empty"
          data-testid="ai-suggestion-empty"
        >
          {resolvedEmptyText}
        </div>
      {:else}
        <div
          class={cn('flex flex-col overflow-y-auto', semantic.classes['list'])}
          style={semantic.styles['list']}
          data-slot="suggestion-list"
        >
          {#each currentLevelItems as entry, idx (entry.value)}
            {@const isActive = idx === activeIndex}
            {@const hasChildren = Boolean(entry.children && entry.children.length > 0)}
            <button
              type="button"
              role="option"
              aria-selected={isActive}
              disabled={entry.disabled}
              class={cn(
                'flex min-h-9 w-full items-center justify-between gap-2 px-3 py-1.5 text-start text-sm transition-colors',
                isActive ? 'bg-[var(--svadmin-fill-2)] font-medium text-foreground' : 'text-foreground hover:bg-[var(--svadmin-fill-2)]',
                entry.disabled && 'cursor-not-allowed opacity-50',
                !entry.disabled && 'cursor-pointer',
                semantic.classes['item'],
              )}
              style={semantic.styles['item']}
              data-slot="suggestion-item"
              data-testid="ai-suggestion-item-{entry.value}"
              onmouseenter={() => {
                activeIndex = idx;
              }}
              onclick={() => commitEntry(entry)}
            >
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate">{entry.label}</span>
                {#if entry.description}
                  <span class="truncate text-xs font-normal text-muted-foreground">{entry.description}</span>
                {/if}
              </span>
              <span class="flex shrink-0 items-center gap-1.5">
                {#if entry.badge}
                  <span class="rounded-[2px] bg-[var(--svadmin-fill-2)] px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    {entry.badge}
                  </span>
                {/if}
                {#if hasChildren}
                  <ChevronRight class="size-3.5 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
                {/if}
              </span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  {#if children}
    {@render children({
      isOpen: open,
      activeTrigger,
      query,
      onTriggerInput: handleInputText,
      onTriggerKeyDown: handleKeyDown,
      close,
    })}
  {/if}
</div>
