<script lang="ts">
  import { useCan, useNavigation, type ResourceDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ArrowRight, Plus } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import DataState from './content/DataState.svelte';

  let { resource }: { resource: ResourceDefinition } = $props();
  const i18n = useTranslation();
  const navigation = useNavigation();
  const read = useCan(() => ({ resource: resource.name, action: 'list' }));
  const create = useCan(() => ({ resource: resource.name, action: 'create' }));
</script>

<section class="svadmin-resource-overview-card grid min-w-0 content-start gap-4 rounded-[4px] border border-border bg-card p-4 text-card-foreground shadow-none" aria-label={resource.label}>
  <h2 class="m-0 text-base font-semibold [overflow-wrap:anywhere]">{resource.label}</h2>
  {#if read.isLoading}
    <DataState state="loading" />
  {:else if !read.allowed}
    <DataState state="forbidden" />
  {:else}
    <div class="svadmin-resource-overview-actions flex flex-wrap gap-2">
      <Button variant="outline" onclick={() => navigation.list(resource.name)}>
        {i18n.t('profileSections.viewAll')}<ArrowRight aria-hidden="true" />
      </Button>
      {#if resource.canCreate !== false && !create.isLoading && create.allowed}
        <Button onclick={() => navigation.create(resource.name)}>
          <Plus aria-hidden="true" />{i18n.t('common.create')}
        </Button>
      {/if}
    </div>
  {/if}
</section>
