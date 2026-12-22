<script lang="ts">
  import {
    Badge,
    Button,
    RichSelect,
    downloadTableExportXlsx,
    type RichSelectValue,
  } from '@svadmin/ui';
  import {
    V8_EXPORT_FIELDS,
    V8_FISCAL_START_MONTHS,
    V8_ORDER_ROWS,
    V8_PASTE_SAMPLE_TEXT,
    V8_SKU_OPTIONS,
    V8_TIMEZONES,
    buildV8XlsxArtifact,
    computeV8HierarchySpans,
    previewV8BatchPaste,
    resolveV8BusinessRangePresets,
    resolveV8ZonedWallClock,
    type V8FiscalStartMonth,
    type V8TimezoneId,
  } from './showcase-v8-model.js';

  interface Props {
    isZh?: boolean;
  }

  let { isZh = false }: Props = $props();

  // ─── A. 多表样式化 .xlsx 与声明式层级 autoRowSpan ───
  const xlsxArtifact = buildV8XlsxArtifact();
  const hierarchySpans = computeV8HierarchySpans();
  const tableFields = V8_EXPORT_FIELDS.map((field) => ({ ...field }));
  const tableRows = V8_ORDER_ROWS.map((row) => ({ ...row }));
  const mergedHierarchyCount = hierarchySpans.filter(
    (span) => span.regionRowSpan > 1 || span.teamRowSpan > 1 || span.teamCovered,
  ).length;
  const lazyAutoTablePromise = import('@svadmin/ui/components/AutoTable.svelte');

  function handleDownloadXlsx(): void {
    downloadTableExportXlsx(xlsxArtifact.bytes, 'svadmin-v8-revenue-ledger.xlsx');
  }

  // ─── B. RichSelect 批量粘贴分词与下拉 footer 快捷栏 ───
  let selectedSkus = $state<RichSelectValue>(['sg-core']);
  let pasteDraft = $state(V8_PASTE_SAMPLE_TEXT);

  const skuOptions = V8_SKU_OPTIONS.map((option) => ({ ...option }));

  function selectedValueList(): Array<string | number> {
    const raw = selectedSkus;
    const items = Array.isArray(raw) ? raw : raw === null ? [] : [raw];
    return items.map((item) => {
      if (item !== null && typeof item === 'object') return item.value;
      return item;
    });
  }

  const pastePreview = $derived(previewV8BatchPaste(pasteDraft, selectedValueList()));

  function applyPastedTokens(): void {
    const next = previewV8BatchPaste(pasteDraft, []);
    selectedSkus = [...next.nextSelected];
  }

  // ─── C. 跨时区业务预设（IANA timeZone + 财年起始月） ───
  let activeTimezone = $state<V8TimezoneId>('Asia/Shanghai');
  let fiscalStartMonth = $state<V8FiscalStartMonth>(4);

  const zonedWallClock = $derived(resolveV8ZonedWallClock(activeTimezone));
  const businessPresets = $derived(
    resolveV8BusinessRangePresets(activeTimezone, fiscalStartMonth, isZh ? 'zh' : 'en'),
  );
</script>

