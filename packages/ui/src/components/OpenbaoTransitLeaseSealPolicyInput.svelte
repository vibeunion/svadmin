<script module lang="ts">
  export type OpenbaoTransitLeaseSealPosture =
    | 'kms-autounseal-pinned-failclosed-hardened'
    | 'transit-seal-or-wide-lease-watch'
    | 'manual-shamir-or-failopen-audit-risk'
    | 'invalid';

  export interface OpenbaoTransitLeaseSealPresetOption {
    readonly label: string;
    readonly openbaoSpec: string;
  }

  export interface OpenbaoTransitLeaseSealInspectResult {
    readonly valid: boolean;
    readonly posture: OpenbaoTransitLeaseSealPosture;
    readonly mountRealm: string;
    readonly sealMode: 'kms-hsm' | 'transit' | 'shamir';
    readonly keyRotationDays: number;
    readonly maxLeaseTtlHours: number;
    readonly minDecryptionVersionPinned: boolean;
    readonly auditDeviceFailClosed: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const VALID_SEAL_MODES = ['kms-hsm', 'transit', 'shamir'] as const;

  export const DEFAULT_OPENBAO_TRANSIT_LEASE_SEAL_PRESETS: readonly OpenbaoTransitLeaseSealPresetOption[] =
    [
      {
        label: 'Hardened KMS/HSM Auto-Unseal + 30d Rotation + Fail-Closed Audit',
        openbaoSpec:
          'mountRealm=transit/ledger-kek-prod; sealMode=kms-hsm; keyRotationDays=30; maxLeaseTtlHours=12; minDecryptionVersionPinned=true; auditDeviceFailClosed=true',
      },
      {
        label: 'Transit Seal & 72h Dynamic Lease TTL Watch',
        openbaoSpec:
          'mountRealm=transit/tenant-envelope-warm; sealMode=transit; keyRotationDays=90; maxLeaseTtlHours=72; minDecryptionVersionPinned=true; auditDeviceFailClosed=true',
      },
      {
        label: 'Manual Shamir Unseal, Unpinned Legacy Ciphertext & Fail-Open Audit Risk',
        openbaoSpec:
          'mountRealm=transit/legacy-shared-key; sealMode=shamir; keyRotationDays=365; maxLeaseTtlHours=720; minDecryptionVersionPinned=false; auditDeviceFailClosed=false',
      },
    ];

  export function inspectOpenbaoTransitLeaseSealPolicySpec(
    raw: string | null | undefined,
  ): OpenbaoTransitLeaseSealInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      mountRealm = '',
    ): OpenbaoTransitLeaseSealInspectResult => ({
      valid: false,
      posture: 'invalid',
      mountRealm,
      sealMode: 'kms-hsm',
      keyRotationDays: 0,
      maxLeaseTtlHours: 0,
      minDecryptionVersionPinned: true,
      auditDeviceFailClosed: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('OpenBao transit & seal policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('OpenBao transit & seal policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in OpenBao transit & seal policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed OpenBao directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,42}$/u.test(key) || !val) {
        return invalidBase(`Invalid OpenBao directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const mountRealm = kv['mountRealm'] ?? '';
    const sealRaw = kv['sealMode'] ?? '';
    const keyRotationDays = Number(kv['keyRotationDays'] ?? NaN);
    const maxLeaseTtlHours = Number(kv['maxLeaseTtlHours'] ?? NaN);
    const pinnedRaw = kv['minDecryptionVersionPinned'] ?? '';
    const auditRaw = kv['auditDeviceFailClosed'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._/-]{0,125}[a-z0-9])?$/u.test(mountRealm) ||
      !(VALID_SEAL_MODES as readonly string[]).includes(sealRaw) ||
      !Number.isInteger(keyRotationDays) ||
      keyRotationDays < 7 ||
      keyRotationDays > 365 ||
      !Number.isInteger(maxLeaseTtlHours) ||
      maxLeaseTtlHours < 1 ||
      maxLeaseTtlHours > 720 ||
      (pinnedRaw !== 'true' && pinnedRaw !== 'false') ||
      (auditRaw !== 'true' && auditRaw !== 'false')
    ) {
      return invalidBase(
        'OpenBao spec requires mountRealm, sealMode=kms-hsm|transit|shamir, keyRotationDays (7..365), maxLeaseTtlHours (1..720), minDecryptionVersionPinned=true|false, and auditDeviceFailClosed=true|false.',
        mountRealm,
      );
    }

    const sealMode = sealRaw as OpenbaoTransitLeaseSealInspectResult['sealMode'];
    const minDecryptionVersionPinned = pinnedRaw === 'true';
    const auditDeviceFailClosed = auditRaw === 'true';

    if (
      sealMode === 'shamir' ||
      !auditDeviceFailClosed ||
      !minDecryptionVersionPinned ||
      keyRotationDays > 180 ||
      maxLeaseTtlHours > 168
    ) {
      return {
        valid: true,
        posture: 'manual-shamir-or-failopen-audit-risk',
        mountRealm,
        sealMode,
        keyRotationDays,
        maxLeaseTtlHours,
        minDecryptionVersionPinned,
        auditDeviceFailClosed,
      };
    }

    if (
      sealMode === 'transit' ||
      keyRotationDays > 45 ||
      maxLeaseTtlHours > 24
    ) {
      return {
        valid: true,
        posture: 'transit-seal-or-wide-lease-watch',
        mountRealm,
        sealMode,
        keyRotationDays,
        maxLeaseTtlHours,
        minDecryptionVersionPinned,
        auditDeviceFailClosed,
      };
    }

    return {
      valid: true,
      posture: 'kms-autounseal-pinned-failclosed-hardened',
      mountRealm,
      sealMode,
      keyRotationDays,
      maxLeaseTtlHours,
      minDecryptionVersionPinned,
      auditDeviceFailClosed,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OpenbaoTransitLeaseSealPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenbaoTransitLeaseSealPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((openbaoSpec: string, analysis: OpenbaoTransitLeaseSealInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'mountRealm=transit/ledger-kek-prod; sealMode=kms-hsm; keyRotationDays=30; maxLeaseTtlHours=12; minDecryptionVersionPinned=true; auditDeviceFailClosed=true',
    ),
    presets = DEFAULT_OPENBAO_TRANSIT_LEASE_SEAL_PRESETS,
    placeholder = 'mountRealm=transit/ledger-kek-prod; sealMode=kms-hsm; keyRotationDays=30; maxLeaseTtlHours=12; minDecryptionVersionPinned=true; auditDeviceFailClosed=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OpenbaoTransitLeaseSealPolicyInputProps = $props();

  const analysis = $derived(inspectOpenbaoTransitLeaseSealPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOpenbaoTransitLeaseSealPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: OpenbaoTransitLeaseSealPosture): string {
    if (p === 'kms-autounseal-pinned-failclosed-hardened') return 'bg-success/15 text-success';
    if (p === 'transit-seal-or-wide-lease-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OpenbaoTransitLeaseSealPosture): string {
    if (p === 'kms-autounseal-pinned-failclosed-hardened') return 'OPENBAO KMS HARDENED';
    if (p === 'transit-seal-or-wide-lease-watch') return 'TRANSIT SEAL / LEASE WATCH';
    if (p === 'manual-shamir-or-failopen-audit-risk') return 'SHAMIR / FAIL-OPEN AUDIT RISK';
    return 'INVALID OPENBAO SPEC';
  }
</script>

<div
  class={cn('svadmin-openbao-transit-lease-seal-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OpenbaoTransitLeaseSealPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-openbao-transit-lease-seal-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-none transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-openbao-transit-lease-seal-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-openbao-transit-lease-seal-meta">
      {#if analysis.valid}
        {analysis.mountRealm} · seal={analysis.sealMode} · rotate={analysis.keyRotationDays}d · maxTtl={analysis.maxLeaseTtlHours}h · pinned={analysis.minDecryptionVersionPinned} · auditFailClosed={analysis.auditDeviceFailClosed}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-openbao-transit-lease-seal-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.openbaoSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
