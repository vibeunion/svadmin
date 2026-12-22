<script lang="ts">
  import type { FieldDefinition } from '@svadmin/core';
  import FieldRenderer from './FieldRenderer.svelte';

  interface Props {
    fields?: unknown;
    schema?: unknown;
    values: Record<string, unknown>;
    onchange: (key: string, value: unknown) => void;
    disabled?: boolean | undefined;
  }

  let { fields, schema, values, onchange, disabled = false }: Props = $props();

  function normalizeList(input: unknown): FieldDefinition[] {
    if (!Array.isArray(input)) return [];
    const result: FieldDefinition[] = [];
    for (const entry of input) {
      if (typeof entry !== 'object' || entry === null) continue;
      const record = entry as Record<string, unknown>;
      if (typeof record['key'] !== 'string' || !record['key']) continue;
      const key = record['key'];
      result.push({
        ...(record as unknown as FieldDefinition),
        key,
        label: typeof record['label'] === 'string' ? record['label'] : key,
        type: (typeof record['type'] === 'string' ? record['type'] : 'text') as FieldDefinition['type'],
      });
    }
    return result;
  }

  const list = $derived(normalizeList(Array.isArray(fields) ? fields : schema));
</script>

{#if list.length > 0}
  <div class="space-y-4" data-svadmin-quick-fields>
    {#each list as field (field.key)}
      <FieldRenderer
        {field}
        value={values[field.key]}
        onchange={(next) => onchange(field.key, next)}
        disabled={disabled}
      />
    {/each}
  </div>
{/if}
