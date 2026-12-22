<script lang="ts">
  import RecordRowActions from './RecordRowActions.svelte';

  interface Props {
    resourceName: string;
    id: string | number;
    canShow: boolean;
    canEdit: boolean;
    canDelete: boolean;
    onShow: () => void;
    onEdit: () => void;
    onQuickEdit: () => void;
    onDelete: () => void;
  }

  let { resourceName, id, canShow, canEdit, canDelete, onShow, onEdit, onQuickEdit, onDelete }: Props = $props();
</script>

<RecordRowActions {resourceName} {id} {canShow} {canEdit} {canDelete} {onShow} {onEdit} {onQuickEdit} {onDelete} />
