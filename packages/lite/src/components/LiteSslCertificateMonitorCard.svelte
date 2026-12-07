<script lang="ts">
  export interface LiteSslCertificate {
    id: string;
    domain: string;
    sanDomains?: string[];
    issuer: string;
    validFrom: string;
    validTo: string;
    daysRemaining: number;
    algorithm?: string;
    tlsVersions?: string[];
    ocspStaplingEnabled?: boolean;
    autoRenewEnabled?: boolean;
    chainComplete?: boolean;
  }

  interface Props {
    title?: string;
    certificate?: LiteSslCertificate | null;
    class?: string;
  }

  let { title = 'SSL certificate', certificate = null, class: className = '' }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="ssl-certificate">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{certificate?.domain ?? title}</h2>
      {#if certificate}<p class="lite-card-subtitle">{certificate.issuer}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    {#if !certificate}
      <p class="lite-muted">No certificate</p>
    {:else}
      <dl class="lite-descriptions">
        <div><dt>Valid from</dt><dd>{certificate.validFrom}</dd></div>
        <div><dt>Valid to</dt><dd>{certificate.validTo}</dd></div>
        <div><dt>Days remaining</dt><dd>{certificate.daysRemaining}</dd></div>
        <div><dt>Algorithm</dt><dd>{certificate.algorithm ?? '—'}</dd></div>
        <div><dt>TLS</dt><dd>{(certificate.tlsVersions ?? []).join(', ') || '—'}</dd></div>
        <div><dt>SAN domains</dt><dd>{(certificate.sanDomains ?? []).join(', ') || '—'}</dd></div>
        <div><dt>OCSP stapling</dt><dd>{certificate.ocspStaplingEnabled ? 'on' : 'off'}</dd></div>
        <div><dt>Auto renew</dt><dd>{certificate.autoRenewEnabled ? 'on' : 'off'}</dd></div>
        <div><dt>Chain</dt><dd>{certificate.chainComplete === false ? 'incomplete' : 'complete'}</dd></div>
      </dl>
    {/if}
  </div>
</section>