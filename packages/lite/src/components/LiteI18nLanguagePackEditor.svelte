<script lang="ts">
  interface LocaleRow {
    key: string;
    source: string;
    translation: string;
  }

  let {
    title = 'Language Pack Matrix (SSR)',
    locale = 'en',
    entries = [],
    class: className = '',
  }: {
    title?: string;
    locale?: string;
    entries?: LocaleRow[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-i18n-pack {className}" data-svadmin-component="LiteI18nLanguagePackEditor" style="padding: 16px;">
  <header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
    <strong style="font-size:14px;">{title}</strong>
    <code class="lite-muted">{locale}</code>
  </header>
  <table class="lite-table" style="width:100%;border-collapse:collapse;">
    <thead>
      <tr>
        <th style="text-align:start;">Key</th>
        <th style="text-align:start;">Source</th>
        <th style="text-align:start;">Translation</th>
      </tr>
    </thead>
    <tbody>
      {#each entries as entry (entry.key)}
        <tr>
          <td><code>{entry.key}</code></td>
          <td>{entry.source}</td>
          <td>{entry.translation}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>
