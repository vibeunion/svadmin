<script lang="ts">
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button, ListPage } from '@svadmin/ui';
  import { demoRendering } from '../../resource-rendering';

  const DOMAIN_SHOWCASE_RESOURCES = new Set([
    'products',
    'skus',
    'categories',
    'suppliers',
    'warehouses',
    'notifications',
    'store_client_products',
    'store_client_orders',
    'project_planning',
    'store_admin',
    'store_services',
    'ai_prompt',
    'invoice_generator',
    'billing_plans',
    'billing_invoices',
    'billing_subscriptions',
    'security_sessions',
    'security_devices',
    'security_allowed_ips',
    'referral_invites',
  ]);

  let { resourceName }: { resourceName: string } = $props();

  const i18n = useTranslation();
  const adminContext = captureAdminContext();
  const isZh = $derived(i18n.locale === 'zh-CN');
  const hasDomainWorkspace = $derived(DOMAIN_SHOWCASE_RESOURCES.has(resourceName));

  function openWorkspaceView(): void {
    void adminContext.navigate(`/${resourceName}?view=workspace`);
  }
</script>

<div
  data-svadmin-content-page={`list-${resourceName}`}
  data-svadmin-component="StandardResourceListPage"
  data-svadmin-resource={resourceName}
>
  <ListPage {resourceName} rendering={demoRendering(resourceName)} selectable>
    {#snippet headerActions()}
      {#if hasDomainWorkspace}
        <Button
          variant="outline"
          size="sm"
          data-switch-workspace-view
          onclick={openWorkspaceView}
        >
          {isZh ? '行业工作台视图' : 'Workspace view'}
        </Button>
      {/if}
    {/snippet}
  </ListPage>
</div>
