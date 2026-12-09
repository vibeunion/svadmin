<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useAccess, useCan, type Action } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { Snippet } from 'svelte';
  import DataState from './content/DataState.svelte';
  import { evaluateSyncAccess } from './custom-route-access.js';

  interface Props {
    resource?: string | undefined;
    action?: Action | undefined;
    id?: string | number | undefined;
    access?: string | readonly string[] | undefined;
    accessAll?: readonly string[] | undefined;
    accessAny?: readonly string[] | undefined;
    children: Snippet;
  }

  let {
    resource,
    action = 'list',
    id,
    access,
    accessAll,
    accessAny,
    children,
  }: Props = $props();

  const adminContext = captureAdminContext();
  const syncAccess = useAccess();
  const i18n = useTranslation();
  const syncAllowed = $derived(
    evaluateSyncAccess(syncAccess, definedOptions({ access, accessAll, accessAny })),
  );
  const accessControlEnabled = $derived(
    Boolean(adminContext.accessControlProvider) && Boolean(resource),
  );
  const permission = useCan(() => (definedOptions({
    resource: resource || '__svadmin_sync_only__',
    action,
    id,
    queryOptions: { enabled: accessControlEnabled && syncAllowed },
  })));
  const denialDescription = $derived(
    permission.isError ? i18n.t('common.permissionUnavailable') : i18n.t('common.permissionDenied'),
  );
</script>

{#if !syncAllowed}
  <DataState state="forbidden" description={i18n.t('common.permissionDenied')} />
{:else if accessControlEnabled && permission.isLoading}
  <DataState state="loading" />
{:else if !accessControlEnabled || permission.allowed}
  {@render children()}
{:else}
  <DataState state={permission.isError ? 'error' : 'forbidden'} description={denialDescription} />
{/if}
