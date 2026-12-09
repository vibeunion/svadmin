<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import { getResource, useAccess, useNavigation, useCan, useTranslation } from '@svadmin/core';
  import { Button } from '../ui/button/index.js';
  import { Eye } from '@lucide/svelte';
  import { isActionAllowedBySyncAccess, withRecordId, type ButtonAccessControl } from './access-control';

  const i18n = useTranslation();

  let {
    resource,
    recordItemId,
    label,
    children,
    hideText = false,
    accessControl = { enabled: true, hideIfUnauthorized: true },
    onBeforeNavigate,
    class: className = '',
  }: {
    resource: string;
    recordItemId: string | number;
    label?: string;
    children?: Snippet;
    hideText?: boolean;
    accessControl?: ButtonAccessControl;
    onBeforeNavigate?: (navigate: () => void) => void;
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
  const syncAllowed = $derived(isActionAllowedBySyncAccess(syncAccess, resource, 'show', accessControl?.accessKey));
  const can = useCan(() => (definedOptions({
    resource,
    action: 'show',
    params: withRecordId(accessControl?.params, recordItemId),
    meta: accessControl?.meta,
    queryOptions: { enabled: (accessControl?.enabled ?? true) && syncAllowed }
  })));
  const policyAllowed = $derived(syncAllowed && can.allowed);
  const hidden = $derived(resourceDefinition?.canShow === false || (accessControl?.hideIfUnauthorized && !policyAllowed));
  const displayText = $derived(label ?? i18n.t('common.detail'));

  function navigateToRecord() {
    const navigate = () => nav.show(resource, recordItemId);
    if (onBeforeNavigate) onBeforeNavigate(navigate);
    else navigate();
  }
</script>

{#if !hidden}
  <Button
    variant="ghost"
    size={hideText ? 'icon' : 'sm'}
    class={className}
    aria-label={hideText ? displayText : undefined}
    disabled={!policyAllowed}
    onclick={navigateToRecord}
  >
    <Eye class="h-4 w-4" />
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
