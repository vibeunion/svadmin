<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    BubbleShape,
    BubbleStreamingAnimation,
    BubbleVariant,
  } from './Bubble.svelte';
  import type { BubbleDividerKind } from './BubbleDivider.svelte';
  import type { BubbleSystemTone } from './BubbleSystem.svelte';

  export type BubbleListSemanticSlot = 'root' | 'viewport' | 'item' | 'loading' | 'empty';

  export type BubbleListRole = 'user' | 'assistant' | 'system' | 'divider' | (string & {});

  export interface BubbleListItem {
    readonly key: string;
    readonly role?: BubbleListRole;
    readonly content?: string;
    readonly loading?: boolean;
    readonly variant?: BubbleVariant;
    readonly shape?: BubbleShape;
    readonly streamingAnimation?: BubbleStreamingAnimation;
    readonly editable?: boolean;
    readonly siblingCount?: number;
    readonly currentSibling?: number;
    readonly headerText?: string;
    readonly footerText?: string;
    readonly avatarText?: string;
    readonly systemTone?: BubbleSystemTone;
    readonly timestamp?: string | number | Date;
    readonly actionLabel?: string;
    readonly dividerKind?: BubbleDividerKind;
    readonly badge?: string;
  }

  export interface BubbleListRoleDefaults {
    readonly variant?: BubbleVariant;
    readonly shape?: BubbleShape;
    readonly streamingAnimation?: BubbleStreamingAnimation;
    readonly avatarText?: string;
    readonly headerText?: string;
    readonly align?: 'start' | 'end' | 'center';
  }

  export type BubbleListRolesConfig =
    | Partial<Readonly<Record<string, BubbleListRoleDefaults>>>
    | ((item: BubbleListItem, index: number) => BubbleListRoleDefaults | undefined);

  export interface BubbleListProps {
    items?: readonly BubbleListItem[];
    roles?: BubbleListRolesConfig;
    autoScroll?: boolean;
    stickThresholdPx?: number;
    onEditSubmit?: (key: string, newText: string) => void;
    onSwitchBranch?: (key: string, nextIndex: number) => void;
    onSystemAction?: (key: string) => void;
    emptyText?: string;
    empty?: Snippet;
    itemContent?: Snippet<[BubbleListItem, number]>;
    itemHeader?: Snippet<[BubbleListItem, number]>;
    itemFooter?: Snippet<[BubbleListItem, number]>;
    itemAvatar?: Snippet<[BubbleListItem, number]>;
    classNames?: Partial<Readonly<Record<BubbleListSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<BubbleListSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';
  import Bubble from './Bubble.svelte';
  import BubbleDivider from './BubbleDivider.svelte';
  import BubbleSystem from './BubbleSystem.svelte';

  let {
    items = [],
    roles,
    autoScroll = true,
    stickThresholdPx = 48,
    onEditSubmit,
    onSwitchBranch,
    onSystemAction,
    emptyText,
    empty,
    itemContent,
    itemHeader,
    itemFooter,
    itemAvatar,
    classNames,
    styles,
    class: className = '',
    style,
  }: BubbleListProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<BubbleListSemanticSlot>(aiContext, 'BubbleList', classNames, styles),
  );
  const resolvedEmptyText = $derived(
    emptyText ?? (aiContext.locale === 'zh-CN' ? '暂无对话消息' : 'No messages yet'),
  );

  let viewportEl = $state<HTMLDivElement | null>(null);
  let userPinnedAway = $state(false);

  function resolveRoleConfig(item: BubbleListItem, index: number): BubbleListRoleDefaults {
    if (!roles) return {};
    if (typeof roles === 'function') return roles(item, index) ?? {};
    const roleKey = item.role ?? 'assistant';
    return roles[roleKey] ?? {};
  }

  function handleScroll(): void {
    if (!viewportEl) return;
    const distance = viewportEl.scrollHeight - viewportEl.scrollTop - viewportEl.clientHeight;
    userPinnedAway = distance > stickThresholdPx;
  }

  export function scrollToBottom(behavior: 'auto' | 'smooth' | 'instant' = 'auto'): void {
    if (!viewportEl) return;
    userPinnedAway = false;
    if (typeof viewportEl.scrollTo === 'function') {
      viewportEl.scrollTo({ top: viewportEl.scrollHeight, behavior });
    } else {
      viewportEl.scrollTop = viewportEl.scrollHeight;
    }
  }

  export function scrollToKey(key: string, behavior: 'auto' | 'smooth' | 'instant' = 'smooth'): boolean {
    if (!viewportEl) return false;
    const target = viewportEl.querySelector<HTMLElement>(`[data-bubble-key="${CSS.escape(key)}"]`);
    if (!target) return false;
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior, block: 'nearest' });
    }
    return true;
  }

  const contentSignature = $derived(
    items.map((it) => `${it.key}:${(it.content ?? '').length}:${it.loading ? 1 : 0}`).join('|'),
  );

  $effect(() => {
    void contentSignature;
    if (!autoScroll || userPinnedAway || !viewportEl) return;
    viewportEl.scrollTop = viewportEl.scrollHeight;
  });
