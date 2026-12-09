<script lang="ts">
  import PageContainer from './PageContainer.svelte';

  const props: {
    route?: string;
    params?: Record<string, string | undefined>;
  } = $props();
  void props;
</script>

<PageContainer stickyHeader={true} affixProps={{ offsetTop: 48 }}>
  <div>Page body</div>
</PageContainer>
