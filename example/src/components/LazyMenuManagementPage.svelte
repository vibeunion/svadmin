<script lang="ts">
  import LazyPage from '@svadmin/ui/components/LazyPage.svelte';

  let props: Record<string, unknown> = $props();
  const loader = () => import('../features/people/index.js').then((module) => module.loadMenuManagementPage());
</script>

<LazyPage {loader} {props} />
