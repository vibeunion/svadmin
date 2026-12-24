<script lang="ts">
  import ImageField from './ImageField.svelte';

  let { value }: { value: string[] | null | undefined } = $props();
</script>

{#if value?.length}
  <div class="field-images flex flex-wrap gap-2">
    {#each value as image, index (index)}
      <ImageField value={image} />
    {/each}
  </div>
{:else}
  <ImageField value={null} />
{/if}
