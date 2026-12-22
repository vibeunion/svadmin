<script lang="ts">
  import AutoTableDefaultEmpty from './AutoTableDefaultEmpty.svelte';

  interface Props {
    hasCriteria: boolean;
    canCreate: boolean;
    onClearFilters: () => void;
    onCreate: () => void;
  }

  let { hasCriteria, canCreate, onClearFilters, onCreate }: Props = $props();
</script>

<AutoTableDefaultEmpty {hasCriteria} {canCreate} {onClearFilters} {onCreate} />
