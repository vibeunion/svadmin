<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import type { ProCardTab } from './ProCard.svelte';
  import { cn } from '../utils.js';

  let {
    tab,
    key,
    tabKey,
    active,
    disabled = false,
    icon,
    closable = false,
    onClose,
    destroyInactiveTabPane,
    class: className = '',
    children,
  }: {
    tab?: string;
    key?: string;
    tabKey?: string;
    active?: boolean;
    disabled?: boolean;
    icon?: string | Snippet | undefined;
    closable?: boolean;
    onClose?: ((key: string) => void) | undefined;
    destroyInactiveTabPane?: boolean | undefined;
    class?: string;
    children?: Snippet;
  } = $props();

  const getActiveTab = getContext<(() => string | undefined) | undefined>('svadmin-procard-tabs');
  const getParentDestroyInactive = getContext<(() => boolean | undefined) | undefined>('svadmin-procard-destroy-inactive');
  const tabRegistry = getContext<{ register: (pane: ProCardTab) => () => void } | undefined>('svadmin-procard-tabs-registry');
  const resolvedKey = $derived(key ?? tabKey ?? tab);
  $effect(() => {
    const paneKey = resolvedKey;
    if (!tabRegistry || !paneKey) return;
    return tabRegistry.register({
      key: paneKey,
      label: tab ?? paneKey,
      ...(disabled ? { disabled: true } : {}),
      ...(icon !== undefined ? { icon } : {}),
      ...(closable ? { closable: true } : {}),
      ...(onClose ? { onClose } : {}),
    });
  });
  const isActive = $derived(
    active !== undefined
      ? active
      : getActiveTab
        ? getActiveTab() === resolvedKey
        : true,
  );
  const shouldDestroyInactive = $derived(destroyInactiveTabPane ?? getParentDestroyInactive?.() ?? true);
</script>

<div
  role="tabpanel"
  data-svadmin-component="ProCardTabPane"
  data-tab-key={resolvedKey}
  data-disabled={disabled ? 'true' : undefined}
  hidden={!isActive}
  class={cn('svadmin-procard-tab-pane', className)}
>
  {#if children && (isActive || !shouldDestroyInactive)}
    {@render children()}
  {/if}
</div>
