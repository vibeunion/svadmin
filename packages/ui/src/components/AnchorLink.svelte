<script lang="ts">
  import { getContext, onDestroy, setContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { ANCHOR_CONTEXT_KEY, ANCHOR_LEVEL_KEY, type AnchorContextValue } from './Anchor.svelte';

  interface Props {
    href?: string | undefined;
    id?: string | undefined;
    title?: string | undefined;
    label?: string | undefined;
    level?: number | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    href,
    id,
    title,
    label,
    level,
    class: className = '',
    children,
  }: Props = $props();

  const anchorCtx = getContext<AnchorContextValue | undefined>(ANCHOR_CONTEXT_KEY);
  const parentLevel = getContext<number | undefined>(ANCHOR_LEVEL_KEY) ?? 0;
  const resolvedLevel = $derived(level ?? parentLevel + 1);
  setContext(ANCHOR_LEVEL_KEY, parentLevel + 1);

  const linkId = $derived(id ?? (href?.startsWith('#') ? href.slice(1) : href) ?? '');
  const linkLabel = $derived(title ?? label ?? linkId);
  const isActive = $derived(Boolean(anchorCtx && linkId && anchorCtx.active === linkId));
  const isHorizontal = $derived(anchorCtx?.direction === 'horizontal');

  let registeredId = '';
  $effect(() => {
    if (!anchorCtx) return;
    if (registeredId && registeredId !== linkId) {
      anchorCtx.unregisterLink(registeredId);
    }
    if (linkId && registeredId !== linkId) {
      anchorCtx.registerLink(linkId);
      registeredId = linkId;
    }
  });

  onDestroy(() => {
    if (anchorCtx && registeredId) {
      anchorCtx.unregisterLink(registeredId);
    }
  });
</script>

<li
  class={cn('svadmin-anchor__item list-none', className)}
  data-slot="anchor-link"
  data-active={isActive ? 'true' : undefined}
  style:padding-inline-start={!isHorizontal ? `${Math.max(0, resolvedLevel - 1) * 0.75}rem` : undefined}
>
  <a
    href={`#${linkId}`}
    data-anchor-target={linkId}
    class={cn(
      'svadmin-anchor__link block rounded-[2px] px-2 py-1 text-[13px] leading-5 no-underline transition-colors cursor-pointer focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
      isHorizontal
        ? cn(
            '-mb-[5px] w-auto rounded-none border-b-2 pb-1.5',
            isActive
              ? 'is-active border-primary font-medium text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )
        : isActive
          ? 'is-active bg-[var(--svadmin-fill-2)] font-medium text-primary'
          : 'text-muted-foreground hover:bg-[var(--svadmin-fill-2)] hover:text-foreground',
    )}
    aria-current={isActive ? 'location' : undefined}
    onclick={(e) => {
      e.preventDefault();
      anchorCtx?.jump(linkId);
    }}
  >
    {linkLabel}
  </a>
  {#if children}
    <ul class="svadmin-anchor__sublist m-0 flex list-none flex-col gap-0.5 p-0">
      {@render children()}
    </ul>
  {/if}
</li>
