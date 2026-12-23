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
    class={cn('svadmin-ai-slot-bar flex flex-wrap items-center gap-1.5 py-1.5', className)}
    role="group"
    aria-label="Structured prompt slots"
    data-testid="prompt-slot-bar"
  >
    {#each slots as slot (slot.key)}
      {@const currentVal = values[slot.key] ?? slot.defaultValue ?? ''}
      <label
        class="svadmin-ai-slot-chip inline-flex h-7 items-center gap-1.5 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-xs leading-none text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] focus-within:border-[var(--ring)] focus-within:bg-card"
        data-slot-key={slot.key}
      >
        <span class="svadmin-ai-slot-label whitespace-nowrap font-medium text-muted-foreground">
          {slot.label}
        </span>
        {#if slot.kind === 'select' && slot.options}
          <select
            class="svadmin-ai-slot-control h-5.5 border-0 bg-transparent text-xs font-medium text-foreground outline-none disabled:cursor-not-allowed disabled:opacity-50"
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
            class="svadmin-ai-slot-control svadmin-ai-slot-input h-5.5 w-25 border-0 bg-transparent text-xs font-medium tabular-nums text-foreground outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed disabled:opacity-50"
            placeholder={slot.placeholder ?? ''}
            value={currentVal}
            {disabled}
            oninput={(event) => updateSlot(slot.key, (event.currentTarget as HTMLInputElement).value)}
          />
        {:else}
          <input
            type="text"
            class="svadmin-ai-slot-control svadmin-ai-slot-input h-5.5 w-25 border-0 bg-transparent text-xs font-medium text-foreground outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed disabled:opacity-50"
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
