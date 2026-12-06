<script lang="ts">
  import { Copy, Eye, Pencil, Trash2 } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as ContextMenu from './ui/context-menu/index.js';
  import CanAccess from './CanAccess.svelte';

  interface Props {
    resourceName: string;
    id: string | number;
    canEdit: boolean;
    canShow: boolean;
    canDelete: boolean;
    onEdit: (id: string | number) => void;
    onShow: (id: string | number) => void;
    onDelete: (id: string | number) => void;
  }

  let {
    resourceName,
    id,
    canEdit,
    canShow,
    canDelete,
    onEdit,
    onShow,
    onDelete,
  }: Props = $props();

  const i18n = useTranslation();
</script>

<ContextMenu.Content class="w-48">
  {#if canEdit}
    <CanAccess resource={resourceName} action="edit" params={{ id }}>
      <ContextMenu.Item onclick={() => onEdit(id)} class="gap-2">
        <Pencil class="h-4 w-4" /> {i18n.t('common.edit')}
      </ContextMenu.Item>
    </CanAccess>
  {/if}
  {#if canShow}
    <CanAccess resource={resourceName} action="show" params={{ id }}>
      <ContextMenu.Item onclick={() => onShow(id)} class="gap-2">
        <Eye class="h-4 w-4" /> {i18n.t('common.detail')}
      </ContextMenu.Item>
    </CanAccess>
  {/if}
  <ContextMenu.Item onclick={() => navigator.clipboard?.writeText(String(id))} class="gap-2">
    <Copy class="h-4 w-4" /> {i18n.t('common.copyId')}
  </ContextMenu.Item>
  {#if canDelete}
    <CanAccess resource={resourceName} action="delete" params={{ id }}>
      <ContextMenu.Separator />
      <ContextMenu.Item onclick={() => onDelete(id)} class="gap-2 text-destructive">
        <Trash2 class="h-4 w-4" /> {i18n.t('common.delete')}
      </ContextMenu.Item>
    </CanAccess>
  {/if}
</ContextMenu.Content>
