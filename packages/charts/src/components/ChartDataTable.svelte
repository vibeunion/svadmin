<script lang="ts">
  import { chartMessages } from './chart-i18n.js';

  interface Props {
    caption?: string | undefined;
    columns: readonly string[];
    rows: readonly (readonly (string | number)[])[];
    locale?: string | undefined;
    visible?: boolean | undefined;
  }

  let {
    caption,
    columns,
    rows,
    locale,
    visible = false,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
</script>

{#if rows.length > 0 && columns.length > 0}
  {#if visible}
    <div class="w-full overflow-x-auto rounded-md border border-border" data-chart-data-table>
      <table class="w-full text-start text-xs">
        <caption class="sr-only">{caption ?? msg.dataTable}</caption>
        <thead class="bg-muted/40 text-muted-foreground">
          <tr>
            {#each columns as col, i (i)}
              <th scope="col" class="px-3 py-2 font-medium">{col}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each rows as row, rIdx (rIdx)}
            <tr class="border-t border-border/60">
              {#each row as cell, cIdx (cIdx)}
                {#if cIdx === 0}
                  <th scope="row" class="px-3 py-1.5 font-medium">{cell}</th>
                {:else}
                  <td class="px-3 py-1.5 tabular-nums">{cell}</td>
                {/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <table class="sr-only" data-chart-sr-table>
      <caption>{caption ?? msg.dataTable}</caption>
      <thead>
        <tr>
          {#each columns as col, i (i)}
            <th scope="col">{col}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row, rIdx (rIdx)}
          <tr>
            {#each row as cell, cIdx (cIdx)}
              {#if cIdx === 0}
                <th scope="row">{cell}</th>
              {:else}
                <td>{cell}</td>
              {/if}
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
{/if}
