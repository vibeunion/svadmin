<script lang="ts">
  import { valueEnumToOptions, type FieldDefinition } from '@svadmin/core';

  interface Props {
    field: FieldDefinition;
    value: unknown;
    onchange: (next: unknown) => void;
  }

  let { field, value, onchange }: Props = $props();

  const selectOptions = $derived(
    field.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined),
  );
</script>

{#if (field.type === 'select' || field.valueEnum) && selectOptions && selectOptions.length > 0}
  <select
    data-size="compact"
    aria-label={field.label}
    class="svadmin-select h-7 w-full text-xs"
    value={value === undefined || value === null ? '' : String(value)}
    onchange={(e) => onchange((e.currentTarget as HTMLSelectElement).value)}
  >
    {#each selectOptions as opt (opt.value)}
      <option value={String(opt.value)} disabled={opt.disabled}>{opt.label}</option>
    {/each}
  </select>
{:else if field.type === 'boolean'}
  <input
    type="checkbox"
    aria-label={field.label}
    checked={Boolean(value)}
    onchange={(e) => onchange((e.currentTarget as HTMLInputElement).checked)}
  />
{:else if field.type === 'number' || field.type === 'currency' || field.type === 'percent'}
  <input
    type="number"
    aria-label={field.label}
    class="svadmin-input h-7 w-full px-2 text-xs"
    value={typeof value === 'number' || typeof value === 'string' ? value : ''}
    oninput={(e) => {
      const raw = (e.currentTarget as HTMLInputElement).value;
      onchange(raw === '' ? '' : Number(raw));
    }}
  />
{:else}
  <input
    type="text"
    aria-label={field.label}
    class="svadmin-input h-7 w-full px-2 text-xs"
    value={value === undefined || value === null ? '' : String(value)}
    oninput={(e) => onchange((e.currentTarget as HTMLInputElement).value)}
  />
{/if}
