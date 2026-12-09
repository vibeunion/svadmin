<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getResource, useAccess, useNavigation, useCan, useTranslation } from '@svadmin/core';
  import { Button } from '../ui/button/index.js';
  import { Plus } from '@lucide/svelte';
  import { isActionAllowedBySyncAccess, type ButtonAccessControl } from './access-control';

  const i18n = useTranslation();

  let {
    resource,
    label,
    children,
    hideText = false,
    accessControl = { enabled: true, hideIfUnauthorized: true },
    class: className = '',
  }: {
    resource: string;
    label?: string;
    children?: Snippet;
    hideText?: boolean;
    accessControl?: ButtonAccessControl;
    class?: string;
  } = $props();

  const nav = useNavigation();
  const syncAccess = useAccess();
  const resourceDefinition = $derived.by(() => {
    try {
      return getResource(resource);
    } catch {
      return null;
    }
  });
  const syncAllowed = $derived(isActionAllowedBySyncAccess(syncAccess, resource, 'create', accessControl?.accessKey));
  const can = useCan(() => ({
    resource,
    action: 'create',
    params: accessControl?.params,
    meta: accessControl?.meta,
    queryOptions: { enabled: (accessControl?.enabled ?? true) && syncAllowed }
  }));
  const policyAllowed = $derived(syncAllowed && can.allowed);
  const displayText = $derived(label ?? i18n.t('common.create'));
  const hidden = $derived(resourceDefinition?.canCreate === false || (accessControl?.hideIfUnauthorized && !policyAllowed));
</script>

{#if !hidden}
  <Button
    variant="default"
    size={hideText ? 'icon' : 'default'}
    class={className}
    aria-label={hideText ? displayText : undefined}
    disabled={!policyAllowed}
    onclick={() => nav.create(resource)}
  >
    <Plus class="h-4 w-4" />
    {#if !hideText}
      <span class="ms-1">
        {#if children}
          {@render children()}
        {:else}
          {displayText}
        {/if}
      </span>
    {/if}
  </Button>
{/if}