</script>

<div
  class={cn('flex min-h-0 w-full flex-1 flex-col', semantic.classes['root'], className)}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  dir={aiContext.dir}
  data-svadmin-component="BubbleList"
  data-slot="bubble-list-root"
  data-testid="ai-bubble-list"
>
  <div
    bind:this={viewportEl}
    class={cn(
      'flex min-h-0 w-full flex-1 flex-col gap-3 overflow-y-auto px-2 py-2',
      semantic.classes['viewport'],
    )}
    style={semantic.styles['viewport']}
    role="log"
    aria-live="polite"
    data-slot="bubble-list-viewport"
    onscroll={handleScroll}
  >
    {#if items.length === 0}
      <div
        class={cn(
          'flex flex-1 items-center justify-center py-8 text-xs text-muted-foreground',
          semantic.classes['empty'],
        )}
        style={semantic.styles['empty']}
        data-slot="bubble-list-empty"
        data-testid="ai-bubble-list-empty"
      >
        {#if empty}
          {@render empty()}
        {:else}
          <span>{resolvedEmptyText}</span>
        {/if}
      </div>
    {:else}
      {#each items as item, idx (item.key)}
        {@const role = item.role ?? 'assistant'}
        {@const roleCfg = resolveRoleConfig(item, idx)}
        {@const align = roleCfg.align ?? (role === 'user' ? 'end' : role === 'system' || role === 'divider' ? 'center' : 'start')}
        <div
          class={cn(
            'flex w-full',
            align === 'end' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start',
            semantic.classes['item'],
          )}
          style={semantic.styles['item']}
          data-slot="bubble-list-item"
          data-bubble-key={item.key}
          data-bubble-role={role}
        >
          {#if role === 'divider'}
            <BubbleDivider
              label={item.content ?? ''}
              {...(item.dividerKind !== undefined ? { kind: item.dividerKind } : {})}
              {...(item.badge !== undefined ? { badge: item.badge } : {})}
            />
          {:else if role === 'system'}
            <BubbleSystem
              label={item.content ?? ''}
              {...(item.systemTone !== undefined ? { tone: item.systemTone } : {})}
              {...(item.timestamp !== undefined ? { timestamp: item.timestamp } : {})}
              {...(item.actionLabel !== undefined ? { actionLabel: item.actionLabel } : {})}
              {...(onSystemAction ? { onAction: () => onSystemAction(item.key) } : {})}
            />
          {:else}
            {@const resolvedHeader = item.headerText ?? roleCfg.headerText}
            {@const resolvedAvatar = item.avatarText ?? roleCfg.avatarText}
            <Bubble
              from={role === 'user' ? 'user' : 'assistant'}
              text={item.content ?? ''}
              variant={item.variant ?? roleCfg.variant ?? 'filled'}
              shape={item.shape ?? roleCfg.shape ?? 'default'}
              streamingAnimation={item.streamingAnimation ?? roleCfg.streamingAnimation ?? 'none'}
              editable={item.editable ?? false}
              {...(onEditSubmit ? { onEditSubmit: (nextText: string) => onEditSubmit(item.key, nextText) } : {})}
              {...(item.siblingCount !== undefined ? { siblingCount: item.siblingCount } : {})}
              {...(item.currentSibling !== undefined ? { currentSibling: item.currentSibling } : {})}
              {...(onSwitchBranch ? { onSwitchBranch: (nextIdx: number) => onSwitchBranch(item.key, nextIdx) } : {})}
            >
              {#snippet avatar()}
                {#if itemAvatar}
                  {@render itemAvatar(item, idx)}
                {:else if resolvedAvatar}
                  <span
                    class="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary"
                    data-testid="ai-bubble-list-avatar"
                  >
                    {resolvedAvatar}
                  </span>
                {/if}
              {/snippet}
              {#snippet header()}
                {#if itemHeader}
                  {@render itemHeader(item, idx)}
                {:else if resolvedHeader}
                  <span>{resolvedHeader}</span>
                {/if}
              {/snippet}
              {#snippet footer()}
                {#if itemFooter}
                  {@render itemFooter(item, idx)}
                {:else if item.footerText}
                  <span>{item.footerText}</span>
                {/if}
              {/snippet}
              {#if item.loading}
                <div
                  class={cn(
                    'inline-flex items-center gap-1 py-1 text-muted-foreground',
                    semantic.classes['loading'],
                  )}
                  style={semantic.styles['loading']}
                  role="status"
                  aria-label={aiContext.locale === 'zh-CN' ? '生成中' : 'Generating'}
                  data-slot="bubble-list-loading"
                  data-testid="ai-bubble-list-loading"
                >
                  <span class="size-1.5 animate-pulse rounded-full bg-current"></span>
                  <span class="size-1.5 animate-pulse rounded-full bg-current"></span>
                  <span class="size-1.5 animate-pulse rounded-full bg-current"></span>
                </div>
              {:else if itemContent}
                {@render itemContent(item, idx)}
              {:else}
                <span>{item.content ?? ''}</span>
              {/if}
            </Bubble>
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</div>
