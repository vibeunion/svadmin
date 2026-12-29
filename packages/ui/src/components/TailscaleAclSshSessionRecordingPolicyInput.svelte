<script module lang="ts">
  export type TailscaleAclSshPosture =
    | 'tailscale-ssh-check-failclosed-recorder-hardened'
    | 'long-check-window-or-accept-mode-watch'
    | 'failopen-unrecorded-or-unverified-root-ssh-risk'
    | 'invalid';

  export interface TailscaleAclSshPresetOption {
    readonly label: string;
    readonly tailscaleSpec: string;
  }

  export interface TailscaleAclSshInspectResult {
    readonly valid: boolean;
    readonly posture: TailscaleAclSshPosture;
    readonly tailnetRuleName: string;
    readonly sshAction: 'check' | 'accept';
    readonly checkPeriodMinutes: number;
    readonly recorderFailureMode: 'fail_closed' | 'fail_open';
    readonly requireDevicePostureTag: boolean;
    readonly allowRootPrincipal: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ACTIONS = new Set(['check', 'accept']);
  const ALLOWED_RECORDER_MODES = new Set(['fail_closed', 'fail_open']);

  export const DEFAULT_TAILSCALE_ACL_SSH_SESSION_RECORDING_PRESETS: readonly TailscaleAclSshPresetOption[] =
    [
      {
        label: 'Hardened Tailscale SSH (Check 120m + Fail-Closed Recorder + Device Posture Tag + Non-Root)',
        tailscaleSpec:
          'tailnetRuleName=prod-sre-bastion-ssh; sshAction=check; checkPeriodMinutes=120; recorderFailureMode=fail_closed; requireDevicePostureTag=true; allowRootPrincipal=false',
      },
      {
        label: 'Accept Mode & 720m Check Window Watch',
        tailscaleSpec:
          'tailnetRuleName=staging-dev-ssh; sshAction=accept; checkPeriodMinutes=720; recorderFailureMode=fail_closed; requireDevicePostureTag=true; allowRootPrincipal=false',
      },
      {
        label: 'Fail-Open Unrecorded Root SSH Bypass Risk',
        tailscaleSpec:
          'tailnetRuleName=legacy-unrecorded-root-ssh; sshAction=accept; checkPeriodMinutes=1440; recorderFailureMode=fail_open; requireDevicePostureTag=false; allowRootPrincipal=true',
      },
    ];

  export function inspectTailscaleAclSshSessionRecordingPolicySpec(
    raw: string | null | undefined,
  ): TailscaleAclSshInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      tailnetRuleName = '',
    ): TailscaleAclSshInspectResult => ({
      valid: false,
      posture: 'invalid',
      tailnetRuleName,
      sshAction: 'check',
      checkPeriodMinutes: 120,
      recorderFailureMode: 'fail_closed',
      requireDevicePostureTag: true,
      allowRootPrincipal: false,
      error,
    });
    if (!trimmed) {
      return invalidBase('Tailscale ACL SSH & session-recording policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Tailscale ACL SSH policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Tailscale SSH policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Tailscale directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid Tailscale directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const tailnetRuleName = kv['tailnetRuleName'] ?? '';
    const sshActionRaw = kv['sshAction'] ?? '';
    const checkPeriodMinutes = Number(kv['checkPeriodMinutes'] ?? NaN);
    const recorderModeRaw = kv['recorderFailureMode'] ?? '';
    const postureTagRaw = kv['requireDevicePostureTag'] ?? '';
    const rootRaw = kv['allowRootPrincipal'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(tailnetRuleName) ||
      !ALLOWED_ACTIONS.has(sshActionRaw) ||
      !Number.isInteger(checkPeriodMinutes) ||
      checkPeriodMinutes < 15 ||
      checkPeriodMinutes > 1440 ||
      !ALLOWED_RECORDER_MODES.has(recorderModeRaw) ||
      (postureTagRaw !== 'true' && postureTagRaw !== 'false') ||
      (rootRaw !== 'true' && rootRaw !== 'false')
    ) {
      return invalidBase(
        'Tailscale spec requires tailnetRuleName, sshAction=check|accept, checkPeriodMinutes (15..1440), recorderFailureMode=fail_closed|fail_open, requireDevicePostureTag=true|false, and allowRootPrincipal=true|false.',
        tailnetRuleName,
      );
    }

    const sshAction = sshActionRaw as 'check' | 'accept';
    const recorderFailureMode = recorderModeRaw as 'fail_closed' | 'fail_open';
    const requireDevicePostureTag = postureTagRaw === 'true';
    const allowRootPrincipal = rootRaw === 'true';

    if (
      recorderFailureMode === 'fail_open' ||
      !requireDevicePostureTag ||
      (allowRootPrincipal && sshAction === 'accept')
    ) {
      return {
        valid: true,
        posture: 'failopen-unrecorded-or-unverified-root-ssh-risk',
        tailnetRuleName,
        sshAction,
        checkPeriodMinutes,
        recorderFailureMode,
        requireDevicePostureTag,
        allowRootPrincipal,
      };
    }

    if (sshAction === 'accept' || checkPeriodMinutes > 240 || allowRootPrincipal) {
      return {
        valid: true,
        posture: 'long-check-window-or-accept-mode-watch',
        tailnetRuleName,
        sshAction,
        checkPeriodMinutes,
        recorderFailureMode,
        requireDevicePostureTag,
        allowRootPrincipal,
      };
    }

    return {
      valid: true,
      posture: 'tailscale-ssh-check-failclosed-recorder-hardened',
      tailnetRuleName,
      sshAction,
      checkPeriodMinutes,
      recorderFailureMode,
      requireDevicePostureTag,
      allowRootPrincipal,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface TailscaleAclSshSessionRecordingPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly TailscaleAclSshPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((tailscaleSpec: string, analysis: TailscaleAclSshInspectResult) => void)
      | undefined;
  }

  const DEFAULT_TAILSCALE_SPEC =
    'tailnetRuleName=prod-sre-bastion-ssh; sshAction=check; checkPeriodMinutes=120; recorderFailureMode=fail_closed; requireDevicePostureTag=true; allowRootPrincipal=false';

  let {
    id,
    name,
    value = $bindable(DEFAULT_TAILSCALE_SPEC),
    presets = DEFAULT_TAILSCALE_ACL_SSH_SESSION_RECORDING_PRESETS,
    placeholder = DEFAULT_TAILSCALE_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: TailscaleAclSshSessionRecordingPolicyInputProps = $props();

  const analysis = $derived(inspectTailscaleAclSshSessionRecordingPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectTailscaleAclSshSessionRecordingPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: TailscaleAclSshPosture): string {
    if (p === 'tailscale-ssh-check-failclosed-recorder-hardened') return 'bg-success/15 text-success';
    if (p === 'long-check-window-or-accept-mode-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: TailscaleAclSshPosture): string {
    if (p === 'tailscale-ssh-check-failclosed-recorder-hardened') return 'TAILSCALE SSH HARDENED';
    if (p === 'long-check-window-or-accept-mode-watch') return 'SSH WINDOW / ACCEPT WATCH';
    if (p === 'failopen-unrecorded-or-unverified-root-ssh-risk') return 'FAIL-OPEN / ROOT SSH RISK';
    return 'INVALID TAILSCALE SPEC';
  }
</script>

<div
  class={cn('svadmin-tailscale-acl-ssh-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="TailscaleAclSshSessionRecordingPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-tailscale-acl-ssh-input-field"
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
      data-testid="svadmin-tailscale-acl-ssh-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-tailscale-acl-ssh-meta">
      {#if analysis.valid}
        {analysis.tailnetRuleName} · act={analysis.sshAction} · period={analysis.checkPeriodMinutes}m · rec={analysis.recorderFailureMode} · postureTag={analysis.requireDevicePostureTag} · root={analysis.allowRootPrincipal}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-tailscale-acl-ssh-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.tailscaleSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
