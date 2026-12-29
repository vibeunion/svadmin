<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useAccess, type MenuItem, type ResourceDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { Component, Snippet } from 'svelte';
  import type { ComponentRegistry } from '../component-registry.svelte.js';
  import ResourceOverview from './ResourceOverview.svelte';
  import DataState from './content/DataState.svelte';
  import ErrorBoundary from './ErrorBoundary.svelte';
  import ErrorPage from './ErrorPage.svelte';
  import ResourceAccessGuard from './ResourceAccessGuard.svelte';
  import RouteAccessGuard from './RouteAccessGuard.svelte';
  import { evaluateSyncAccess, resolveCustomRouteAccess, type SyncAccessRequirement } from './custom-route-access.js';
  import type { NotificationPreferencesProvider } from './NotificationsSettings.svelte';
  import type { MemberDirectoryProvider } from './account/MemberDirectory.svelte';
  import {
    isBuiltinAdminRoute,
    resolveRouteStateForPath,
    type AdminPageRouteLike,
  } from './admin-route-helpers.js';

  // 内置账户/资料路由表按命中分支动态分包，避免普通首页/资源页首屏打包。
  let builtinRoutesModulePromise: Promise<typeof import('./AdminAppBuiltinRoutes.svelte')> | null = null;
  function getBuiltinRoutesModule(): Promise<typeof import('./AdminAppBuiltinRoutes.svelte')> {
    builtinRoutesModulePromise ??= import('./AdminAppBuiltinRoutes.svelte');
    return builtinRoutesModulePromise;
  }

  interface ResourcePagesOverride {
    list?: Component<{ resourceName: string }>;
    create?: Component<{ resourceName: string; mode?: 'create' }>;
    edit?: Component<{ resourceName: string; mode?: 'edit'; id?: string | number }>;
    show?: Component<{ resourceName: string; id?: string | number }>;
    clone?: Component<{ resourceName: string; mode?: 'clone'; id?: string | number }>;
  }

  let {
    routePath,
    routeParams,
    resources,
    resourcePages,
    mergedComponents,
    menu,
    pageRoutes,
    dashboard,
    isolateRouteErrors = true,
    routeErrorFallback,
    notificationPreferencesProvider,
    memberDirectoryProvider,
  }: {
    routePath: string;
    routeParams?: Record<string, string | undefined>;
    resources: readonly ResourceDefinition[];
    resourcePages?: Record<string, ResourcePagesOverride> | undefined;
    mergedComponents: ComponentRegistry;
    menu?: readonly MenuItem[] | undefined;
    pageRoutes?: readonly AdminPageRouteLike[] | undefined;
    dashboard?: Snippet | undefined;
    isolateRouteErrors?: boolean;
    routeErrorFallback?: Snippet<[{ error: Error; reset: () => void }]>;
    notificationPreferencesProvider?: NotificationPreferencesProvider;
    memberDirectoryProvider?: MemberDirectoryProvider;
  } = $props();

  const translation = useTranslation();
  const syncAccess = useAccess();

  const resolved = $derived(
    resolveRouteStateForPath(routePath, resources, pageRoutes, routeParams),
  );
  const renderedRoute = $derived(resolved.route);
  const renderedParams = $derived(resolved.params);
  const renderedResourceName = $derived(resolved.resourceName);
  const renderedHasRouteResource = $derived(resolved.hasRouteResource);
  const renderedResourceDef = $derived(
    renderedResourceName ? resources.find((r) => r.name === renderedResourceName) : undefined,
  );
  const resourceSyncAllowed = $derived(
    !renderedResourceDef || evaluateSyncAccess(syncAccess, renderedResourceDef as ResourceDefinition & SyncAccessRequirement),
  );
  const renderedResourcePages = $derived(
    renderedResourceName ? resourcePages?.[renderedResourceName] : undefined,
  );
</script>

