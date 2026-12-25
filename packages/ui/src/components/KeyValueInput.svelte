<script module lang="ts">
  export interface KeyValueEntry {
    readonly key: string;
    readonly value: string;
  }

  export interface KeyValueInputProps {
    entries?: readonly KeyValueEntry[] | undefined;
    keyPlaceholder?: string | undefined;
    valuePlaceholder?: string | undefined;
    addLabel?: string | undefined;
    maxItems?: number | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    allowDuplicateKeys?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((entries: KeyValueEntry[], record: Record<string, string>) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Plus, Trash2 } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    entries = $bindable<readonly KeyValueEntry[]>([]),
    keyPlaceholder = 'Header / Label key',
    valuePlaceholder = 'Value',
    addLabel = 'Add Pair',
    maxItems = 50,
    disabled = false,
    readonly = false,
    allowDuplicateKeys = false,
    ariaLabel = 'Key-value pairs',
    class: className = '',
    onchange,
  }: KeyValueInputProps = $props();

  const duplicateKeys = $derived.by(() => {
    if (allowDuplicateKeys) return new Set<string>();
    const counts = new Map<string, number>();
    for (const row of entries) {
      const k = row.key.trim();
      if (!k) continue;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return new Set([...counts.entries()].filter(([, c]) => c > 1).map(([k]) => k));
  });

  function emit(next: KeyValueEntry[]): void {
    entries = next;
    const rec: Record<string, string> = {};
    for (const item of next) {
      const cleanKey = item.key.trim();
      if (cleanKey && cleanKey !== '__proto__' && cleanKey !== 'constructor' && cleanKey !== 'prototype') {
        rec[cleanKey] = item.value;
      }
    }
    onchange?.(next, rec);
  }

  function updateRow(idx: number, patch: Partial<KeyValueEntry>): void {
    if (disabled || readonly) return;
    const next = entries.map((item, i) => (i === idx ? { ...item, ...patch } : { ...item }));
    emit(next);
  }

  function addRow(): void {
    if (disabled || readonly || entries.length >= maxItems) return;
    emit([...entries, { key: '', value: '' }]);
  }

  function removeRow(idx: number): void {
    if (disabled || readonly) return;
    emit(entries.filter((_, i) => i !== idx));
  }
</script>

<div
  role="group"
  aria-label={ariaLabel}
  data-svadmin-component="KeyValueInput"
  data-slot="key-value-input"
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
>
  {#each entries as row, idx (idx)}
    {@const isDup = row.key.trim().length > 0 && duplicateKeys.has(row.key.trim())}
    <div class="flex flex-wrap items-center gap-2 sm:flex-nowrap" data-testid="svadmin-kv-row-{idx}">
      <input
        type="text"
        value={row.key}
        placeholder={keyPlaceholder}
        {disabled}
        {readonly}
        aria-label="{keyPlaceholder} {idx + 1}"
        aria-invalid={isDup ? 'true' : undefined}
        data-testid="svadmin-kv-key-{idx}"
        class={cn(
          'svadmin-input h-8 min-w-0 flex-1 rounded-sm px-2.5 font-mono text-xs',
          isDup && 'border-destructive bg-[var(--danger-light-1)]',
        )}
        oninput={(e) => updateRow(idx, { key: e.currentTarget.value })}
      />
      <span class="font-mono text-xs text-muted-foreground" aria-hidden="true">=</span>
      <input
        type="text"
        value={row.value}
        placeholder={valuePlaceholder}
        {disabled}
        {readonly}
        aria-label="{valuePlaceholder} {idx + 1}"
        data-testid="svadmin-kv-value-{idx}"
        class="svadmin-input h-8 min-w-0 flex-1 rounded-sm px-2.5 font-mono text-xs"
        oninput={(e) => updateRow(idx, { value: e.currentTarget.value })}
      />
      {#if !readonly}
        <button
          type="button"
          {disabled}
          aria-label="Remove pair {idx + 1}"
          data-testid="svadmin-kv-remove-{idx}"
          class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:cursor-not-allowed"
          onclick={() => removeRow(idx)}
        >
          <Trash2 class="size-3.5" aria-hidden="true" />
        </button>
      {/if}
    </div>
  {/each}

  {#if duplicateKeys.size > 0}
    <p class="m-0 text-xs text-destructive" data-testid="svadmin-kv-duplicate-alert">
      Duplicate key detected: {[...duplicateKeys].join(', ')}
    </p>
  {/if}

  {#if !readonly && entries.length < maxItems}
    <div>
      <button
        type="button"
        {disabled}
        data-testid="svadmin-kv-add-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-sm border border-dashed border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
        onclick={addRow}
      >
        <Plus class="size-3.5" aria-hidden="true" />
        <span>{addLabel}</span>
      </button>
    </div>
  {/if}
</div>
