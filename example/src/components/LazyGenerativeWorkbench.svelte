<script lang="ts">
  import LazyPage from '@svadmin/ui/components/LazyPage.svelte';

  let props: Record<string, unknown> = $props();
  const loader = () =>
    import('../features/generative-workbench/index.js').then((module) =>
      module.loadGenerativeWorkbenchPage(),
    );
</script>

<LazyPage {loader} {props} />
