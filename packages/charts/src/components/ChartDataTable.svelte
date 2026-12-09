<script lang="ts">
  import { chartMessages } from './chart-i18n.js';

  interface Props {
    caption?: string | undefined;
    columns: readonly string[];
    rows: readonly (readonly (string | number)[])[];
    locale?: string | undefined;
  }

  let {
    caption,
    columns,
    rows,
    locale,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
</script>

{#if rows.length > 0 && columns.length > 0}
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
