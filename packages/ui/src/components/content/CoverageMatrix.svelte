<script lang="ts">
  import { cn } from '../../utils.js';
  import type { AuditAccent } from './AuditSection.svelte';
  import AuditContent from './AuditContent.svelte';
  import type { AuditDataState } from './audit-state.js';

  export interface CoverageMatrixColumn {
    key: string;
    label: string;
  }

  export interface CoverageMatrixRow {
    id: string;
    title: string;
    cells: Readonly<Record<string, string | undefined>>;
    accent?: AuditAccent;
  }

  interface Props {
    columns: readonly CoverageMatrixColumn[];
    rows: readonly CoverageMatrixRow[];
    class?: string;
    caption: string;
    rowLabel?: string;
    state?: AuditDataState;
    message?: string | undefined;
    retry?: (() => void) | undefined;
  }

  let { columns, rows, caption, rowLabel = '', state = 'ready', message, retry, class: className = '' }: Props = $props();
</script>

<AuditContent state={state === 'ready' && rows.length === 0 ? 'empty' : state} {message} {retry}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (命名滚动区域需要键盘访问。) -->
  <div class={cn('svadmin-coverage-matrix min-w-0 [.layout-clean-flat_&]:overflow-x-auto [.layout-clean-flat_&]:border [.layout-clean-flat_&]:border-[var(--svadmin-border,var(--border))] [.layout-clean-flat_&]:bg-[var(--svadmin-surface,var(--card))] [.layout-clean-flat_&]:focus-visible:outline-[length:var(--svadmin-focus-width)] [.layout-clean-flat_&]:focus-visible:outline-ring [.layout-clean-flat_&]:focus-visible:outline-offset-[var(--svadmin-focus-offset)]', className)} data-svadmin-coverage-matrix role="region" aria-label={caption} tabindex="0">
    <table class="[.layout-clean-flat_&]:w-full [.layout-clean-flat_&]:border-collapse [.layout-clean-flat_&]:text-sv-body">
      <caption class="[.layout-clean-flat_&]:p-3 [.layout-clean-flat_&]:text-start [.layout-clean-flat_&]:font-semibold">{caption}</caption>
      <thead class="[.layout-clean-flat_&]:bg-muted [.layout-clean-flat_&]:text-muted-foreground"><tr><th scope="col" class="[.layout-clean-flat_&]:min-w-36 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:p-3 [.layout-clean-flat_&]:text-start [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{rowLabel}</th>{#each columns as column (column.key)}<th scope="col" class="[.layout-clean-flat_&]:min-w-36 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:p-3 [.layout-clean-flat_&]:text-start [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{column.label}</th>{/each}</tr></thead>
      <tbody>
        {#each rows as row (row.id)}
          <tr data-accent={row.accent ?? 'neutral'} class="data-[accent=info]:[--svadmin-accent-color:var(--info)] data-[accent=success]:[--svadmin-accent-color:var(--success)] data-[accent=warning]:[--svadmin-accent-color:var(--warning)] data-[accent=danger]:[--svadmin-accent-color:var(--destructive)] data-[accent=neutral]:[--svadmin-accent-color:var(--muted-foreground)]">
            <th scope="row" class="[.layout-clean-flat_&]:min-w-36 [.layout-clean-flat_&]:border-s-4 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:border-s-[var(--svadmin-accent-color,var(--border))] [.layout-clean-flat_&]:p-3 [.layout-clean-flat_&]:text-start [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{row.title}</th>
            {#each columns as column (column.key)}<td class="[.layout-clean-flat_&]:min-w-36 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:p-3 [.layout-clean-flat_&]:text-start [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{row.cells[column.key] ?? '—'}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</AuditContent>
