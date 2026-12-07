<script lang="ts">
  export interface LiteMediaExif {
    make?: string;
    model?: string;
    lens?: string;
    capturedAt?: string;
    modifiedAt?: string;
    software?: string;
  }

  export interface LiteMediaGps {
    latitude: number;
    longitude: number;
    addressText?: string;
  }

  interface Props {
    title?: string;
    fileName?: string;
    riskLevel?: 'safe' | 'low' | 'suspicious' | 'high_risk' | string;
    exif?: LiteMediaExif;
    gps?: LiteMediaGps | null;
    watermarkDetected?: boolean;
    tenantId?: string;
    class?: string;
  }

  let {
    title = 'Media authenticity audit',
    fileName = '',
    riskLevel = 'safe',
    exif = {},
    gps = null,
    watermarkDetected = false,
    tenantId = '',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="media-authenticity">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if fileName}<p class="lite-card-subtitle">{fileName}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>Risk level</dt><dd>{riskLevel}</dd></div>
      <div><dt>Camera</dt><dd>{[exif.make, exif.model].filter(Boolean).join(' ') || '—'}</dd></div>
      <div><dt>Lens</dt><dd>{exif.lens ?? '—'}</dd></div>
      <div><dt>Captured</dt><dd>{exif.capturedAt ?? '—'}</dd></div>
      <div><dt>Modified</dt><dd>{exif.modifiedAt ?? '—'}</dd></div>
      <div><dt>Software</dt><dd>{exif.software ?? '—'}</dd></div>
      <div><dt>GPS</dt><dd>{gps ? `${gps.latitude}, ${gps.longitude}${gps.addressText ? ` · ${gps.addressText}` : ''}` : 'not present'}</dd></div>
      <div><dt>Watermark</dt><dd>{watermarkDetected ? `detected${tenantId ? ` · ${tenantId}` : ''}` : 'not detected'}</dd></div>
    </dl>
  </div>
</section>