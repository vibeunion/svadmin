<script lang="ts">
  import type { PromptSlotSchema, PromptSlotValues } from '../prompt-slots.js';
  import { cn } from '../utils.js';

  export interface PromptSlotBarProps {
    readonly slots: readonly PromptSlotSchema[];
    values?: PromptSlotValues;
    readonly disabled?: boolean;
    readonly class?: string;
    readonly onchange?: (values: PromptSlotValues) => void;
  }

  let {
    slots,
    values = $bindable({}),
    disabled = false,
    class: className = '',
    onchange,
  }: PromptSlotBarProps = $props();

  function updateSlot(key: string, nextVal: string): void {
    const next: Record<string, string> = { ...values, [key]: nextVal };
    values = next;
    onchange?.(next);
  }
</script>

{#if slots.length > 0}
  <div
    class={cn('svadmin-ai-slot-bar', className)}
    role="group"
    aria-label="Structured prompt slots"
    data-testid="prompt-slot-bar"
  >
    {#each slots as slot (slot.key)}
      {@const currentVal = values[slot.key] ?? slot.defaultValue ?? ''}
      <label class="svadmin-ai-slot-chip" data-slot-key={slot.key}>
        <span class="svadmin-ai-slot-label">{slot.label}</span>
        {#if slot.kind === 'select' && slot.options}
          <select
            class="svadmin-ai-slot-control"
            value={currentVal}
            {disabled}
            onchange={(event) => updateSlot(slot.key, (event.currentTarget as HTMLSelectElement).value)}
          >
            {#each slot.options as opt (`${slot.key}:${opt.value}`)}
              <option value={opt.value}>{opt.label}</option>
            {/each}
          </select>
        {:else if slot.kind === 'number'}
          <input
            type="number"
            class="svadmin-ai-slot-control svadmin-ai-slot-input"
            placeholder={slot.placeholder ?? ''}
            value={currentVal}
            {disabled}
            oninput={(event) => updateSlot(slot.key, (event.currentTarget as HTMLInputElement).value)}
          />
        {:else}
          <input
            type="text"
            class="svadmin-ai-slot-control svadmin-ai-slot-input"
            placeholder={slot.placeholder ?? ''}
            value={currentVal}
            {disabled}
            oninput={(event) => updateSlot(slot.key, (event.currentTarget as HTMLInputElement).value)}
          />
        {/if}
      </label>
    {/each}
  </div>
{/if}

<style>
  .svadmin-ai-slot-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 0;
  }
  .svadmin-ai-slot-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    height: 1.75rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
    line-height: 1;
  }
  .svadmin-ai-slot-chip:focus-within {
    border-color: var(--primary);
  }
  .svadmin-ai-slot-label {
    color: var(--muted-foreground);
    font-weight: 500;
    white-space: nowrap;
  }
  .svadmin-ai-slot-control {
    height: 1.375rem;
    border: 0;
    background: transparent;
    color: var(--foreground);
    font-size: 0.75rem;
    font-weight: 500;
    outline: none;
  }
  .svadmin-ai-slot-input {
    width: 6.25rem;
  }
</style>
