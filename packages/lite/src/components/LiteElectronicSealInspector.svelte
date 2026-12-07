<script lang="ts">
  export interface LiteSealCertificate {
    issuer?: string;
    subject?: string;
    serialNumber?: string;
    algorithm?: string;
    validFrom?: string;
    validTo?: string;
  }

  export interface LiteElectronicSeal {
    id: string;
    sealName: string;
    sealType: string;
    enterpriseName: string;
    creditCode?: string;
    signerName?: string;
    status: string;
    documentHashMatch?: boolean;
    certificate?: LiteSealCertificate;
  }

  interface Props {
    title?: string;
    seal?: LiteElectronicSeal | null;
    class?: string;
  }

  let { title = 'Electronic seal inspector', seal = null, class: className = '' }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="electronic-seal">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if !seal}
      <p class="lite-muted">No seal</p>
    {:else}
      <dl class="lite-descriptions">
        <div><dt>Seal</dt><dd>{seal.sealName} ({seal.sealType})</dd></div>
        <div><dt>Enterprise</dt><dd>{seal.enterpriseName}</dd></div>
        <div><dt>Credit code</dt><dd>{seal.creditCode ?? '—'}</dd></div>
        <div><dt>Signer</dt><dd>{seal.signerName ?? '—'}</dd></div>
        <div><dt>Status</dt><dd>{seal.status}</dd></div>
        <div><dt>Hash match</dt><dd>{seal.documentHashMatch === false ? 'mismatch' : 'match'}</dd></div>
        <div><dt>Issuer</dt><dd>{seal.certificate?.issuer ?? '—'}</dd></div>
        <div><dt>Serial</dt><dd>{seal.certificate?.serialNumber ?? '—'}</dd></div>
        <div><dt>Valid until</dt><dd>{seal.certificate?.validTo ?? '—'}</dd></div>
      </dl>
    {/if}
  </div>
</section>