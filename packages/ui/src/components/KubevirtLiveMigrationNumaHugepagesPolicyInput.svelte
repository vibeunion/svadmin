<script module lang="ts">
  export type KubevirtLiveMigrationNumaHugepagesPosture =
    | 'tls-bandwidth-capped-autoconverge-numa-hugepages-hardened'
    | 'postcopy-disruption-or-high-migration-fanout-watch'
    | 'bridge-non-migratable-unbounded-nic-or-plaintext-tls-risk'
    | 'invalid';

  export interface KubevirtLiveMigrationPolicyPresetOption {
    readonly label: string;
    readonly kubevirtLiveMigrationPolicySpec: string;
  }

  export interface KubevirtLiveMigrationPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: KubevirtLiveMigrationNumaHugepagesPosture;
    readonly migrationPolicyProfile: string;
    readonly parallelMigrationsPerCluster: number;
    readonly parallelOutboundMigrationsPerNode: number;
    readonly bandwidthPerMigrationMiB: number;
    readonly completionTimeoutPerGiBSec: number;
    readonly allowAutoConverge: boolean;
    readonly allowPostCopy: boolean;
    readonly unprivilegedUserfaultfdEnabled: boolean;
    readonly numaGuestMappingPassthrough: boolean;
    readonly dedicatedCpuPlacement: boolean;
    readonly hugepagesPageSize: 'none' | '2Mi' | '1Gi';
    readonly podNetworkBinding: 'masquerade' | 'sriov-mdev' | 'bridge';
    readonly disableMigrationTls: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_KUBEVIRT_LIVE_MIGRATION_NUMA_HUGEPAGES_PRESETS: readonly KubevirtLiveMigrationPolicyPresetOption[] =
    [
      {
        label:
          'Hardened KubeVirt v1.5+ Live Migration (5/2 Fanout + 512MiB/s Cap + AutoConverge + NUMA 1Gi HugePages + TLS)',
        kubevirtLiveMigrationPolicySpec:
          'migrationPolicyProfile=kubevirt-ai-vgpu-prod; parallelMigrationsPerCluster=5; parallelOutboundMigrationsPerNode=2; bandwidthPerMigrationMiB=512; completionTimeoutPerGiBSec=150; allowAutoConverge=true; allowPostCopy=false; unprivilegedUserfaultfdEnabled=true; numaGuestMappingPassthrough=true; dedicatedCpuPlacement=true; hugepagesPageSize=1Gi; podNetworkBinding=masquerade; disableMigrationTls=false',
      },
      {
        label:
          'Post-Copy Enabled With Userfaultfd & High 12/4 Cluster Outbound Fanout Watch',
        kubevirtLiveMigrationPolicySpec:
          'migrationPolicyProfile=kubevirt-memheavy-drain; parallelMigrationsPerCluster=12; parallelOutboundMigrationsPerNode=4; bandwidthPerMigrationMiB=1024; completionTimeoutPerGiBSec=240; allowAutoConverge=true; allowPostCopy=true; unprivilegedUserfaultfdEnabled=true; numaGuestMappingPassthrough=false; dedicatedCpuPlacement=false; hugepagesPageSize=2Mi; podNetworkBinding=masquerade; disableMigrationTls=false',
      },
      {
        label:
          'Non-Migratable Bridge Network, Unlimited 0Mi NIC Bandwidth & Disabled Migration TLS Risk',
        kubevirtLiveMigrationPolicySpec:
          'migrationPolicyProfile=kubevirt-legacy-unsafe; parallelMigrationsPerCluster=20; parallelOutboundMigrationsPerNode=8; bandwidthPerMigrationMiB=0; completionTimeoutPerGiBSec=600; allowAutoConverge=false; allowPostCopy=false; unprivilegedUserfaultfdEnabled=false; numaGuestMappingPassthrough=false; dedicatedCpuPlacement=false; hugepagesPageSize=none; podNetworkBinding=bridge; disableMigrationTls=true',
      },
    ];

  export function inspectKubevirtLiveMigrationNumaHugepagesPolicySpec(
    raw: string | null | undefined,
  ): KubevirtLiveMigrationPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      migrationPolicyProfile = '',
    ): KubevirtLiveMigrationPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      migrationPolicyProfile,
      parallelMigrationsPerCluster: 5,
      parallelOutboundMigrationsPerNode: 2,
      bandwidthPerMigrationMiB: 512,
      completionTimeoutPerGiBSec: 150,
      allowAutoConverge: true,
      allowPostCopy: false,
      unprivilegedUserfaultfdEnabled: true,
      numaGuestMappingPassthrough: true,
      dedicatedCpuPlacement: true,
      hugepagesPageSize: '1Gi',
      podNetworkBinding: 'masquerade',
      disableMigrationTls: false,
      error,
    });

    if (!trimmed) {
      return invalidBase('CNCF KubeVirt v1.5+ live migration & NUMA policy specification is required.');
    }
    const lower = trimmed.toLowerCase();
    for (const tok of FORBIDDEN_TOKENS) {
      if (lower.includes(tok)) {
        return invalidBase(`Forbidden prototype-pollution token "${tok}" rejected.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const seg of trimmed.split(';')) {
      const part = seg.trim();
      if (!part) continue;
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed policy segment "${part}" (expected key=value).`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!k || !v) {
        return invalidBase(`Empty key or value in segment "${part}".`);
      }
      kv[k] = v;
    }

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const profile = kv['migrationPolicyProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase('migrationPolicyProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.');
    }

    const perCluster = Number(kv['parallelMigrationsPerCluster']);
    const perNode = Number(kv['parallelOutboundMigrationsPerNode']);
    if (
      !Number.isInteger(perCluster) ||
      perCluster < 1 ||
      perCluster > 64 ||
      !Number.isInteger(perNode) ||
      perNode < 1 ||
      perNode > 16 ||
      perNode > perCluster
    ) {
      return invalidBase(
        'parallelOutboundMigrationsPerNode (1..16) must not exceed parallelMigrationsPerCluster (1..64).',
        profile,
      );
    }

    const bwMiB = Number(kv['bandwidthPerMigrationMiB']);
    const timeoutSec = Number(kv['completionTimeoutPerGiBSec']);
    if (
      !Number.isInteger(bwMiB) ||
      bwMiB < 0 ||
      bwMiB > 102400 ||
      !Number.isInteger(timeoutSec) ||
      timeoutSec < 30 ||
      timeoutSec > 1800
    ) {
      return invalidBase(
        'bandwidthPerMigrationMiB (0..102400) and completionTimeoutPerGiBSec (30..1800) must be valid integers.',
        profile,
      );
    }

    const autoConv = parseBool('allowAutoConverge');
    const postCopy = parseBool('allowPostCopy');
    const uffd = parseBool('unprivilegedUserfaultfdEnabled');
    const numaPass = parseBool('numaGuestMappingPassthrough');
    const dedCpu = parseBool('dedicatedCpuPlacement');
    const disableTls = parseBool('disableMigrationTls');
    if (
      autoConv === null ||
      postCopy === null ||
      uffd === null ||
      numaPass === null ||
      dedCpu === null ||
      disableTls === null
    ) {
      return invalidBase('Boolean migration/NUMA flags must be explicit true|false.', profile);
    }

    const huge = kv['hugepagesPageSize'];
    if (huge !== 'none' && huge !== '2Mi' && huge !== '1Gi') {
      return invalidBase('hugepagesPageSize must be "none", "2Mi", or "1Gi".', profile);
    }

    const net = kv['podNetworkBinding'];
    if (net !== 'masquerade' && net !== 'sriov-mdev' && net !== 'bridge') {
      return invalidBase('podNetworkBinding must be "masquerade", "sriov-mdev", or "bridge".', profile);
    }

    if (postCopy && !uffd) {
      return invalidBase(
        'allowPostCopy=true requires unprivilegedUserfaultfdEnabled=true on target nodes.',
        profile,
      );
    }
    if (numaPass && (!dedCpu || huge === 'none')) {
      return invalidBase(
        'numaGuestMappingPassthrough=true requires dedicatedCpuPlacement=true and hugepagesPageSize (2Mi|1Gi).',
        profile,
      );
    }

    let posture: KubevirtLiveMigrationNumaHugepagesPosture =
      'tls-bandwidth-capped-autoconverge-numa-hugepages-hardened';
    if (net === 'bridge' || disableTls || bwMiB === 0) {
      posture = 'bridge-non-migratable-unbounded-nic-or-plaintext-tls-risk';
    } else if (postCopy || !autoConv || perNode > 2 || perCluster > 8) {
      posture = 'postcopy-disruption-or-high-migration-fanout-watch';
    }

    return {
      valid: true,
      posture,
      migrationPolicyProfile: profile,
      parallelMigrationsPerCluster: perCluster,
      parallelOutboundMigrationsPerNode: perNode,
      bandwidthPerMigrationMiB: bwMiB,
      completionTimeoutPerGiBSec: timeoutSec,
      allowAutoConverge: autoConv,
      allowPostCopy: postCopy,
      unprivilegedUserfaultfdEnabled: uffd,
      numaGuestMappingPassthrough: numaPass,
      dedicatedCpuPlacement: dedCpu,
      hugepagesPageSize: huge,
      podNetworkBinding: net,
      disableMigrationTls: disableTls,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KubevirtLiveMigrationNumaHugepagesPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KubevirtLiveMigrationPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          kubevirtLiveMigrationPolicySpec: string,
          analysis: KubevirtLiveMigrationPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_KUBEVIRT_SPEC =
    'migrationPolicyProfile=kubevirt-ai-vgpu-prod; parallelMigrationsPerCluster=5; parallelOutboundMigrationsPerNode=2; bandwidthPerMigrationMiB=512; completionTimeoutPerGiBSec=150; allowAutoConverge=true; allowPostCopy=false; unprivilegedUserfaultfdEnabled=true; numaGuestMappingPassthrough=true; dedicatedCpuPlacement=true; hugepagesPageSize=1Gi; podNetworkBinding=masquerade; disableMigrationTls=false';

  let {
    id,
    name,
    value = $bindable(DEFAULT_KUBEVIRT_SPEC),
    presets = DEFAULT_KUBEVIRT_LIVE_MIGRATION_NUMA_HUGEPAGES_PRESETS,
    placeholder = DEFAULT_KUBEVIRT_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: KubevirtLiveMigrationNumaHugepagesPolicyInputProps = $props();

  const analysis = $derived(inspectKubevirtLiveMigrationNumaHugepagesPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKubevirtLiveMigrationNumaHugepagesPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KubevirtLiveMigrationNumaHugepagesPosture): string {
    if (p === 'tls-bandwidth-capped-autoconverge-numa-hugepages-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'postcopy-disruption-or-high-migration-fanout-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KubevirtLiveMigrationNumaHugepagesPosture): string {
    if (p === 'tls-bandwidth-capped-autoconverge-numa-hugepages-hardened') {
      return 'KUBEVIRT MIGRATION HARDENED';
    }
    if (p === 'postcopy-disruption-or-high-migration-fanout-watch') {
      return 'POST-COPY / FANOUT WATCH';
    }
    if (p === 'bridge-non-migratable-unbounded-nic-or-plaintext-tls-risk') {
      return 'BRIDGE / 0MI NIC / TLS RISK';
    }
    return 'INVALID KUBEVIRT POLICY';
  }
</script>

<div
  class={cn('svadmin-kubevirt-migration-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KubevirtLiveMigrationNumaHugepagesPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kubevirt-migration-policy-input-field"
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
      data-testid="svadmin-kubevirt-migration-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF KubeVirt live migration presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.kubevirtLiveMigrationPolicySpec)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  {#if !analysis.valid && analysis.error}
    <p class="m-0 text-xs text-destructive" role="alert">{analysis.error}</p>
  {:else if analysis.valid}
    <p class="m-0 font-mono text-[11px] text-muted-foreground">
      policy={analysis.migrationPolicyProfile} · fanout={analysis.parallelMigrationsPerCluster}/{analysis.parallelOutboundMigrationsPerNode} · bw={analysis.bandwidthPerMigrationMiB}MiB/s · huge={analysis.hugepagesPageSize}
    </p>
  {/if}
</div>
