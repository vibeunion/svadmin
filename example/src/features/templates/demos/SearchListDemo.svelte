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
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const ti = useTemplateI18n();
  const productsQuery = useList({
    resource: demoContracts.products,
    pagination: { mode: 'off' },
  });

  let mode = $state<SearchListMode>('articles');
  let selectedTags = $state<string[]>([]);
  let filterValues = $state<Record<string, unknown>>({});

  const categoryTagMap = $derived<Record<string, string>>({
    '1': ti.text('Electronics', '电子设备'),
    '2': ti.text('Furniture', '办公家具'),
    '3': ti.text('Office', '办公耗材'),
  });

  const tagOptions = $derived([
    { value: 'Electronics', label: ti.text('Electronics', '电子设备') },
    { value: 'Furniture', label: ti.text('Furniture', '办公家具') },
    { value: 'Office', label: ti.text('Office', '办公耗材') },
    { value: 'Low stock', label: ti.text('Low stock', '库存预警') },
    { value: 'In stock', label: ti.text('In stock', '库存充足') },
  ]);

  const rawCategoryTagMap: Record<string, string> = {
    '1': 'Electronics',
    '2': 'Furniture',
    '3': 'Office',
  };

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
      const catKey = rawCategoryTagMap[String(product.categoryId)] ?? 'Office';
      const stockKey = product.stock <= product.minStock ? 'Low stock' : 'In stock';
      return {
        id: String(product.id),
        title: product.name,
        subTitle: `${product.sku} · $${product.price}`,
        description: product.description,
        extra: ti.text(`Stock: ${product.stock}`, `库存：${product.stock}`),
        tags: [catKey, stockKey],
        meta: { ...product, categoryLabel: categoryTagMap[String(product.categoryId)] ?? 'Office' },
      };
    }),
  );

  const projectItems = $derived<ProjectSummary[]>(
    filteredProducts.map((product) => {
      const catKey = rawCategoryTagMap[String(product.categoryId)] ?? 'Office';
      const stockKey = product.stock <= product.minStock ? 'Low stock' : 'In stock';
      return {
        id: `proj-${product.id}`,
        name: ti.text(`${product.name} Rollout`, `${product.name} 上线计划`),
        description: product.description,
        status: product.stock <= product.minStock ? 'on-hold' : 'active',
        members: 4 + (Number(product.id) % 5),
        tasks: product.stock,
        progress: Math.min(100, Math.max(20, product.stock * 3)),
        tags: [catKey, stockKey],
      };
    }),
  );

  const applicationItems = $derived<SearchListApplicationItem[]>(
    filteredProducts.map((product) => {
      const catKey = rawCategoryTagMap[String(product.categoryId)] ?? 'Office';
      const stockKey = product.stock <= product.minStock ? 'Low stock' : 'In stock';
      return {
        id: `app-${product.id}`,
        name: ti.text(`${product.name} Portal`, `${product.name} 门户`),
        description: product.description,
        category: categoryTagMap[String(product.categoryId)] ?? catKey,
        activeUsers: `${12 + Number(product.id) * 3}k`,
        newUsers: `+${140 + product.stock}`,
        tags: [catKey, stockKey],
      };
    }),
  );
</script>

<SearchListTemplate
  title={ti.text('Search Catalog List', '多模态搜索列表')}
  description={ti.text(
    'Multi-mode search list (Articles, Projects, Applications) with TagSelect category filtering and LightFilter criteria.',
    '支持文章、项目、应用三种视图切换，集成 TagSelect 类目过滤与 LightFilter 轻量筛选。',
  )}
  bind:mode
  showModeTabs={true}
  {tagOptions}
  bind:selectedTags
  tagLabel={ti.text('Categories', '所属类目')}
  articles={articleItems}
  projects={projectItems}
  applications={applicationItems}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-list')}>
      {ti.text('Basic list', '标准列表')}
    </Button>
    <Button size="sm" onclick={() => toast.info(ti.text(`Matched ${filteredProducts.length} catalog items`, `共匹配 ${filteredProducts.length} 条记录`))}>
      {ti.text('Export view', '导出视图')}
    </Button>
  {/snippet}

  {#snippet filters()}
    <LightFilter
      items={[
        { key: 'keyword', label: ti.text('Keyword', '关键词'), type: 'input', placeholder: ti.text('Name or SKU', '名称或 SKU') },
        { key: 'lowStock', label: ti.text('Low Stock Only', '仅看低库存'), type: 'switch' },
      ]}
      bind:values={filterValues}
    />
  {/snippet}
</SearchListTemplate>
