<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Plus } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import * as Card from '../ui/card/index.js';
  import { Badge } from '../ui/badge/index.js';

  export interface TemplateCardItem {
    id: string;
    title: string;
    description?: string;
    badge?: string;
    meta?: string;
    onClick?: () => void;
  }

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    tabs?: Snippet;
    filters?: Snippet;
    addCard?: Snippet;
    items?: Snippet;
    footer?: Snippet;
    cards?: TemplateCardItem[];
    onAddCard?: () => void;
    addCardLabel?: string;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    tabs,
    filters,
    addCard,
    items,
    footer,
    cards = [],
    onAddCard,
    addCardLabel,
    pageId = 'card-list',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedAddCardLabel = $derived(addCardLabel ?? (isZh ? '新增卡片' : 'Add item'));
  const hasToolbar = $derived(Boolean(tabs || filters));
</script>

{#snippet toolbar()}
  <div class="svadmin-card-list-template__toolbar">
    {#if tabs}{@render tabs()}{/if}
    {#if filters}{@render filters()}{/if}
  </div>
{/snippet}

{#snippet content()}
  <div class="svadmin-card-list-template__content">
    {#if addCard}
      {@render addCard()}
    {:else if onAddCard && items}
      <button
        type="button"
        onclick={onAddCard}
        class="flex items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/50 p-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
      >
        <Plus class="h-4 w-4" aria-hidden="true" />
        <span>{resolvedAddCardLabel}</span>
      </button>
    {/if}
    {#if items}
      {@render items()}
    {:else}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#if onAddCard}
          <button
            type="button"
            onclick={onAddCard}
            class="flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/50 p-5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
          >
            <Plus class="h-5 w-5" aria-hidden="true" />
            <span>{resolvedAddCardLabel}</span>
          </button>
        {/if}
        {#each cards as card (card.id)}
          {#if card.onClick}
            <button
              type="button"
              onclick={() => card.onClick?.()}
              class="h-full w-full text-start cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card.Card class="h-full transition-colors hover:border-primary/60">
                <Card.CardContent class="flex h-full flex-col gap-3 p-5">
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="text-sm font-semibold text-foreground">{card.title}</h3>
                    {#if card.badge}<Badge variant="secondary">{card.badge}</Badge>{/if}
                  </div>
                  {#if card.description}
                    <p class="text-xs text-muted-foreground">{card.description}</p>
                  {/if}
                  {#if card.meta}
                    <div class="mt-auto border-t border-border pt-2 text-xs text-muted-foreground">{card.meta}</div>
                  {/if}
                </Card.CardContent>
              </Card.Card>
            </button>
          {:else}
            <Card.Card class="h-full">
              <Card.CardContent class="flex h-full flex-col gap-3 p-5">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="text-sm font-semibold text-foreground">{card.title}</h3>
                  {#if card.badge}<Badge variant="secondary">{card.badge}</Badge>{/if}
                </div>
                {#if card.description}
                  <p class="text-xs text-muted-foreground">{card.description}</p>
                {/if}
                {#if card.meta}
                  <div class="mt-auto border-t border-border pt-2 text-xs text-muted-foreground">{card.meta}</div>
                {/if}
              </Card.CardContent>
            </Card.Card>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasToolbar ? { toolbar } : {})}
  primary={content}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '卡片列表' : 'Cards'}
/>

<style>
  .svadmin-card-list-template__toolbar { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--svadmin-space-3); min-width: 0; }
  .svadmin-card-list-template__content { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>
