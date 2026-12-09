<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import { getResource, useAccess, useNavigation, useCan, useTranslation } from '@svadmin/core';
  import { Button } from '../ui/button/index.js';
  import { Copy } from '@lucide/svelte';
  import { isActionAllowedBySyncAccess, withRecordId, type ButtonAccessControl } from './access-control';

  const i18n = useTranslation();

  let {
    resource,
    recordItemId,
    label,
    children,
    hideText = false,
    accessControl = { enabled: true, hideIfUnauthorized: true },
    class: className = '',
  }: {
    resource: string;
    recordItemId: string | number;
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
  const can = useCan(() => (definedOptions({
    resource,
    action: 'create',
    params: withRecordId(accessControl?.params, recordItemId),
    meta: accessControl?.meta,
    queryOptions: { enabled: (accessControl?.enabled ?? true) && syncAllowed }
  })));
  const policyAllowed = $derived(syncAllowed && can.allowed);
  const displayText = $derived(label ?? i18n.t('common.clone'));
  const hidden = $derived(resourceDefinition?.canCreate === false || (accessControl?.hideIfUnauthorized && !policyAllowed));
</script>

{#if !hidden}
  <Button
    variant="outline"
    size={hideText ? 'icon' : 'sm'}
    class={className}
    aria-label={hideText ? displayText : undefined}
    disabled={!policyAllowed}
    onclick={() => nav.clone(resource, recordItemId)}
  >
    <Copy class="h-4 w-4" />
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
