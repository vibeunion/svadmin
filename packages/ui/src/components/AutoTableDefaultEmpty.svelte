<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DataState from './content/DataState.svelte';
  import { Button } from './ui/button/index.js';

  interface Props {
    hasCriteria: boolean;
    canCreate: boolean;
    onClearFilters: () => void;
    onCreate: () => void;
  }

  let { hasCriteria, canCreate, onClearFilters, onCreate }: Props = $props();
  const i18n = useTranslation();
</script>

<DataState
  state={hasCriteria ? 'filtered-empty' : 'empty'}
  description={i18n.t(hasCriteria ? 'empty.description' : canCreate ? 'common.noDataHint' : 'common.noData')}
>
  {#snippet action()}
    {#if hasCriteria}
      <Button variant="outline" size="sm" onclick={onClearFilters}>
        <X class="h-4 w-4" />{i18n.t('common.clearAllFilters')}
      </Button>
    {:else if canCreate}
      <Button variant="outline" size="sm" onclick={onCreate}>
        <Plus class="h-4 w-4" />{i18n.t('common.create')}
      </Button>
    {/if}
  {/snippet}
</DataState>
