<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { SchemaFormLayoutGroup } from '@svadmin/core/schema-form';
  import type { RecursiveSchemaFormNode } from '../enterprise/recursive-schema-form.js';
  import { gridColStyle, gridRowStyle, type ProFormColProps, type ProFormRowProps } from '../auto-form-pro-utils.js';
  import type { JsonSchema } from '../json-schema-form-helpers.js';
  import {
    resolveBetaFieldMeta,
    schemaColumnsClass as columnsClass,
    schemaSpanClass as spanClass,
    type BetaSchemaMeta,
  } from '../beta-schema-columns.js';
  import { findSchemaGroupMeta } from './schema-form-runtime-helpers.js';

  type ObjectCompiledNode = Extract<RecursiveSchemaFormNode, { kind: 'object' }> | undefined;

  interface Props {
    groups: readonly SchemaFormLayoutGroup[];
    node: JsonSchema;
    compiled: ObjectCompiledNode;
    path: string[];
    schemaMeta?: BetaSchemaMeta | undefined;
    grid: boolean;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    isStepsRoot: boolean;
    activeStepIndex: number;
    renderChildField: Snippet<[JsonSchema, RecursiveSchemaFormNode | undefined, string[], string, boolean]>;
  }

  let {
    groups,
    node,
    compiled,
    path,
    schemaMeta,
    grid,
    rowProps,
    colProps,
    isStepsRoot,
    activeStepIndex,
    renderChildField,
  }: Props = $props();

  const visibleGroups = $derived(isStepsRoot ? groups.slice(activeStepIndex, activeStepIndex + 1) : groups);
</script>

{#each visibleGroups as group (group.key)}
  {@const groupMeta = findSchemaGroupMeta(schemaMeta, group)}
  {@const stepMeta = isStepsRoot ? schemaMeta?.steps[activeStepIndex] : undefined}
  {@const groupDesc = group.description ?? stepMeta?.description ?? stepMeta?.subTitle}
  {@const listMeta = path.length >= 2 ? schemaMeta?.formListMetas[path.slice(0, -1).join('.')] : undefined}
  {@const useGrid24 = Boolean(grid || groupMeta?.grid || group.fields.some((f) => schemaMeta?.colPropsMap[f.key] || listMeta?.colPropsMap[f.key]))}
  <div class="space-y-2">
    {#if group.title}
      <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h3>
      {#if groupDesc}<p class="text-[11px] text-muted-foreground">{groupDesc}</p>{/if}
    {/if}
    <div
      class={useGrid24 ? 'grid grid-cols-24 gap-3.5' : columnsClass(group.columns)}
      style={useGrid24 ? gridRowStyle(groupMeta?.rowProps ?? rowProps) : undefined}
      data-svadmin-form-group={group.key}
    >
      {#each group.fields as field (field.key)}
        {@const child = node.properties?.[field.key]}
        {@const fieldCol = resolveBetaFieldMeta(schemaMeta, [...path, field.key]).colProps ?? groupMeta?.colProps ?? colProps}
        {#if child}
          <div class={useGrid24 ? undefined : spanClass(field.span)} style={useGrid24 ? (gridColStyle(fieldCol) ?? 'grid-column: span 24 / span 24;') : undefined}>
            {@render renderChildField(
              child,
              compiled?.kind === 'object' ? compiled.properties[field.key] : undefined,
              [...path, field.key],
              child.title ?? field.key,
              node.required?.includes(field.key) ?? false,
            )}
          </div>
        {/if}
      {/each}
    </div>
  </div>
{/each}
