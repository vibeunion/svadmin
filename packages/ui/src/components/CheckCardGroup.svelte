<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideCheckCardGroup } from './check-card-context.js';
  import CheckCard from './CheckCard.svelte';
  import { cn } from '../utils.js';

  export interface CheckCardOption {
    value: string | number;
    title?: string;
    description?: string;
    disabled?: boolean;
    loading?: boolean;
  }

  export interface CheckCardGroupProps {
    value?: unknown;
    defaultValue?: unknown;
    multiple?: boolean;
    options?: readonly CheckCardOption[];
    columns?: 1 | 2 | 3 | 4;
    disabled?: boolean;
    loading?: boolean;
    size?: 'default' | 'small';
    onchange?: ((value: unknown) => void) | undefined;
    children?: Snippet;
    class?: string;
  }

  let {
    value = $bindable<unknown>(undefined),
    defaultValue,
    multiple = false,
    options,
    columns = 2,
    disabled = false,
    loading = false,
    size = 'default',
    onchange,
    children,
    class: className = '',
  }: CheckCardGroupProps = $props();

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === undefined) {
        value = defaultValue !== undefined ? defaultValue : (multiple ? [] : null);
      }
    }
  });

  function isChecked(candidate: unknown): boolean {
    if (multiple) {
      return Array.isArray(value) && value.includes(candidate);
    }
    return value === candidate;
  }

  function toggle(candidate: unknown): void {
    if (disabled || loading) return;
    if (multiple) {
      const current = Array.isArray(value) ? [...value] : [];
      const exists = current.includes(candidate);
      const next = exists ? current.filter((v) => v !== candidate) : [...current, candidate];
      value = next;
      onchange?.(next);
      return;
    }
    const next = value === candidate ? null : candidate;
    value = next;
    onchange?.(next);
  }

  provideCheckCardGroup({
    get multiple() { return multiple; },
    get disabled() { return disabled; },
    get loading() { return loading; },
    get size() { return size; },
    isChecked,
    toggle,
  });

  const gridClass = $derived(
    columns === 1
      ? 'grid-cols-1'
      : columns === 3
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : columns === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2',
  );
</script>

<div
  class={cn('svadmin-check-card-group grid gap-3', gridClass, className)}
  role={multiple ? 'group' : 'radiogroup'}
  data-svadmin-component="CheckCardGroup"
  data-multiple={multiple ? 'true' : undefined}
>
  {#if options && options.length > 0}
    {#each options as opt (opt.value)}
      <CheckCard
        value={opt.value}
        {...(opt.title !== undefined ? { title: opt.title } : {})}
        {...(opt.description !== undefined ? { description: opt.description } : {})}
        {...(opt.disabled !== undefined ? { disabled: opt.disabled } : {})}
        {...(opt.loading !== undefined ? { loading: opt.loading } : {})}
      />
    {/each}
  {:else if children}
    {@render children()}
  {/if}
</div>
