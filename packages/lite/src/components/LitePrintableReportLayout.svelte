<script lang="ts">
  interface Props {
    title?: string;
    documentNo?: string;
    preparedBy?: string;
    preparedAt?: string;
    rows?: Array<{ label: string; value: string | number }>;
    class?: string;
  }

  let {
    title = 'Printable Report (SSR)',
    documentNo = 'RPT-001',
    preparedBy = 'System',
    preparedAt = '',
    rows = [],
    class: className = '',
  }: Props = $props();
</script>

<article class="lite-card lite-printable-report {className}" data-svadmin-component="LitePrintableReportLayout" style="padding: 16px;">
  <header style="display:flex;justify-content:space-between;border-bottom:1px solid #E5E6EB;padding-bottom:8px;margin-bottom:12px;">
    <strong>{title}</strong>
    <span class="lite-muted">#{documentNo}</span>
  </header>
  <table style="width:100%;border-collapse:collapse;margin:0;">
    <tbody>
      {#each rows as row, idx (`${row.label}-${idx}`)}
        <tr>
          <th class="lite-muted" style="width:160px;text-align:left;padding:4px 12px 4px 0;font-weight:normal;">{row.label}</th>
          <td style="padding:4px 0;">{row.value}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  <footer class="lite-muted" style="margin-top:12px;font-size:12px;">
    Prepared by {preparedBy}{preparedAt ? ` · ${preparedAt}` : ''} — Print dialog runs on SPA client
  </footer>
</article>
