<script lang="ts">
  import { untrack } from 'svelte';
  import { useList } from '@svadmin/core';
  import {
    Button,
    LightFilter,
    SearchListTemplate,
    toast,
  } from '@svadmin/ui';
  import type { ListItem } from '@svadmin/ui/components/ItemList.svelte';
  import type { ProjectSummary } from '@svadmin/ui/components/content/ProjectCard.svelte';
  import type { SearchListApplicationItem, SearchListMode } from '@svadmin/ui/components/templates/SearchListTemplate.svelte';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const productsQuery = useList({
    resource: demoContracts.products,
    pagination: { mode: 'off' },
  });

  let mode = $state<SearchListMode>('articles');
  let selectedTags = $state<string[]>([]);
  let filterValues = $state<Record<string, unknown>>({});

  const categoryTagMap: Record<string, string> = {
    '1': 'Electronics',
    '2': 'Furniture',
    '3': 'Office',
  };

  const tagOptions = [
    { value: 'Electronics', label: 'Electronics' },
    { value: 'Furniture', label: 'Furniture' },
    { value: 'Office', label: 'Office' },
    { value: 'Low stock', label: 'Low stock' },
    { value: 'In stock', label: 'In stock' },
  ];

  const allProducts = $derived(demoRenderers.products.records(productsQuery.data?.data ?? []));
  const filteredProducts = $derived.by(() => {
    const keyword = String(filterValues['keyword'] ?? '').trim().toLowerCase();
    const lowStockOnly = Boolean(filterValues['lowStock']);
    return allProducts.filter((product) => {
      if (lowStockOnly && product.stock > product.minStock) return false;
      if (keyword) {
        const hay = `${product.name} ${product.sku} ${product.description}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    });
  });

  const articleItems = $derived<ListItem[]>(
    filteredProducts.map((product) => {
      const catLabel = categoryTagMap[String(product.categoryId)] ?? 'Office';
      const stockTag = product.stock <= product.minStock ? 'Low stock' : 'In stock';
      return {
        id: String(product.id),
        title: product.name,
        subTitle: `${product.sku} · $${product.price}`,
        description: product.description,
        extra: `Stock: ${product.stock}`,
        tags: [catLabel, stockTag],
        meta: { ...product },
      };
    }),
  );

  const projectItems = $derived<ProjectSummary[]>(
    filteredProducts.map((product) => {
      const catLabel = categoryTagMap[String(product.categoryId)] ?? 'Office';
      const stockTag = product.stock <= product.minStock ? 'Low stock' : 'In stock';
      return {
        id: `proj-${product.id}`,
        name: `${product.name} Rollout`,
        description: product.description,
        status: product.stock <= product.minStock ? 'on-hold' : 'active',
        members: 4 + (Number(product.id) % 5),
        tasks: product.stock,
        progress: Math.min(100, Math.max(20, product.stock * 3)),
        tags: [catLabel, stockTag],
      };
    }),
  );

  const applicationItems = $derived<SearchListApplicationItem[]>(
    filteredProducts.map((product) => {
      const catLabel = categoryTagMap[String(product.categoryId)] ?? 'Office';
      const stockTag = product.stock <= product.minStock ? 'Low stock' : 'In stock';
      return {
        id: `app-${product.id}`,
        name: `${product.name} Portal`,
        description: product.description,
        category: catLabel,
        activeUsers: `${12 + Number(product.id) * 3}k`,
        newUsers: `+${140 + product.stock}`,
        tags: [catLabel, stockTag],
      };
    }),
  );
</script>

<SearchListTemplate
  title="Search Catalog List"
  description="Multi-mode search list (Articles, Projects, Applications) with TagSelect category filtering and LightFilter criteria."
  bind:mode
  showModeTabs={true}
  {tagOptions}
  bind:selectedTags
  tagLabel="Categories"
  articles={articleItems}
  projects={projectItems}
  applications={applicationItems}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-list')}>Basic list</Button>
    <Button size="sm" onclick={() => toast.info(`Matched ${filteredProducts.length} catalog items`)}>Export view</Button>
  {/snippet}

  {#snippet filters()}
    <LightFilter
      items={[
        { key: 'keyword', label: 'Keyword', type: 'input', placeholder: 'Name or SKU' },
        { key: 'lowStock', label: 'Low Stock Only', type: 'switch' },
      ]}
      bind:values={filterValues}
    />
  {/snippet}
</SearchListTemplate>
