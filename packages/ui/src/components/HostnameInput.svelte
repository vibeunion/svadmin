<script module lang="ts">
  export type HostnameSecurityPosture =
    | 'fqdn-verified'
    | 'wildcard-scope'
    | 'punycode-idn'
    | 'internal-local'
    | 'invalid';

  export interface HostnamePresetOption {
    readonly label: string;
    readonly hostname: string;
  }

  export interface HostnameValidationResult {
    readonly valid: boolean;
    readonly posture: HostnameSecurityPosture;
    readonly normalizedHostname?: string | undefined;
    readonly labels: readonly string[];
    readonly tld?: string | undefined;
    readonly labelDepth: number;
    readonly isWildcard: boolean;
    readonly hasPunycode: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_HOSTNAME_PRESETS: readonly HostnamePresetOption[] = [
    { label: 'API FQDN', hostname: 'api.gateway.example.com' },
    { label: 'Wildcard Ingress', hostname: '*.apps.example.com' },
    { label: 'K8s Service DNS', hostname: 'pg-primary.db.svc.cluster.local' },
    { label: 'IDN Punycode', hostname: 'login.xn--fiqs8s.example.net' },
  ];

  const STD_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;
  const SRV_LABEL_RE = /^_[a-z0-9](?:[a-z0-9-]{0,60}[a-z0-9])?$/u;
  const NUMERIC_ONLY_RE = /^\d+$/u;
  const INTERNAL_TLDS = new Set(['local', 'internal', 'localhost', 'home', 'lan', 'corp', 'intranet']);

  export interface ValidateHostnameOptions {
    readonly allowWildcard?: boolean | undefined;
    readonly allowSingleLabel?: boolean | undefined;
    readonly allowUnderscoreLabels?: boolean | undefined;
  }

  export function validateHostnameSpec(
    rawInput: string,
    options: ValidateHostnameOptions = {},
  ): HostnameValidationResult {
    const allowWildcard = options.allowWildcard ?? true;
    const allowSingleLabel = options.allowSingleLabel ?? true;
    const allowUnderscoreLabels = options.allowUnderscoreLabels ?? false;

    const trimmed = rawInput.trim().toLowerCase();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard: false,
        hasPunycode: false,
        error: 'RFC 1123 DNS hostname is required (for example api.example.com).',
      };
    }

    if (/[:/\s?#]/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard: false,
        hasPunycode: false,
        error: 'Hostname must not include scheme, port, path, or whitespace.',
      };
    }

    const strippedTrailing = trimmed.endsWith('.') ? trimmed.slice(0, -1) : trimmed;
    if (!strippedTrailing || strippedTrailing.length > 253) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard: false,
        hasPunycode: false,
        error: 'Hostname total length must be between 1 and 253 characters.',
      };
    }

    let isWildcard = false;
    let body = strippedTrailing;
    if (strippedTrailing.startsWith('*.')) {
      if (!allowWildcard) {
        return {
          valid: false,
          posture: 'invalid',
          labels: Object.freeze([]),
          labelDepth: 0,
          isWildcard: true,
          hasPunycode: false,
          error: 'Wildcard DNS hostnames (*.) are disabled by policy.',
        };
      }
      isWildcard = true;
      body = strippedTrailing.slice(2);
    } else if (strippedTrailing.includes('*')) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard: false,
        hasPunycode: false,
        error: 'Wildcard (*) is only permitted as the leftmost DNS label (*.example.com).',
      };
    }

    const labels = body.split('.');
    if (labels.some((lbl) => lbl.length === 0 || lbl.length > 63)) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard,
        hasPunycode: false,
        error: 'Each DNS label must be 1 to 63 characters with no empty dots.',
      };
    }

    if (isWildcard && labels.length < 2) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard: true,
        hasPunycode: false,
        error: 'Wildcard hostname must target at least a second-level domain (*.example.com).',
      };
    }

    if (!isWildcard && labels.length < 2 && !allowSingleLabel) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard: false,
        hasPunycode: false,
        error: 'Single-label hostnames are disallowed; enter a multi-label FQDN.',
      };
    }

    for (const lbl of labels) {
      const ok = STD_LABEL_RE.test(lbl) || (allowUnderscoreLabels && SRV_LABEL_RE.test(lbl));
      if (!ok) {
        return {
          valid: false,
          posture: 'invalid',
          labels: Object.freeze([]),
          labelDepth: 0,
          isWildcard,
          hasPunycode: false,
          error: `Invalid RFC 1123 DNS label "${lbl}".`,
        };
      }
    }

    const tld = labels[labels.length - 1] ?? '';
    if (NUMERIC_ONLY_RE.test(tld)) {
      return {
        valid: false,
        posture: 'invalid',
        labels: Object.freeze([]),
        labelDepth: 0,
        isWildcard,
        hasPunycode: false,
        error: 'Top-level DNS label cannot be all-numeric (IPv4 literals are not DNS hostnames).',
      };
    }

    const hasPunycode = labels.some((lbl) => lbl.startsWith('xn--'));
    const fullLabels = isWildcard ? ['*', ...labels] : labels;
    const normalizedHostname = fullLabels.join('.');

    let posture: HostnameSecurityPosture = 'fqdn-verified';
    if (hasPunycode) {
      posture = 'punycode-idn';
    } else if (isWildcard) {
      posture = 'wildcard-scope';
    } else if (labels.length === 1 || INTERNAL_TLDS.has(tld)) {
      posture = 'internal-local';
    }

    return {
      valid: true,
      posture,
      normalizedHostname,
      labels: Object.freeze(fullLabels),
      tld,
      labelDepth: fullLabels.length,
      isWildcard,
      hasPunycode,
    };
  }
