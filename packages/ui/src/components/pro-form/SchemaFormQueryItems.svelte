<script lang="ts">
  import type { Snippet } from 'svelte';
  import { isSchemaFormNodeVisible, type SchemaFormLayoutGroup, type SchemaFormSchema } from '@svadmin/core/schema-form';
  import type { RecursiveSchemaFormNode } from '../enterprise/recursive-schema-form.js';
  import { gridColStyle, type ProFormColProps } from '../auto-form-pro-utils.js';
  import type { JsonSchema } from '../json-schema-form-helpers.js';
  import { resolveBetaFieldMeta, type BetaSchemaMeta } from '../beta-schema-columns.js';
  import { findSchemaGroupMeta, resolveSchemaQueryFieldLayout } from './schema-form-runtime-helpers.js';

  type ObjectCompiledNode = Extract<RecursiveSchemaFormNode, { kind: 'object' }> | undefined;

  interface Props {
    groups: readonly SchemaFormLayoutGroup[];
    node: JsonSchema;
    compiled: ObjectCompiledNode;
    path: string[];
    schemaMeta?: BetaSchemaMeta | undefined;
    coreSchema?: SchemaFormSchema | undefined;
    currentRoot: Record<string, unknown>;
    colProps?: ProFormColProps | undefined;
    cols: number;
    renderChildField: Snippet<[JsonSchema, RecursiveSchemaFormNode | undefined, string[], string, boolean]>;
  }

  let {
    groups,
    node,
    compiled,
    path,
    schemaMeta,
    coreSchema,
    currentRoot,
    colProps,
    cols,
    renderChildField,
  }: Props = $props();
</script>

<div class="contents" data-svadmin-query-fields>
  {#each groups as group (group.key)}
    {@const groupMeta = findSchemaGroupMeta(schemaMeta, group)}
    {#each group.fields as field (field.key)}
      {@const child = node.properties?.[field.key]}
      {#if child && (!coreSchema || isSchemaFormNodeVisible(child as SchemaFormSchema, currentRoot))}
        {@const fieldMeta = resolveBetaFieldMeta(schemaMeta, [...path, field.key])}
        {@const qfLayout = resolveSchemaQueryFieldLayout({
          column: fieldMeta.column,
          fieldColProps: fieldMeta.colProps,
          groupMeta,
          formColProps: colProps,
          cols,
        })}
        <div
          class="min-w-0"
          data-svadmin-field
          data-svadmin-query-field-item={field.key}
          data-col-size={qfLayout.colSize !== undefined ? String(qfLayout.colSize) : undefined}
          data-group-key={groupMeta?.key}
          data-col-props={qfLayout.colProps ? JSON.stringify(qfLayout.colProps) : undefined}
          style={qfLayout.colProps && qfLayout.colSize === undefined ? gridColStyle(qfLayout.colProps) : undefined}
        >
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
  {/each}
</div>