{#snippet richSelectFooter()}
  <div class="v8-rich-footer" data-testid="v8-richselect-footer">
    <span class="v8-footer-label">
      {isZh ? '批量快捷栏：' : 'Batch quick bar:'}
    </span>
    <Button size="sm" variant="outline" onclick={applyPastedTokens} data-testid="v8-footer-paste-btn">
      {isZh ? '应用多行粘贴' : 'Apply pasted rows'}
    </Button>
    <Button
      size="sm"
      variant="outline"
      onclick={() => { selectedSkus = []; }}
      data-testid="v8-footer-clear-btn"
    >
      {isZh ? '清空已选' : 'Clear selected'}
    </Button>
  </div>
{/snippet}

<section
  class="v8-section"
  data-testid="ecosystem-v8-section"
  aria-label={isZh ? '企业级 .xlsx 导出、层级合并与跨时区业务预设' : 'Enterprise .xlsx Export, Hierarchical Row Span & Timezone Presets'}
>
  <div class="v8-head">
    <div>
      <h2 class="v8-title">
        {isZh
          ? '8. 企业级 .xlsx 多表导出、声明式层级合并、批量粘贴分词与跨时区业务预设'
          : '8. Styled Multi-Sheet .xlsx Export, Hierarchical Row Span, Batch Paste Tokens & Timezone Presets'}
      </h2>
      <p class="v8-desc">
        {isZh
          ? '零第三方依赖生成 PKZIP/OOXML 多工作表样式化 .xlsx（含冻结表头、合并单元格与 <f>SUM(...)</f> 公式），联动 AutoTable 层级合并、RichSelect 批量粘贴分词与 IANA 时区财年区间。'
          : 'Zero-dependency PKZIP/OOXML multi-sheet .xlsx with frozen headers, merged cells and <f>SUM(...)</f> formulas, paired with AutoTable hierarchical spans, RichSelect batch paste tokens and IANA fiscal ranges.'}
      </p>
    </div>
    <div class="v8-badges">
      <Badge variant="secondary">{isZh ? 'Sheet 数' : 'Sheets'}: {xlsxArtifact.sheetNames.length}</Badge>
      <Badge variant="outline">.xlsx: {xlsxArtifact.byteLength} B</Badge>
      <Badge variant="outline">autoRowSpan: {mergedHierarchyCount}</Badge>
    </div>
  </div>

  <div class="v8-card v8-card-wide" data-testid="v8-xlsx-card">
    <div class="v8-card-head">
      <strong>
        {isZh
          ? 'A. 声明式层级 autoRowSpan + 多表样式化 .xlsx 导出'
          : 'A. Declarative autoRowSpan + Styled Multi-Sheet .xlsx Export'}
      </strong>
      <div class="v8-row">
        <Badge variant="outline" data-testid="v8-xlsx-magic">PKZIP {xlsxArtifact.magicHex}</Badge>
        <Button size="sm" onclick={handleDownloadXlsx} data-testid="v8-download-xlsx-btn">
          {isZh ? '下载 .xlsx' : 'Download .xlsx'}
        </Button>
      </div>
    </div>

    {#await lazyAutoTablePromise then autoTableMod}
      <autoTableMod.default
        resourceName="v8_revenue_ledger"
        syncWithLocation={false}
        selectable={false}
        pagination={false}
        fieldDefs={tableFields}
        dataSource={tableRows}
        autoRowSpan={['region', 'team']}
        exportFormat="xlsx"
        title={isZh ? '区域 / 团队收入台账' : 'Region / Team Revenue Ledger'}
      />
    {/await}

    <div class="v8-summary-grid">
      <div class="v8-summary-item">
        <span class="v8-summary-label">{isZh ? '工作表' : 'Sheets'}</span>
        <code data-testid="v8-xlsx-sheets">{xlsxArtifact.sheetNames.join(' · ')}</code>
      </div>
      <div class="v8-summary-item">
        <span class="v8-summary-label">{isZh ? '公式汇总' : 'Formulas'}</span>
        <code data-testid="v8-xlsx-formulas">{xlsxArtifact.formulas.join(' | ') || '—'}</code>
      </div>
      <div class="v8-summary-item">
        <span class="v8-summary-label">{isZh ? '合并单元格' : 'Merged Ranges'}</span>
        <code data-testid="v8-xlsx-merges">{xlsxArtifact.mergeRanges.join(', ') || '—'}</code>
      </div>
      <div class="v8-summary-item">
        <span class="v8-summary-label">{isZh ? '层级合并行' : 'Hierarchy Span Rows'}</span>
        <code data-testid="v8-rowspan-summary">
          {hierarchySpans
            .map((span) => `r${span.rowIndex}:R${span.regionRowSpan}/T${span.teamRowSpan}`)
            .join(' · ')}
        </code>
      </div>
    </div>
  </div>

  <div class="v8-grid">
    <div class="v8-card" data-testid="v8-richselect-card">
      <div class="v8-card-head">
        <strong>
          {isZh ? 'B. 批量粘贴分词 RichSelect + 自定义下拉 footer' : 'B. Batch Paste Tokenization RichSelect + Custom Footer'}
        </strong>
        <Badge variant="outline">tokenSeparators</Badge>
      </div>

      <RichSelect
        multiple
        showSearch
        allowCreate
        allowClear
        maxCount={4}
        options={skuOptions}
        value={selectedSkus}
        tokenSeparators={[',', ';', '\n', '\t']}
        footer={richSelectFooter}
        placeholder={isZh ? '搜索或粘贴多行 SKU / 工单号' : 'Search or paste multi-line SKU / ticket ids'}
        ariaLabel={isZh ? '批量粘贴分词 SKU 选择器' : 'Batch paste tokenized SKU selector'}
        onChange={(next) => { selectedSkus = next; }}
      />

      <textarea
        class="v8-textarea"
        rows={4}
        bind:value={pasteDraft}
        aria-label={isZh ? '剪贴板批量粘贴文本框' : 'Batch clipboard paste textarea'}
        data-testid="v8-paste-textarea"
      ></textarea>

      <div class="v8-row">
        <Button size="sm" onclick={applyPastedTokens} data-testid="v8-simulate-paste-btn">
          {isZh ? '一键模拟剪贴板批量粘贴' : 'Simulate Clipboard Batch Paste'}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onclick={() => { pasteDraft = ''; selectedSkus = []; }}
          data-testid="v8-reset-paste-btn"
        >
          {isZh ? '清空' : 'Reset'}
        </Button>
      </div>

      <div class="v8-paste-result" data-testid="v8-paste-result">
        <p class="v8-kv">
          <span>{isZh ? '匹配已有选项：' : 'Matched existing:'}</span>
          <code>{pastePreview.matchedValues.join(', ') || '—'}</code>
        </p>
        <p class="v8-kv">
          <span>{isZh ? '去重后新增：' : 'Created after dedupe:'}</span>
          <code>{pastePreview.addedValues.join(', ') || '—'}</code>
        </p>
        <p class="v8-kv">
          <span>{isZh ? '当前已选：' : 'Selected now:'}</span>
          <code>{selectedValueList().join(', ') || '—'}</code>
        </p>
      </div>
    </div>

    <div class="v8-card" data-testid="v8-timezone-card">
      <div class="v8-card-head">
        <strong>
          {isZh ? 'C. 跨时区业务预设与财年区间' : 'C. Cross-Timezone Business & Fiscal Presets'}
        </strong>
        <Badge variant="outline">IANA TZ</Badge>
      </div>

      <div class="v8-row" role="group" aria-label={isZh ? '时区选择' : 'Timezone selector'}>
        {#each V8_TIMEZONES as tz (tz)}
          <Button
            size="sm"
            variant={activeTimezone === tz ? 'default' : 'outline'}
            onclick={() => { activeTimezone = tz; }}
            data-testid="v8-timezone-{tz.replaceAll('/', '_')}"
          >
            {tz}
          </Button>
        {/each}
      </div>

      <label class="v8-label">
        <span>{isZh ? '财年起始月：' : 'Fiscal year start:'}</span>
        <select
          class="v8-select"
          value={fiscalStartMonth}
          onchange={(event) => {
            fiscalStartMonth = Number((event.currentTarget as HTMLSelectElement).value) as V8FiscalStartMonth;
          }}
          data-testid="v8-fiscal-month-select"
        >
          {#each V8_FISCAL_START_MONTHS as month (month.value)}
            <option value={month.value}>{month.label}</option>
          {/each}
        </select>
      </label>

      <p class="v8-kv" data-testid="v8-zoned-wallclock">
        <span>{isZh ? '参考时刻换算：' : 'Reference wall clock:'}</span>
        <code>{zonedWallClock}</code>
      </p>

      <ul class="v8-preset-list" data-testid="v8-business-presets">
        {#each businessPresets as preset (preset.label)}
          <li>
            <strong>{preset.label}</strong>
            <code>{preset.start} ~ {preset.end}</code>
          </li>
        {/each}
      </ul>
    </div>
  </div>
</section>

<style>
  .v8-section {
    margin-bottom: 1.25rem;
    padding: 1.125rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
    display: grid;
    gap: 1rem;
  }
  .v8-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .v8-title {
    margin: 0 0 0.25rem;
    font-size: 1rem;
    font-weight: 600;
    color: var(--foreground);
  }
  .v8-desc {
    margin: 0;
    max-width: 62rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--muted-foreground);
  }
  .v8-badges,
  .v8-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }
  .v8-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.875rem;
  }
  @media (min-width: 58rem) {
    .v8-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .v8-card {
    padding: 0.875rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--background);
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
  }
  .v8-card-wide {
    grid-column: 1 / -1;
  }
  .v8-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.85rem;
    color: var(--foreground);
  }
  .v8-summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: 0.5rem;
  }
  .v8-summary-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    min-width: 0;
  }
  .v8-summary-label {
    font-size: 0.72rem;
    color: var(--muted-foreground);
  }
  .v8-summary-item code,
  .v8-kv code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.72rem;
    color: var(--foreground);
    word-break: break-word;
  }
  .v8-textarea {
    width: 100%;
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.75rem;
    resize: vertical;
  }
  .v8-paste-result {
    display: grid;
    gap: 0.3rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--border);
  }
  .v8-kv {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    margin: 0;
    font-size: 0.78rem;
    color: var(--muted-foreground);
  }
  .v8-label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.78rem;
    color: var(--foreground);
  }
  .v8-select {
    padding: 0.25rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    color: var(--foreground);
    font-size: 0.78rem;
  }
  .v8-preset-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.35rem;
    font-size: 0.78rem;
  }
  .v8-preset-list li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.35rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    color: var(--foreground);
  }
  .v8-preset-list code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.72rem;
    color: var(--muted-foreground);
  }
  .v8-rich-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .v8-footer-label {
    font-size: 0.72rem;
    color: var(--muted-foreground);
  }
</style>
