<script module lang="ts">
  export type PemCertificateChainPosture =
    | 'full-chain-public-pem'
    | 'single-leaf-unchained-watch'
    | 'private-key-leak-risk'
    | 'invalid';

  export interface PemCertificateChainPresetOption {
    readonly label: string;
    readonly pem: string;
  }

  export interface PemCertificateChainInspectResult {
    readonly valid: boolean;
    readonly posture: PemCertificateChainPosture;
    readonly certificateCount: number;
    readonly totalBase64Bytes: number;
    readonly containsPrivateKey: boolean;
    readonly error?: string | undefined;
  }

  const SAMPLE_LEAF_B64 =
    'MIIBkTCB+wIJAKHHIG5vcm1hbCBsZWFmIGNlcnRpZmljYXRlIGJsb2NrIGZvciBtdGxz';
  const SAMPLE_CA_B64 =
    'MIIBlTCB/wIJAKHHIGludGVybWVkaWF0ZSBjYSBjZXJ0aWZpY2F0ZSBibG9jayBtdGxz';

  export const DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS: readonly PemCertificateChainPresetOption[] =
    [
      {
        label: 'Full Chain Public mTLS Bundle',
        pem: `-----BEGIN CERTIFICATE-----\n${SAMPLE_LEAF_B64}\n-----END CERTIFICATE-----\n-----BEGIN CERTIFICATE-----\n${SAMPLE_CA_B64}\n-----END CERTIFICATE-----`,
      },
      {
        label: 'Single Unchained Leaf Watch',
        pem: `-----BEGIN CERTIFICATE-----\n${SAMPLE_LEAF_B64}\n-----END CERTIFICATE-----`,
      },
      {
        label: 'Embedded Private Key Leak Risk',
        pem: `-----BEGIN CERTIFICATE-----\n${SAMPLE_LEAF_B64}\n-----END CERTIFICATE-----\n-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7\n-----END PRIVATE KEY-----`,
      },
    ];

  const PRIVATE_KEY_RE =
    /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/u;
  const CERT_BLOCK_RE =
    /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/gu;
  const BASE64_CLEAN_RE = /^[A-Za-z0-9+/]+={0,2}$/u;

  export function inspectPemCertificateChainSpec(
    rawInput: string,
  ): PemCertificateChainInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        certificateCount: 0,
        totalBase64Bytes: 0,
        containsPrivateKey: false,
        error:
          'RFC 7468 PEM X.509 certificate block is required (-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----).',
      };
    }

    if (PRIVATE_KEY_RE.test(trimmed)) {
      return {
        valid: false,
        posture: 'private-key-leak-risk',
        certificateCount: 0,
        totalBase64Bytes: 0,
        containsPrivateKey: true,
        error:
          'CRITICAL: Embedded PRIVATE KEY block detected in public certificate bundle; strip private key material immediately.',
      };
    }

    const blocks = Array.from(trimmed.matchAll(CERT_BLOCK_RE));
    if (blocks.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        certificateCount: 0,
        totalBase64Bytes: 0,
        containsPrivateKey: false,
        error:
          'No valid RFC 7468 -----BEGIN CERTIFICATE----- / -----END CERTIFICATE----- framing found.',
      };
    }

    const beginCount = (trimmed.match(/-----BEGIN CERTIFICATE-----/gu) ?? []).length;
    const endCount = (trimmed.match(/-----END CERTIFICATE-----/gu) ?? []).length;
    if (beginCount !== endCount || beginCount !== blocks.length) {
      return {
        valid: false,
        posture: 'invalid',
        certificateCount: blocks.length,
        totalBase64Bytes: 0,
        containsPrivateKey: false,
        error: 'Mismatched PEM certificate BEGIN/END armor boundaries.',
      };
    }

    let totalBase64Bytes = 0;
    for (const blk of blocks) {
      const body = (blk[1] ?? '').replace(/\s+/gu, '');
      if (body.length < 32 || body.length % 4 !== 0 || !BASE64_CLEAN_RE.test(body)) {
        return {
          valid: false,
          posture: 'invalid',
          certificateCount: blocks.length,
          totalBase64Bytes,
          containsPrivateKey: false,
          error:
            'Malformed Base64 payload inside PEM certificate block (must be >= 32 chars and 4-byte padded).',
        };
      }
      const pad = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
      totalBase64Bytes += (body.length * 3) / 4 - pad;
    }

    const posture: PemCertificateChainPosture =
      blocks.length >= 2 ? 'full-chain-public-pem' : 'single-leaf-unchained-watch';

    return {
      valid: true,
      posture,
      certificateCount: blocks.length,
      totalBase64Bytes,
      containsPrivateKey: false,
    };
  }
</script>

<script lang="ts">
  import FileKey from '@lucide/svelte/icons/file-key';
  import { cn } from '../utils.js';

  export interface PemCertificateChainInputProps {
    value?: string | undefined;
    presets?: readonly PemCertificateChainPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((pem: string, analysis: PemCertificateChainInspectResult) => void)
      | undefined;
  }

  let {
    value = $bindable(DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS[0]?.pem ?? ''),
    presets = DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS,
    placeholder = '-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'RFC 7468 PEM X.509 certificate chain input',
    class: className = '',
    onchange,
  }: PemCertificateChainInputProps = $props();

  const analysis = $derived(inspectPemCertificateChainSpec(value));

  function commitPem(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, inspectPemCertificateChainSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="PemCertificateChainInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-start justify-between gap-1.5">
    <div class="relative flex min-w-56 flex-1">
      <FileKey
        class="pointer-events-none absolute top-2.5 inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <textarea
        {id}
        {name}
        rows={3}
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-pem-input-field"
        class={cn(
          'svadmin-textarea min-h-20 w-full resize-y rounded-[2px] border border-input bg-background py-2 ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitPem((e.currentTarget as HTMLTextAreaElement).value)}
      ></textarea>
    </div>

    <span
      data-testid="svadmin-pem-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'full-chain-public-pem' &&
          'bg-success/15 text-success',
        analysis.posture === 'single-leaf-unchained-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'private-key-leak-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'full-chain-public-pem'
        ? 'FULL CHAIN PEM'
        : analysis.posture === 'single-leaf-unchained-watch'
          ? 'SINGLE LEAF WATCH'
          : analysis.posture === 'private-key-leak-risk'
            ? 'PRIVATE KEY LEAK'
            : 'INVALID PEM'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-pem-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.pem.trim()
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitPem(preset.pem)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-pem-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      certs={analysis.certificateCount} · derBytes={analysis.totalBase64Bytes} · privateKey=none
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
