<script lang="ts">
  import type { FieldDefinition } from '@svadmin/core';
  import * as Card from './ui/card/index.js';
  import FieldDisplay from './FieldDisplay.svelte';
  import { cn } from '../utils.js';

  interface FormGroupView {
    name?: string | undefined;
    description?: string | undefined;
    columns: number;
    fields: FieldDefinition[];
  }

  interface Props {
    fields: FieldDefinition[];
    groups?: FormGroupView[] | undefined;
    hasGroups?: boolean | undefined;
    values: Record<string, unknown>;
    columns?: number | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
  }

  let {
    fields,
    groups = [],
    hasGroups = false,
    values,
    columns = 1,
    layout = 'vertical',
  }: Props = $props();

  function gridColumnsClass(cols: number): string {
    if (cols === 4) return 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4';
    if (cols === 3) return 'grid gap-4 md:grid-cols-3';
    if (cols === 2) return 'grid gap-4 md:grid-cols-2';
    return 'grid gap-4 grid-cols-1';
  }
</script>

{#snippet fieldDescription(field: FieldDefinition, cols: number)}
  <div
    data-svadmin-form-field
    data-svadmin-field-key={field.key}
    data-svadmin-field={field.key}
    data-svadmin-field-type={field.type}
    class={cn(
      'rounded-md border border-border/50 bg-muted/20 px-3 py-2',
      layout === 'horizontal' ? 'sm:flex sm:items-baseline sm:gap-3' : 'space-y-1',
      cols > 1 && ['richtext', 'markdown', 'json', 'array', 'textarea', 'transfer'].includes(field.type) ? 'col-span-full' : '',
    )}
  >
    <dt class="text-xs font-medium text-muted-foreground shrink-0">{field.label}</dt>
    <dd class="text-sm text-foreground min-w-0 break-words">
      <FieldDisplay type={field.type} value={values[field.key]} options={field.options} resourceName={field.resource} />
    </dd>
  </div>
{/snippet}

<div data-svadmin-readonly-mode="descriptions" class="space-y-6">
  {#if hasGroups}
    {#each groups as group, idx (idx)}
      <Card.Root class="border-border/40 shadow-sm">
        {#if group.name}
          <Card.Header>
            <Card.Title class="text-lg">{group.name}</Card.Title>
            {#if group.description}<p class="text-[11px] text-muted-foreground">{group.description}</p>{/if}
          </Card.Header>
        {/if}
        <Card.Content class="px-4 sm:px-6 pb-4 sm:pb-6 pt-0">
          <dl class={gridColumnsClass(group.columns)}>
            {#each group.fields as field (field.key)}
              {@render fieldDescription(field, group.columns)}
            {/each}
          </dl>
        </Card.Content>
      </Card.Root>
    {/each}
  {:else}
    <Card.Root class="border-border/40 shadow-sm">
      <Card.Content class="px-4 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-6">
        <dl class={gridColumnsClass(columns)}>
          {#each fields as field (field.key)}
            {@render fieldDescription(field, columns)}
          {/each}
        </dl>
      </Card.Content>
    </Card.Root>
  {/if}
</div>
