<script lang="ts">
  import PageContainer from './PageContainer.svelte';

  const {
    route = '',
    params = {},
  }: {
    route?: string;
    params?: Record<string, string | undefined>;
  } = $props();
  const routeSummary = $derived(`${route}:${Object.keys(params).length}`);
</script>

<PageContainer stickyHeader={true} affixProps={{ offsetTop: 48 }}>
  <div data-route-summary={routeSummary}>Page body</div>
</PageContainer>
