<script module lang="ts">
  export type UrnBlastRadiusTier =
    | 'exact'
    | 'scoped'
    | 'wildcard-critical'
    | 'invalid';

  export interface UrnResourcePresetOption {
    readonly label: string;
    readonly urn: string;
  }

  export interface UrnResourceValidationResult {
    readonly valid: boolean;
    readonly blastRadius: UrnBlastRadiusTier;
    readonly scheme?: 'urn' | undefined;
    readonly namespace?: string | undefined;
    readonly service?: string | undefined;
    readonly region?: string | undefined;
    readonly tenant?: string | undefined;
    readonly resourcePath?: string | undefined;
    readonly wildcardCount: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_URN_RESOURCE_PRESETS: readonly UrnResourcePresetOption[] = [
    {
      label: 'Exact Secret',
      urn: 'urn:enterprise:kms:ap-east-1:tenant-prod:key/ledger-signing-v2',
    },
    {
      label: 'Scoped Prefix',
      urn: 'urn:enterprise:storage:eu-central-1:tenant-prod:bucket/audit-logs/*',
    },
    {
      label: 'Tenant-Wide Wildcard',
      urn: 'urn:enterprise:iam:*:tenant-prod:*',
    },
  ];

  // RFC 8141 NID: 2..32 chars starting/ending alphanumeric, hyphens inside.
  const RFC8141_NID_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,30}[A-Za-z0-9]$/u;
  const URN_SEGMENT_RE = /^[A-Za-z0-9._/*=-]*$/u;

  export function parseUrnResourceIdentifier(
    rawInput: string,
  ): UrnResourceValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        blastRadius: 'invalid',
        wildcardCount: 0,
        error:
          'URN resource identifier is required (format: urn:<namespace>:<service>:<region>:<tenant>:<resource>).',
      };
    }
    if (trimmed.length > 512 || /\s/u.test(trimmed)) {
      return {
        valid: false,
        blastRadius: 'invalid',
        wildcardCount: 0,
        error: 'URN exceeds 512 characters or contains illegal whitespace.',
      };
    }

    const parts = trimmed.split(':');
    if (parts.length < 6 || parts[0]?.toLowerCase() !== 'urn') {
      return {
        valid: false,
        blastRadius: 'invalid',
        wildcardCount: 0,
        error:
          'Expected 6-segment enterprise IAM URN: urn:<namespace>:<service>:<region>:<tenant>:<resource>.',
      };
    }

    const namespace = parts[1] ?? '';
    const service = parts[2] ?? '';
    const region = parts[3] ?? '';
    const tenant = parts[4] ?? '';
    const resourcePath = parts.slice(5).join(':');

    if (!RFC8141_NID_RE.test(namespace)) {
      return {
        valid: false,
        blastRadius: 'invalid',
        wildcardCount: 0,
        error: `Invalid RFC 8141 URN namespace identifier (NID): "${namespace}".`,
      };
    }

    if (
      !service ||
      !resourcePath ||
      !URN_SEGMENT_RE.test(service) ||
      !URN_SEGMENT_RE.test(region) ||
      !URN_SEGMENT_RE.test(tenant) ||
      !URN_SEGMENT_RE.test(resourcePath)
    ) {
      return {
        valid: false,
        blastRadius: 'invalid',
        wildcardCount: 0,
        error:
          'URN service and resource segments must be non-empty and contain only safe URI/wildcard characters.',
      };
    }

    const wildcardMatches = trimmed.match(/\*/gu);
    const wildcardCount = wildcardMatches ? wildcardMatches.length : 0;

    let blastRadius: UrnBlastRadiusTier = 'exact';
    if (wildcardCount > 0) {
      const criticalWildcard =
        service.includes('*') ||
        tenant === '*' ||
        tenant === '' ||
        resourcePath === '*' ||
        (region === '*' && resourcePath.endsWith('*'));
      blastRadius = criticalWildcard ? 'wildcard-critical' : 'scoped';
    }

    return {
      valid: true,
      blastRadius,
      scheme: 'urn',
      namespace: namespace.toLowerCase(),
      service,
      region,
      tenant,
      resourcePath,
      wildcardCount,
    };
  }
</script>

<script lang="ts">
  import KeyRound from '@lucide/svelte/icons/key-round';
  import { cn } from '../utils.js';

  export interface UrnResourceInputProps {
    value?: string | undefined;
    presets?: readonly UrnResourcePresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((urn: string, analysis: UrnResourceValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'urn:enterprise:kms:ap-east-1:tenant-prod:key/ledger-signing-v2',
    ),
    presets = DEFAULT_URN_RESOURCE_PRESETS,
    placeholder = 'urn:enterprise:service:region:tenant:resource/id',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Cloud-neutral IAM URN resource identifier input',
    class: className = '',
    onchange,
  }: UrnResourceInputProps = $props();

  const analysis = $derived(parseUrnResourceIdentifier(value));

  function commitUrn(nextUrn: string): void {
    if (disabled || readonly) return;
    value = nextUrn;
    onchange?.(nextUrn, parseUrnResourceIdentifier(nextUrn));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="UrnResourceInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-blast-radius={analysis.blastRadius}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <KeyRound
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
        data-testid="svadmin-urn-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitUrn((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-urn-blast-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.blastRadius === 'exact' && 'bg-success/15 text-success',
        analysis.blastRadius === 'scoped' && 'bg-warning/15 text-warning',
        (analysis.blastRadius === 'wildcard-critical' ||
          analysis.blastRadius === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.blastRadius === 'exact'
        ? 'EXACT RESOURCE'
        : analysis.blastRadius === 'scoped'
          ? 'SCOPED WILDCARD'
          : analysis.blastRadius === 'wildcard-critical'
            ? 'CRITICAL WILDCARD'
            : 'INVALID URN'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-urn-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.urn
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitUrn(preset.urn)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-urn-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      ns={analysis.namespace} · svc={analysis.service} · region={analysis.region || '(global)'} · tenant={analysis.tenant || '(shared)'} · res={analysis.resourcePath} · wildcards={analysis.wildcardCount}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
