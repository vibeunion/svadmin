<script module lang="ts">
  import type { CheckableTagSize, CheckableTagTone } from './CheckableTag.svelte';

  export interface CheckTagOption {
    readonly label: string;
    readonly value: string;
    readonly count?: number | undefined;
    readonly disabled?: boolean | undefined;
    readonly tone?: CheckableTagTone | undefined;
  }

  export interface CheckTagGroupProps {
    options: readonly (CheckTagOption | string)[];
    value?: string | string[] | undefined;
    defaultValue?: string | string[] | undefined;
    multiple?: boolean | undefined;
    allowClear?: boolean | undefined;
    disabled?: boolean | undefined;
    bordered?: boolean | undefined;
    size?: CheckableTagSize | undefined;
    tone?: CheckableTagTone | undefined;
    ariaLabel?: string | undefined;
    onChange?: ((nextValue: string | string[]) => void) | undefined;
    onchange?: ((nextValue: string | string[]) => void) | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { cn } from '../utils.js';
  import CheckableTag from './CheckableTag.svelte';

  let {
    options,
    value = $bindable<string | string[] | undefined>(undefined),
    defaultValue,
    multiple = true,
    allowClear = true,
    disabled = false,
    bordered = true,
    size,
    tone = 'primary',
    ariaLabel = 'Filter tag group',
    onChange,
    onchange,
    class: className = '',
    style,
  }: CheckTagGroupProps = $props();

  let internalValue = $state<string | string[]>(
    untrack(() => defaultValue ?? (multiple ? [] : '')),
  );

  const isControlled = $derived(value !== undefined);
  const current = $derived(value !== undefined ? value : internalValue);

  const normalizedOptions = $derived<readonly CheckTagOption[]>(
    options.map((opt) =>
      typeof opt === 'string' ? { label: opt, value: opt } : opt,
    ),
  );

  const selectedSet = $derived.by(() => {
    if (Array.isArray(current)) return new Set(current);
    return current ? new Set([current]) : new Set<string>();
  });

  function handleToggle(optValue: string, nextChecked: boolean): void {
    let nextPayload: string | string[];
    if (multiple) {
      const base = Array.isArray(current) ? [...current] : current ? [current] : [];
      if (nextChecked) {
        if (!base.includes(optValue)) base.push(optValue);
        nextPayload = base;
      } else {
        if (!allowClear && base.length <= 1 && base.includes(optValue)) return;
        nextPayload = base.filter((item) => item !== optValue);
      }
    } else {
      if (nextChecked) {
        nextPayload = optValue;
      } else {
        if (!allowClear) return;
        nextPayload = '';
      }
    }

    if (!isControlled) {
      internalValue = nextPayload;
    } else {
      value = nextPayload;
    }
    onChange?.(nextPayload);
    onchange?.(nextPayload);
  }
</script>

<div
  role="group"
  aria-label={ariaLabel}
  data-svadmin-component="CheckTagGroup"
  data-slot="check-tag-group"
  data-multiple={multiple ? 'true' : 'false'}
  {style}
  class={cn('flex flex-wrap items-center gap-1.5', className)}
>
  {#each normalizedOptions as opt (opt.value)}
    <CheckableTag
      checked={selectedSet.has(opt.value)}
      disabled={disabled || Boolean(opt.disabled)}
      {bordered}
      {size}
      tone={opt.tone ?? tone}
      value={opt.value}
      onChange={(nextChecked) => handleToggle(opt.value, nextChecked)}
    >
      <span>{opt.label}</span>
      {#if opt.count !== undefined}
        <span class="rounded-[2px] bg-background/25 px-1 font-mono text-[10px] tabular-nums">
          {opt.count}
        </span>
      {/if}
    </CheckableTag>
  {/each}
</div>
