<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { ResourceRendering } from '../rendering/index.js';
  import type { DetailWorkspaceSectionsConfig } from './detail-workspace.js';
  import { getConfirmDialogModule, getDetailSectionsModule } from './auto-table-helpers.js';
  import RecordDetailDrawer from './RecordDetailDrawer.svelte';
  import QuickEditDrawer from './QuickEditDrawer.svelte';

  interface Props {
    resourceName: string;
    activeRendering: ResourceRendering | undefined;
    detailWorkspace?: DetailWorkspaceSectionsConfig | undefined;
    detailRecordId?: string | number | undefined;
    detailOpen: boolean;
    quickEditId?: string | number | undefined;
    canRead: boolean;
    canEdit: boolean;
    confirmOpen: boolean;
    confirmMessage: string;
    confirmPending: boolean;
    deletePermissionLoading: boolean;
    onConfirmDelete: () => void;
    onCancelDelete: () => void;
    onCloseDetail: () => void;
    onCloseQuickEdit: () => void;
  }

  let {
    resourceName,
    activeRendering,
    detailWorkspace,
    detailRecordId,
    detailOpen,
    quickEditId,
    canRead,
    canEdit,
    confirmOpen,
    confirmMessage,
    confirmPending,
    deletePermissionLoading,
    onConfirmDelete,
    onCancelDelete,
    onCloseDetail,
    onCloseQuickEdit,
  }: Props = $props();

  const i18n = useTranslation();
</script>

{#if confirmOpen}
  {#await getConfirmDialogModule() then confirmDialogModule}
    <confirmDialogModule.default
      open={confirmOpen}
      message={confirmMessage}
      confirmText={i18n.t('common.delete')}
      confirming={confirmPending || deletePermissionLoading}
      onconfirm={onConfirmDelete}
      oncancel={onCancelDelete}
    />
  {/await}
{/if}

{#snippet workspaceSections()}
  {#if detailRecordId != null && detailWorkspace}
    {#await getDetailSectionsModule() then detailSectionsModule}
      <detailSectionsModule.default {resourceName} recordId={detailRecordId} sections={detailWorkspace} />
    {/await}
  {/if}
{/snippet}

{#if detailRecordId != null}
  <RecordDetailDrawer
    rendering={activeRendering}
    {resourceName}
    open={detailOpen}
    recordId={detailRecordId}
    onClose={onCloseDetail}
    {...definedOptions({ extraSections: detailWorkspace ? workspaceSections : undefined })}
  />
{/if}

{#if quickEditId != null && canRead && canEdit}
  {#key quickEditId}
    <QuickEditDrawer rendering={activeRendering} {resourceName} recordId={quickEditId} onClose={onCloseQuickEdit} />
  {/key}
{/if}
