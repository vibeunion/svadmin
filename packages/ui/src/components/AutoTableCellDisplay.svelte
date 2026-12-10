<script lang="ts">
  import { untrack } from 'svelte';
  import { resolveValueEnumEntry, useDict, valueEnumToOptions, type FieldDefinition } from '@svadmin/core';
  import FieldDisplay from './FieldDisplay.svelte';
  import CopyButton from './CopyButton.svelte';
  import { cn } from '../utils.js';

  interface Props {
    field: FieldDefinition & { emptyText?: string | false | undefined };
    value: unknown;
    columnEmptyText?: string | false | undefined;
  }

  let { field, value, columnEmptyText }: Props = $props();
  const dictHandle = untrack(() => field.dict) ? useDict(untrack(() => field.dict as string)) : undefined;
  const effectiveValueEnum = $derived(field.valueEnum ?? dictHandle?.valueEnum);
  const textValue = $derived(value === null || value === undefined ? '' : String(value));
  const valueEnumEntry = $derived(resolveValueEnumEntry(effectiveValueEnum, value));
  const isEmptyCell = $derived(value === null || value === undefined || value === '');
  const resolvedEmptyText = $derived.by(() => {
    const explicit = field.emptyText !== undefined ? field.emptyText : columnEmptyText;
    return explicit === false || explicit === undefined ? undefined : explicit;
  });
  const resolvedOptions = $derived(
    field.options ?? (effectiveValueEnum ? valueEnumToOptions(effectiveValueEnum) : undefined),
  );

  function statusDotClass(status: string): string {
    switch (status) {
      case 'success':
        return 'bg-success';
      case 'processing':
        return 'bg-primary animate-pulse';
      case 'warning':
        return 'bg-warning';
      case 'error':
        return 'bg-destructive';
      default:
        return 'bg-muted-foreground';
    }
  }
</script>

<span
  class={cn(
    'inline-flex max-w-full min-w-0 items-center gap-1',
    field.align === 'center' && 'w-full justify-center text-center',
    field.align === 'right' && 'w-full justify-end text-right',
  )}
  data-cell-align={field.align}
  data-cell-ellipsis={field.ellipsis ? 'true' : undefined}
  title={field.ellipsis && (valueEnumEntry?.text ?? textValue) ? (valueEnumEntry?.text ?? textValue) : undefined}
>
  <span class={field.ellipsis ? 'max-w-[16rem] min-w-0 truncate' : 'min-w-0'}>
    {#if valueEnumEntry}
      <span class="inline-flex items-center gap-1.5 text-xs" data-svadmin-value-enum={valueEnumEntry.status}>
        <span
          class={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', !valueEnumEntry.color && statusDotClass(valueEnumEntry.status))}
          style={valueEnumEntry.color ? `background-color: ${valueEnumEntry.color};` : undefined}
          aria-hidden="true"
        ></span>
        <span>{valueEnumEntry.text}</span>
      </span>
    {:else if isEmptyCell && resolvedEmptyText !== undefined}
      <span class="text-muted-foreground" data-svadmin-cell-empty>{resolvedEmptyText}</span>
    {:else}
      <FieldDisplay type={field.type} {value} options={resolvedOptions} resourceName={field.resource} />
    {/if}
  </span>
  {#if field.copyable && textValue !== ''}
    <span class="inline-flex shrink-0" data-cell-copy={field.key}>
      <CopyButton value={textValue} description={field.label} class="h-6 w-6" />
    </span>
  {/if}
</span>
