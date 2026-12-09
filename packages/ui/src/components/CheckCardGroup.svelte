<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideCheckCardGroup } from './check-card-context.js';
  import CheckCard from './CheckCard.svelte';
  import { cn } from '../utils.js';

  export interface CheckCardOption {
    value: string | number;
    title?: string;
    description?: string;
    avatar?: string | Snippet;
    cover?: string | Snippet;
    extra?: Snippet;
    disabled?: boolean;
    loading?: boolean;
  }

  export interface CheckCardGroupBreakpoints {
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  }

  export interface CheckCardGroupProps {
    value?: unknown;
    defaultValue?: unknown;
    multiple?: boolean;
    options?: readonly CheckCardOption[];
    columns?: number | CheckCardGroupBreakpoints;
    gutter?: number | [number, number];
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
    gutter,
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

  const isResponsiveCols = $derived(typeof columns === 'object' && columns !== null);
  const gridClass = $derived.by(() => {
    if (isResponsiveCols) return 'svadmin-check-card-group-responsive';
    const count = typeof columns === 'number' && Number.isFinite(columns) ? Math.max(1, Math.round(columns)) : 2;
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-1 sm:grid-cols-2';
    if (count === 3) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    if (count === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    return 'svadmin-check-card-group-custom';
  });

  const groupStyle = $derived.by(() => {
    const parts: string[] = [];
    if (isResponsiveCols) {
      const bp = columns as CheckCardGroupBreakpoints;
      const xs = Math.max(1, Math.round(bp.xs ?? 1));
      const sm = Math.max(1, Math.round(bp.sm ?? xs));
      const md = Math.max(1, Math.round(bp.md ?? sm));
      const lg = Math.max(1, Math.round(bp.lg ?? md));
      const xl = Math.max(1, Math.round(bp.xl ?? lg));
      parts.push(
        `--ccg-cols-xs:${xs}`,
        `--ccg-cols-sm:${sm}`,
        `--ccg-cols-md:${md}`,
        `--ccg-cols-lg:${lg}`,
        `--ccg-cols-xl:${xl}`,
      );
    } else if (typeof columns === 'number' && columns > 4) {
      parts.push(`--ccg-cols:${Math.max(1, Math.round(columns))}`);
    }
    if (gutter !== undefined) {
      const [gx, gy] = Array.isArray(gutter) ? gutter : [gutter, gutter];
      parts.push(`column-gap:${gx}px`, `row-gap:${gy}px`);
    }
    return parts.join(';') || undefined;
  });
</script>

<div
  class={cn('svadmin-check-card-group grid', gutter === undefined && 'gap-3', gridClass, className)}
  style={groupStyle}
  role={multiple ? 'group' : 'radiogroup'}
  data-svadmin-component="CheckCardGroup"
  data-multiple={multiple ? 'true' : undefined}
  data-responsive-columns={isResponsiveCols ? 'true' : undefined}
>
  {#if options && options.length > 0}
    {#each options as opt (opt.value)}
      <CheckCard
        value={opt.value}
        {...(opt.title !== undefined ? { title: opt.title } : {})}
        {...(opt.description !== undefined ? { description: opt.description } : {})}
        {...(opt.avatar !== undefined ? { avatar: opt.avatar } : {})}
        {...(opt.cover !== undefined ? { cover: opt.cover } : {})}
        {...(opt.extra !== undefined ? { extra: opt.extra } : {})}
        {...(opt.disabled !== undefined ? { disabled: opt.disabled } : {})}
        {...(opt.loading !== undefined ? { loading: opt.loading } : {})}
      />
    {/each}
  {:else if children}
    {@render children()}
  {/if}
</div>

<style>
  .svadmin-check-card-group-custom {
    grid-template-columns: repeat(var(--ccg-cols, 2), minmax(0, 1fr));
  }
  .svadmin-check-card-group-responsive {
    grid-template-columns: repeat(var(--ccg-cols-xs, 1), minmax(0, 1fr));
  }
  @media (min-width: 640px) {
    .svadmin-check-card-group-responsive {
      grid-template-columns: repeat(var(--ccg-cols-sm, var(--ccg-cols-xs, 1)), minmax(0, 1fr));
    }
  }
  @media (min-width: 768px) {
    .svadmin-check-card-group-responsive {
      grid-template-columns: repeat(var(--ccg-cols-md, var(--ccg-cols-sm, 2)), minmax(0, 1fr));
    }
  }
  @media (min-width: 1024px) {
    .svadmin-check-card-group-responsive {
      grid-template-columns: repeat(var(--ccg-cols-lg, var(--ccg-cols-md, 3)), minmax(0, 1fr));
    }
  }
  @media (min-width: 1280px) {
    .svadmin-check-card-group-responsive {
      grid-template-columns: repeat(var(--ccg-cols-xl, var(--ccg-cols-lg, 4)), minmax(0, 1fr));
    }
  }
</style>