{#key `${resolved.path}:${renderedRoute}:${renderedResourceName ?? ''}:${renderedParams['id'] ?? ''}:${renderedParams['variant'] ?? ''}:${renderedParams['columns'] ?? ''}`}
  <div class="animate-[svadmin-overlay-enter_180ms_ease-out] motion-reduce:animate-none" data-svadmin-route-boundary={isolateRouteErrors ? 'true' : undefined}>
    {#snippet routeOutlet()}
      {#if isBuiltinAdminRoute(renderedRoute)}
        {#await getBuiltinRoutesModule() then builtinRoutesModule}
          <builtinRoutesModule.default
            {renderedRoute}
            renderedPath={resolved.path}
            {renderedParams}
            {menu}
            {...definedOptions({ notificationPreferencesProvider, memberDirectoryProvider })}
          />
        {/await}
      {:else if resolved.customRouteMatch}
        {@const CustomPage = resolved.customRouteMatch.candidate.component}
        {@const routeAccess = resolveCustomRouteAccess(
          resolved.customRouteMatch.candidate,
          resolved.path,
          menu,
          resolved.customRouteMatch.params,
        )}
        {#if routeAccess}
          <RouteAccessGuard
            {...definedOptions({
              resource: routeAccess.resource,
              action: routeAccess.action,
              id: routeAccess.id,
              access: routeAccess.access,
              accessAll: routeAccess.accessAll,
              accessAny: routeAccess.accessAny,
            })}
          >
            <CustomPage route={resolved.customRouteMatch.candidate.path} params={resolved.customRouteMatch.params} />
          </RouteAccessGuard>
        {:else}
          <CustomPage route={resolved.customRouteMatch.candidate.path} params={resolved.customRouteMatch.params} />
        {/if}
      {:else if renderedRoute === '/' || renderedRoute === '' || renderedRoute === '/inventory-dashboard'}
        {#if dashboard}
          {@render dashboard()}
        {:else}
          <ResourceOverview />
        {/if}
      {:else if (renderedRoute === '/:resource' || renderedRoute === '/:parent/:parentId/:resource') && renderedHasRouteResource && renderedResourceName !== undefined}
        {#if !resourceSyncAllowed}
          <DataState state="forbidden" description={translation.t('common.permissionDenied')} />
        {:else}
          {#key renderedResourceName}
            {@const Comp = renderedResourcePages?.list ?? mergedComponents.AutoTable}
            <ResourceAccessGuard resourceName={renderedResourceName} action="list">
              <Comp resourceName={renderedResourceName} />
            </ResourceAccessGuard>
          {/key}
        {/if}
      {:else if (renderedRoute === '/:resource/create' || renderedRoute === '/:parent/:parentId/:resource/create') && renderedHasRouteResource && renderedResourceName !== undefined}
        {#if !resourceSyncAllowed}
          <DataState state="forbidden" description={translation.t('common.permissionDenied')} />
        {:else}
          {#key renderedResourceName}
            {@const Comp = renderedResourcePages?.create ?? mergedComponents.AutoForm}
            <ResourceAccessGuard resourceName={renderedResourceName} action="create">
              <Comp resourceName={renderedResourceName} mode="create" />
            </ResourceAccessGuard>
          {/key}
        {/if}
      {:else if renderedHasRouteResource && resolved.recordInvalid}
        <DataState state="error" title={translation.t('common.operationFailed')} />
      {:else if (renderedRoute === '/:resource/edit/:id' || renderedRoute === '/:resource/:id/edit' || renderedRoute === '/:parent/:parentId/:resource/edit/:id') && renderedHasRouteResource && renderedResourceName !== undefined && resolved.recordId !== undefined}
        {#if !resourceSyncAllowed}
          <DataState state="forbidden" description={translation.t('common.permissionDenied')} />
        {:else}
          {#key `${renderedResourceName}-${resolved.recordId}`}
            {@const Comp = renderedResourcePages?.edit ?? mergedComponents.AutoForm}
            <ResourceAccessGuard resourceName={renderedResourceName} action="edit" id={resolved.recordId}>
              <Comp resourceName={renderedResourceName} mode="edit" id={resolved.recordId} />
            </ResourceAccessGuard>
          {/key}
        {/if}
      {:else if (renderedRoute === '/:resource/show/:id' || renderedRoute === '/:resource/:id' || renderedRoute === '/:parent/:parentId/:resource/show/:id') && renderedHasRouteResource && renderedResourceName !== undefined && resolved.recordId !== undefined}
        {#if !resourceSyncAllowed}
          <DataState state="forbidden" description={translation.t('common.permissionDenied')} />
        {:else}
          {#key `${renderedResourceName}-${resolved.recordId}`}
            {@const Comp = renderedResourcePages?.show ?? mergedComponents.ShowPage}
            <ResourceAccessGuard resourceName={renderedResourceName} action="show" id={resolved.recordId}>
              <Comp resourceName={renderedResourceName} id={resolved.recordId} />
            </ResourceAccessGuard>
          {/key}
        {/if}
      {:else if (renderedRoute === '/:resource/clone/:id' || renderedRoute === '/:parent/:parentId/:resource/clone/:id') && renderedHasRouteResource && renderedResourceName !== undefined && resolved.recordId !== undefined}
        {#if !resourceSyncAllowed}
          <DataState state="forbidden" description={translation.t('common.permissionDenied')} />
        {:else}
          {#key `${renderedResourceName}-clone-${resolved.recordId}`}
            {@const Comp = renderedResourcePages?.clone ?? mergedComponents.AutoForm}
            <ResourceAccessGuard resourceName={renderedResourceName} action="create" id={resolved.recordId} requireSourceRead>
              <Comp resourceName={renderedResourceName} mode="clone" id={resolved.recordId} />
            </ResourceAccessGuard>
          {/key}
        {/if}
      {:else}
        {@const ErrorComp = mergedComponents.ErrorPage || ErrorPage}
        <ErrorComp status="404" />
      {/if}
    {/snippet}

    {#if isolateRouteErrors}
      <ErrorBoundary inline {...definedOptions({ fallback: routeErrorFallback })}>
        {@render routeOutlet()}
      </ErrorBoundary>
    {:else}
      {@render routeOutlet()}
    {/if}
  </div>
{/key}
