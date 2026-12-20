<script lang="ts">
  import LazyPage from '@svadmin/ui/components/LazyPage.svelte';

  let props: Record<string, unknown> = $props();
  const loader = () =>
    import('../features/ecosystem-showcase/index.js').then((module) =>
      module.loadEcosystemShowcasePage(),
    );
</script>

<LazyPage {loader} {props} />
