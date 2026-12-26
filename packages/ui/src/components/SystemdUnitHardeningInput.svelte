<script module lang="ts">
  export type SystemdUnitHardeningPosture =
    | 'strict-sandbox-no-new-privs-hardened'
    | 'partial-sandbox-missing-protect-watch'
    | 'root-or-cap-sys-admin-escape-risk'
    | 'invalid';

  export interface SystemdUnitHardeningPresetOption {
    readonly label: string;
    readonly directives: string;
  }

  export interface SystemdUnitHardeningInspectResult {
    readonly valid: boolean;
    readonly posture: SystemdUnitHardeningPosture;
    readonly directiveCount: number;
    readonly noNewPrivileges: boolean;
    readonly protectSystemStrict: boolean;
    readonly privateTmp: boolean;
    readonly hasDangerousPrivilege: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_SYSTEMD_UNIT_HARDENING_PRESETS: readonly SystemdUnitHardeningPresetOption[] =
    [
      {
        label: 'Strict Sandboxed Service Unit',
        directives:
          'User=svadmin; NoNewPrivileges=yes; ProtectSystem=strict; ProtectHome=yes; PrivateTmp=yes; CapabilityBoundingSet=',
      },
      {
        label: 'Partial Sandbox Missing PrivateTmp Watch',
        directives: 'User=svadmin; NoNewPrivileges=yes; ProtectSystem=full',
      },
      {
        label: 'Root + CAP_SYS_ADMIN Escape Risk',
        directives:
          'User=root; NoNewPrivileges=no; CapabilityBoundingSet=CAP_SYS_ADMIN CAP_NET_ADMIN',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const DANGEROUS_CAPS = ['CAP_SYS_ADMIN', 'CAP_SYS_PTRACE', 'CAP_SYS_MODULE', 'CAP_DAC_OVERRIDE'];

  export function inspectSystemdUnitHardeningSpec(
    rawInput: string,
  ): SystemdUnitHardeningInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: 0,
        noNewPrivileges: false,
        protectSystemStrict: false,
        privateTmp: false,
        hasDangerousPrivilege: false,
        error:
          'systemd [Service] sandboxing directives are required (e.g. NoNewPrivileges=yes; ProtectSystem=strict; PrivateTmp=yes).',
      };
    }

    if (trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: 0,
        noNewPrivileges: false,
        protectSystemStrict: false,
        privateTmp: false,
        hasDangerousPrivilege: false,
        error: 'systemd directive specification exceeds 2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          directiveCount: 0,
          noNewPrivileges: false,
          protectSystemStrict: false,
          privateTmp: false,
          hasDangerousPrivilege: false,
          error: `Unsafe prototype token "${bad}" rejected in systemd unit directives.`,
        };
      }
    }

    const entries = trimmed
      .split(/[;\n]+/u)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('#'));

    if (entries.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: 0,
        noNewPrivileges: false,
        protectSystemStrict: false,
        privateTmp: false,
        hasDangerousPrivilege: false,
        error: 'At least one systemd Key=Value directive is required.',
      };
    }

    const kv = new Map<string, string>();
    for (const entry of entries) {
      const eq = entry.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          directiveCount: 0,
          noNewPrivileges: false,
          protectSystemStrict: false,
          privateTmp: false,
          hasDangerousPrivilege: false,
          error: `Malformed systemd directive "${entry}"; expected DirectiveName=Value.`,
        };
      }
      const key = entry.slice(0, eq).trim();
      const val = entry.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,63}$/u.test(key)) {
        return {
          valid: false,
          posture: 'invalid',
          directiveCount: 0,
          noNewPrivileges: false,
          protectSystemStrict: false,
          privateTmp: false,
          hasDangerousPrivilege: false,
          error: `Invalid systemd directive identifier "${key}".`,
        };
      }
      kv.set(key, val);
    }

    const truthy = (v: string | undefined): boolean =>
      v !== undefined && /^(?:yes|true|1|on)$/iu.test(v);
    const falsy = (v: string | undefined): boolean =>
      v !== undefined && /^(?:no|false|0|off)$/iu.test(v);

    const userVal = (kv.get('User') ?? '').toLowerCase();
    const nnpVal = kv.get('NoNewPrivileges');
    const protectSys = (kv.get('ProtectSystem') ?? '').toLowerCase();
    const privateTmp = truthy(kv.get('PrivateTmp'));
    const protectHome =
      truthy(kv.get('ProtectHome')) ||
      (kv.get('ProtectHome') ?? '').toLowerCase() === 'read-only';
    const capSet = (kv.get('CapabilityBoundingSet') ?? '').toUpperCase();
    const noNewPrivileges = truthy(nnpVal);
    const protectSystemStrict = protectSys === 'strict' || protectSys === 'full';

    const hasDangerousCap = DANGEROUS_CAPS.some((c) => capSet.includes(c));
    const hasDangerousPrivilege =
      userVal === 'root' ||
      userVal === '0' ||
      falsy(nnpVal) ||
      hasDangerousCap ||
      truthy(kv.get('AmbientCapabilities'));

    if (hasDangerousPrivilege) {
      return {
        valid: true,
        posture: 'root-or-cap-sys-admin-escape-risk',
        directiveCount: kv.size,
        noNewPrivileges,
        protectSystemStrict,
        privateTmp,
        hasDangerousPrivilege: true,
      };
    }

    if (!noNewPrivileges || !protectSystemStrict || !privateTmp || !protectHome) {
      return {
        valid: true,
        posture: 'partial-sandbox-missing-protect-watch',
        directiveCount: kv.size,
        noNewPrivileges,
        protectSystemStrict,
        privateTmp,
        hasDangerousPrivilege: false,
      };
    }

    return {
      valid: true,
      posture: 'strict-sandbox-no-new-privs-hardened',
      directiveCount: kv.size,
      noNewPrivileges,
      protectSystemStrict,
      privateTmp,
      hasDangerousPrivilege: false,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SystemdUnitHardeningInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SystemdUnitHardeningPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          directives: string,
          analysis: SystemdUnitHardeningInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'User=svadmin; NoNewPrivileges=yes; ProtectSystem=strict; ProtectHome=yes; PrivateTmp=yes; CapabilityBoundingSet=',
    ),
    presets = DEFAULT_SYSTEMD_UNIT_HARDENING_PRESETS,
    placeholder = 'User=svadmin; NoNewPrivileges=yes; ProtectSystem=strict; ProtectHome=yes; PrivateTmp=yes',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: SystemdUnitHardeningInputProps = $props();

  const analysis = $derived(inspectSystemdUnitHardeningSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectSystemdUnitHardeningSpec(nextRaw));
  }

  function postureBadgeClass(p: SystemdUnitHardeningPosture): string {
    if (p === 'strict-sandbox-no-new-privs-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'partial-sandbox-missing-protect-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SystemdUnitHardeningPosture): string {
    if (p === 'strict-sandbox-no-new-privs-hardened') {
      return 'SYSTEMD STRICT SANDBOX';
    }
    if (p === 'partial-sandbox-missing-protect-watch') {
      return 'PARTIAL SANDBOX WATCH';
    }
    if (p === 'root-or-cap-sys-admin-escape-risk') {
      return 'ROOT / CAP_SYS_ADMIN RISK';
    }
    return 'INVALID SYSTEMD UNIT';
  }
</script>

<div
  class={cn('svadmin-systemd-unit-hardening-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SystemdUnitHardeningInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-systemd-input-field"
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
      data-testid="svadmin-systemd-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-systemd-meta">
      {#if analysis.valid}
        directives {analysis.directiveCount} · noNewPrivs {String(analysis.noNewPrivileges)} · protectSystem {String(analysis.protectSystemStrict)} · privateTmp {String(analysis.privateTmp)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-systemd-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.directives)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
