<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { useAIProviderContext, type AIProviderDirection } from '../ai-provider-context.js';
  import type { ChatSource } from '../contracts.js';
  import { cn, safeResourceUrl } from '../utils.js';
  import { provideSourcesContext } from './sources/context.svelte.js';
  import {
    applyAIProviderClassPrefix,
    resolveAIProviderDefaults,
  } from './copilot-provider-defaults.js';
  import {
    applyCitationBadgeActiveState,
    createSourcesAnchorController,
    findCitationKeyFromEvent,
  } from '../sources-anchor-sync.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'title'> & {
    sources?: ChatSource[];
    open?: boolean;
    activeKey?: string | undefined;
    title?: string;
    locale?: string | undefined;
    direction?: AIProviderDirection | undefined;
    class?: string;
    children?: Snippet;
    onOpenChange?: (open: boolean) => void;
    onActiveKeyChange?: (activeKey: string | undefined) => void;
  };

  let {
    sources = [],
    open = $bindable(false),
    activeKey = $bindable<string | undefined>(undefined),
    title,
    locale,
    direction,
    class: className = '',
    children,
    onOpenChange,
    onActiveKeyChange,
    ...rest
  }: Props = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );
  const resolvedTitle = $derived(title ?? aiContext.messages.sources.title);
  const rootClass = $derived(
    cn(
      applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai'), 'min-w-0',
      applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-sources'),
      'rounded-lg border border-border bg-card text-card-foreground',
      'my-2 text-sm',
      className,
    ),
  );

  const controller = createSourcesAnchorController({
    get sources() {
      return sources;
    },
    initialActiveKey: activeKey,
    onActiveKeyChange(nextKey) {
      activeKey = nextKey;
      onActiveKeyChange?.(nextKey);
    },
    onOpenChange(nextOpen) {
      open = nextOpen;
      onOpenChange?.(nextOpen);
    },
  });

  $effect(() => {
    const propKey = activeKey;
    if (controller.getActiveKey() !== propKey) {
      controller.setActiveKey(propKey, { silent: true });
    }
    if (typeof document !== 'undefined') applyCitationBadgeActiveState(document, controller, propKey);
  });

  $effect(() => {
    if (controller.getOpen() !== open) controller.setOpen(open);
  });

  $effect(() => {
    if (activeKey && sources.some((s, i) => (s.id ?? s.url ?? String(i)) === activeKey)) {
      open = true;
    }
  });

  function setOpen(nextOpen: boolean): void {
    open = nextOpen;
    onOpenChange?.(nextOpen);
  }

  function selectSource(key: string, openSources = false): void {
    controller.setActiveKey(key, openSources ? { open: true } : {});
  }

  function handleSourceClick(key: string, source: ChatSource): void {
    selectSource(key);
    defaults.telemetry.onSourceClick?.({
      component: 'Sources',
      sourceKey: key,
      title: source.title,
      ...(source.url ? { url: source.url } : {}),
    });
  }

  function handleDocumentClick(event: MouseEvent): void {
    const citationKey = findCitationKeyFromEvent(event);
    if (!citationKey) return;
    controller.selectByCitation(citationKey);
  }

  provideSourcesContext({
    get sources() {
      return sources;
    },
    get open() {
      return open;
    },
    setOpen,
  });
</script>

<svelte:document onclick={handleDocumentClick} />

{#if children || sources.length > 0}
  <div
    {...rest}
    class={rootClass}
    dir={defaults.direction}
    data-locale={defaults.localeTag}
    data-slot="sources"
    data-active-source-key={activeKey}
  >
    {#if children}
      {@render children()}
    {:else}
      <button
        type="button"
        class="svadmin-ai-sources__trigger flex w-full items-center gap-1.5 border-0 bg-transparent px-3 py-2 text-start font-semibold text-inherit focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none cursor-pointer"
        aria-expanded={open}
        onclick={() => setOpen(!open)}
      >
        <span>{resolvedTitle}</span>
        <span class=" rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-xs font-normal tabular-nums text-muted-foreground">
          {sources.length}
        </span>
      </button>
      {#if open}
        <ul class="m-0 list-none space-y-2 border-t border-border/70 p-3">
          {#each sources as source, index (source.id ?? source.url ?? `${source.title}-${index}`)}
            {@const itemKey = source.id ?? source.url ?? String(index)}
            {@const isActive = activeKey !== undefined && itemKey === activeKey}
            {@const href = safeResourceUrl(source.url)}
            <li>
              <div
                role="button"
                tabindex="0"
                data-source-key={itemKey}
                data-source-active={isActive ? 'true' : undefined}
                class={cn(
                  'rounded-[4px] px-2 py-1 transition-colors',
                  isActive ? 'bg-primary/10 ring-1 ring-primary/40' : 'hover:bg-[var(--svadmin-fill-1,var(--muted))]/40',
                )}
                onmouseenter={() => selectSource(itemKey)}
                onfocusin={() => selectSource(itemKey)}
                onclick={() => handleSourceClick(itemKey, source)}
                onkeydown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSourceClick(itemKey, source);
                  }
                }}
              >
                <div class="flex items-center gap-1.5">
                  <span class="inline-flex size-4 shrink-0 items-center justify-center rounded-[2px] bg-primary/12 font-mono text-[10px] font-semibold tabular-nums text-primary">
                    {index + 1}
                  </span>
                  {#if href}
                    <a
                      class="text-primary underline-offset-4 hover:underline"
                      {href}
                      target="_blank"
                      rel="external noreferrer"
                    >
                      {source.title}
                    </a>
                  {:else}
                    <span class="font-medium">{source.title}</span>
                  {/if}
                </div>
                {#if source.description}
                  <p class=" mt-0.5 mb-0 text-xs text-muted-foreground">{source.description}</p>
                {/if}
                {#if source.quote}
                  <blockquote class=" mt-1 mb-0 border-s-2 border-border ps-2 text-xs text-muted-foreground">
                    {source.quote}
                  </blockquote>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
  </div>
{/if}
