<script lang="ts">
  interface Props {
    title?: string;
    configName?: string;
    templateTitle?: string;
    companyName?: string;
    paperSize?: string;
    showBarcode?: boolean;
    showQrCode?: boolean;
    showWatermark?: boolean;
    watermarkText?: string;
    class?: string;
  }

  let {
    title = 'Print template',
    configName = '',
    templateTitle = '',
    companyName = '',
    paperSize = 'A4',
    showBarcode = false,
    showQrCode = false,
    showWatermark = false,
    watermarkText = '',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="print-template">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{configName || title}</h2>
      {#if templateTitle}<p class="lite-card-subtitle">{templateTitle}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>Company</dt><dd>{companyName || '—'}</dd></div>
      <div><dt>Paper size</dt><dd>{paperSize}</dd></div>
      <div><dt>Barcode</dt><dd>{showBarcode ? 'on' : 'off'}</dd></div>
      <div><dt>QR code</dt><dd>{showQrCode ? 'on' : 'off'}</dd></div>
      <div><dt>Watermark</dt><dd>{showWatermark ? watermarkText || 'on' : 'off'}</dd></div>
    </dl>
  </div>
</section>