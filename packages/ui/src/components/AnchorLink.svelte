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
  class={cn('svadmin-anchor__item', className)}
  data-slot="anchor-link"
  data-active={isActive ? 'true' : undefined}
  style:padding-inline-start={`${Math.max(0, resolvedLevel - 1) * 0.75}rem`}
>
  <a
    href={`#${linkId}`}
    class="svadmin-anchor__link"
    class:is-active={isActive}
    aria-current={isActive ? 'location' : undefined}
    onclick={(e) => {
      e.preventDefault();
      anchorCtx?.jump(linkId);
    }}
  >
    {linkLabel}
  </a>
  {#if children}
    <ul class="svadmin-anchor__sublist">
      {@render children()}
    </ul>
  {/if}
</li>

<style>
  a.svadmin-anchor__link.is-active {
    border-inline-start-color: var(--primary);
    color: var(--primary);
    font-weight: 600;
  }
</style>
