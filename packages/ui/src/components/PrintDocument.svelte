<script lang="ts">
  import Barcode from './Barcode.svelte';
  import QRCode from './QRCode.svelte';
  import { currencyMinorUnits, numberToChineseCurrency, PRINT_PAPER_DIMENSIONS,
    type PrintTemplateConfig } from './print-utils.js';

  let { config, data = {}, items = [], copies = config.copies }: {
    config: PrintTemplateConfig;
    data?: Record<string, unknown>;
    items?: Record<string, unknown>[];
    copies?: string[];
  } = $props();

  const columns = $derived(config.columns.filter(column => column.visible));
  const totalCents = $derived(items.reduce((sum, row) =>
    sum + currencyMinorUnits(Number(row['total_amount'] ?? row['amount'] ?? 0)), 0));
  const total = $derived(totalCents / 100);
  const quantity = $derived(items.reduce((sum, row) => sum + Number(row['quantity'] ?? row['qty'] ?? 0), 0));
  const paper = $derived(PRINT_PAPER_DIMENSIONS[config.paperSize]);
  // 窄纸不能沿用 A4 的固定列宽，否则会把金额列挤出可打印区域。
  const fluidColumns = $derived(paper.width <= 100);
  const orderNumber = $derived(String(data['order_no'] ?? config.metaFields.find(field => field.field === 'order_no')?.value ?? ''));
</script>

{#each copies.length ? copies : ['打印联'] as copy, copyIndex (copyIndex)}
  <article class="print-page relative box-border bg-[Canvas] p-[8mm] font-sans text-[9pt] leading-normal text-[CanvasText] [overflow-wrap:anywhere] print:[&:not(:last-child)]:break-after-page" data-print-copy={copyIndex}
    style:width="{paper.width}mm" style:min-height="{paper.height}mm">
    {#if config.showWatermark && config.watermarkText}
      <div class="watermark pointer-events-none absolute inset-0 grid place-items-center text-[36pt] opacity-5" aria-hidden="true">{config.watermarkText}</div>
    {/if}
    <header class="flex flex-wrap items-center justify-between gap-2 border-b border-[CanvasText] pb-2"><div><strong>{config.companyName}</strong><p class="m-0">{config.subTitle ?? ''}</p></div><span>{copy}</span></header>
    <div class="document-title my-3 flex flex-wrap items-center justify-between gap-2">
      <h1 class="m-0 text-[15pt]">{config.title}</h1>
      <div class="codes flex max-w-full flex-wrap items-center [&_[data-svadmin-component=Barcode]]:max-w-full [&_[data-svadmin-component=Barcode]]:bg-[Canvas] [&_[data-svadmin-component=Barcode]]:text-[CanvasText] [&_[data-svadmin-component=Barcode]]:[--foreground:CanvasText] [&_[data-svadmin-component=Barcode]]:[--muted-foreground:CanvasText]">
        {#if config.showBarcode && orderNumber}
          {#if /^[\x20-\x7e]+$/.test(orderNumber)}
            <Barcode value={orderNumber} width={1} height={45} margin={10} />
          {:else}<span>单号不支持 Code 128 B 编码</span>{/if}
        {/if}
        {#if config.showQrCode && orderNumber}
          <QRCode value={orderNumber} size={80} color="CanvasText" background="Canvas" ariaLabel="单据二维码" />
        {/if}
      </div>
    </div>
    <dl class="grid grid-cols-2 border-y border-[color-mix(in_srgb,currentColor_30%,transparent)] py-2">{#each config.metaFields as field (field.id)}
      <div class="flex flex-wrap gap-1.5"><dt>{field.label}:</dt><dd class="m-0">{String(data[field.field] ?? field.value ?? '-')}</dd></div>
    {/each}</dl>
    {#if columns.length}
      <table class="w-full table-fixed border-collapse">
        <thead><tr class="break-inside-avoid">{#each columns as column (column.id)}
          <th class="border border-[color-mix(in_srgb,currentColor_30%,transparent)] p-1 [overflow-wrap:anywhere]" style:text-align={column.align ?? 'left'} style:width={fluidColumns ? 'auto' : column.width ?? 'auto'}>{column.label}</th>
        {/each}</tr></thead>
        <tbody>{#each items as row, index (index)}
          <tr class="break-inside-avoid">{#each columns as column (column.id)}
            <td class="border border-[color-mix(in_srgb,currentColor_30%,transparent)] p-1 [overflow-wrap:anywhere]" style:text-align={column.align ?? 'left'}>
              {#if column.field === 'index'}{index + 1}
              {:else if column.field === 'total_amount' || column.field === 'unit_price'}
                {config.currencySymbol}{(currencyMinorUnits(Number(row[column.field] ?? (column.field === 'total_amount' ? row['amount'] : 0) ?? 0)) / 100).toFixed(2)}
              {:else if column.field === 'quantity'}{row['quantity'] ?? row['qty'] ?? ''}
              {:else}{String(row[column.field] ?? '')}{/if}
            </td>
          {/each}</tr>
        {:else}<tr class="break-inside-avoid"><td class="border border-[color-mix(in_srgb,currentColor_30%,transparent)] p-1 [overflow-wrap:anywhere]" colspan={columns.length}>暂无单据明细数据</td></tr>{/each}</tbody>
      </table>
    {/if}
    <div class="summary flex flex-wrap items-center justify-between gap-2 border-b border-[color-mix(in_srgb,currentColor_30%,transparent)] py-2"><strong>合计 (TOTAL):</strong><span>总件数: {quantity} 件</span>
      <strong>合计金额: {config.currencySymbol}{total.toFixed(2)}</strong></div>
    {#if config.showAmountInWords}
      <div class="summary flex flex-wrap items-center justify-between gap-2 border-b border-[color-mix(in_srgb,currentColor_30%,transparent)] py-2">金额大写: <strong>{numberToChineseCurrency(total)}</strong>
        <span>小写合计: {config.currencySymbol}{total.toFixed(2)}</span></div>
    {/if}
    <footer class="mt-4 flex flex-wrap items-center justify-between gap-2">{#each config.signers as signer, index (index)}<span>{signer}</span>{/each}</footer>
    {#if config.footerNotes}<p class="notes text-[7.5pt]">{config.footerNotes}</p>{/if}
  </article>
{/each}