</script>

<script lang="ts">
  import Globe from '@lucide/svelte/icons/globe';
  import { cn } from '../utils.js';

  export interface HostnameInputProps {
    value?: string | undefined;
    presets?: readonly HostnamePresetOption[] | undefined;
    allowWildcard?: boolean | undefined;
    allowSingleLabel?: boolean | undefined;
    allowUnderscoreLabels?: boolean | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((hostname: string, analysis: HostnameValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('api.gateway.example.com'),
    presets = DEFAULT_HOSTNAME_PRESETS,
    allowWildcard = true,
    allowSingleLabel = true,
    allowUnderscoreLabels = false,
    placeholder = 'api.gateway.example.com',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'RFC 1123 DNS hostname input',
    class: className = '',
    onchange,
  }: HostnameInputProps = $props();

  const opts = $derived({
    allowWildcard,
    allowSingleLabel,
    allowUnderscoreLabels,
  });
  const analysis = $derived(validateHostnameSpec(value, opts));

  function commitHostname(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = validateHostnameSpec(nextRaw, opts);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedHostname
        ? parsed.normalizedHostname
        : nextRaw;
    value = committed;
    onchange?.(committed, validateHostnameSpec(committed, opts));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="HostnameInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Globe
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-hostname-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitHostname((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitHostname(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-hostname-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'fqdn-verified' && 'bg-success/15 text-success',
        (analysis.posture === 'wildcard-scope' ||
          analysis.posture === 'internal-local') &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'punycode-idn' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'fqdn-verified'
        ? 'RFC 1123 FQDN'
        : analysis.posture === 'wildcard-scope'
          ? 'WILDCARD DNS'
          : analysis.posture === 'punycode-idn'
            ? 'IDN PUNYCODE'
            : analysis.posture === 'internal-local'
              ? 'INTERNAL DNS'
              : 'INVALID HOST'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-hostname-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedHostname === preset.hostname ||
              value === preset.hostname
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitHostname(preset.hostname, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-hostname-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      host={analysis.normalizedHostname} · depth={analysis.labelDepth} · tld=.{analysis.tld}{analysis.isWildcard ? ' · wildcard=on' : ''}{analysis.hasPunycode ? ' · punycode=xn--' : ''}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
