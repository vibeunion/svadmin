<script module lang="ts">
  export type ValkeyMemoryEvictionLuaAclPosture =
    | 'lfu-bounded-replbuffer-lua-acl-cve2025-49844-hardened'
    | 'small-repl-buffer-low-defrag-threshold-or-ttl-eviction-watch'
    | 'noeviction-cache-unlimited-buffer-or-cve2025-49844-lua-risk'
    | 'invalid';

  export interface ValkeyMemoryEvictionPolicyPresetOption {
    readonly label: string;
    readonly valkeyMemoryEvictionPolicySpec: string;
  }

  export interface ValkeyMemoryEvictionPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: ValkeyMemoryEvictionLuaAclPosture;
    readonly clusterProfile: string;
    readonly maxmemoryPolicy: 'allkeys-lfu' | 'volatile-lfu' | 'allkeys-lru' | 'volatile-ttl' | 'noeviction';
    readonly activeDefragIgnoreMb: number;
    readonly activeDefragThresholdLowerPct: number;
    readonly replicaOutputBufferHardMb: number;
    readonly pubsubOutputBufferHardMb: number;
    readonly luaEvalScriptingDisabledForApps: boolean;
    readonly valkeyVersionCve202549844Patched: boolean;
    readonly tlsResp3Enforced: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_EVICTION_POLICIES = new Set([
    'allkeys-lfu',
    'volatile-lfu',
    'allkeys-lru',
    'volatile-ttl',
    'noeviction',
  ]);

  export const DEFAULT_VALKEY_MEMORY_EVICTION_LUA_ACL_PRESETS: readonly ValkeyMemoryEvictionPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Valkey v9.0.9 Cluster (allkeys-lfu + 128MB/10% Defrag + 1024MB Replica Buffer + -@scripting ACL + CVE-2025-49844 Patched)',
        valkeyMemoryEvictionPolicySpec:
          'clusterProfile=valkey9-session-cache-prod; maxmemoryPolicy=allkeys-lfu; activeDefragIgnoreMb=128; activeDefragThresholdLowerPct=10; replicaOutputBufferHardMb=1024; pubsubOutputBufferHardMb=64; luaEvalScriptingDisabledForApps=true; valkeyVersionCve202549844Patched=true; tlsResp3Enforced=true',
      },
      {
        label:
          '256MB Default Replica Buffer (Slot-Migration Resync Watch), 6% Defrag Threshold & volatile-ttl Policy',
        valkeyMemoryEvictionPolicySpec:
          'clusterProfile=valkey-feed-stage; maxmemoryPolicy=volatile-ttl; activeDefragIgnoreMb=64; activeDefragThresholdLowerPct=6; replicaOutputBufferHardMb=256; pubsubOutputBufferHardMb=32; luaEvalScriptingDisabledForApps=true; valkeyVersionCve202549844Patched=true; tlsResp3Enforced=true',
      },
      {
        label:
          'noeviction Cache Write-Stall, Unlimited (0MB) Replica Buffer OOM & Unpatched Lua EVAL CVE-2025-49844 Risk',
        valkeyMemoryEvictionPolicySpec:
          'clusterProfile=valkey-legacy-unsafe; maxmemoryPolicy=noeviction; activeDefragIgnoreMb=16; activeDefragThresholdLowerPct=2; replicaOutputBufferHardMb=0; pubsubOutputBufferHardMb=0; luaEvalScriptingDisabledForApps=false; valkeyVersionCve202549844Patched=false; tlsResp3Enforced=false',
      },
    ];

  export function inspectValkeyMemoryEvictionLuaAclPolicySpec(
    raw: string | null | undefined,
  ): ValkeyMemoryEvictionPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterProfile = '',
    ): ValkeyMemoryEvictionPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterProfile,
      maxmemoryPolicy: 'allkeys-lfu',
      activeDefragIgnoreMb: 128,
      activeDefragThresholdLowerPct: 10,
      replicaOutputBufferHardMb: 1024,
      pubsubOutputBufferHardMb: 64,
      luaEvalScriptingDisabledForApps: true,
      valkeyVersionCve202549844Patched: true,
      tlsResp3Enforced: true,
      error,
    });

    if (!trimmed) {
      return invalidBase('Valkey memory eviction, output-buffer & Lua ACL policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Valkey policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Valkey policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Valkey directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(key) || !val) {
        return invalidBase(`Invalid Valkey directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const clusterProfile = kv['clusterProfile'] ?? '';
    const evictionRaw = kv['maxmemoryPolicy'] ?? '';
    const activeDefragIgnoreMb = Number(kv['activeDefragIgnoreMb'] ?? NaN);
    const activeDefragThresholdLowerPct = Number(kv['activeDefragThresholdLowerPct'] ?? NaN);
    const replicaOutputBufferHardMb = Number(kv['replicaOutputBufferHardMb'] ?? NaN);
    const pubsubOutputBufferHardMb = Number(kv['pubsubOutputBufferHardMb'] ?? NaN);
    const luaDisabledRaw = kv['luaEvalScriptingDisabledForApps'] ?? '';
    const patchedRaw = kv['valkeyVersionCve202549844Patched'] ?? '';
    const tlsRaw = kv['tlsResp3Enforced'] ?? '';

    const boolsOk =
      (luaDisabledRaw === 'true' || luaDisabledRaw === 'false') &&
      (patchedRaw === 'true' || patchedRaw === 'false') &&
      (tlsRaw === 'true' || tlsRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(clusterProfile) ||
      !ALLOWED_EVICTION_POLICIES.has(evictionRaw) ||
      !Number.isInteger(activeDefragIgnoreMb) ||
      activeDefragIgnoreMb < 1 ||
      activeDefragIgnoreMb > 4096 ||
      !Number.isInteger(activeDefragThresholdLowerPct) ||
      activeDefragThresholdLowerPct < 1 ||
      activeDefragThresholdLowerPct > 100 ||
      !Number.isInteger(replicaOutputBufferHardMb) ||
      replicaOutputBufferHardMb < 0 ||
      replicaOutputBufferHardMb > 16384 ||
      !Number.isInteger(pubsubOutputBufferHardMb) ||
      pubsubOutputBufferHardMb < 0 ||
      pubsubOutputBufferHardMb > 4096 ||
      !boolsOk
    ) {
      return invalidBase(
        'Valkey policy requires valid clusterProfile, maxmemoryPolicy, activeDefragIgnoreMb [1..4096], activeDefragThresholdLowerPct [1..100], replicaOutputBufferHardMb [0..16384], pubsubOutputBufferHardMb [0..4096], and boolean ACL/TLS flags.',
        clusterProfile,
      );
    }

    const maxmemoryPolicy = evictionRaw as ValkeyMemoryEvictionPolicyInspectResult['maxmemoryPolicy'];
    const luaEvalScriptingDisabledForApps = luaDisabledRaw === 'true';
    const valkeyVersionCve202549844Patched = patchedRaw === 'true';
    const tlsResp3Enforced = tlsRaw === 'true';

    if (
      maxmemoryPolicy === 'noeviction' ||
      replicaOutputBufferHardMb === 0 ||
      pubsubOutputBufferHardMb === 0 ||
      activeDefragThresholdLowerPct < 5 ||
      (!valkeyVersionCve202549844Patched && !luaEvalScriptingDisabledForApps) ||
      !tlsResp3Enforced
    ) {
      return {
        valid: true,
        posture: 'noeviction-cache-unlimited-buffer-or-cve2025-49844-lua-risk',
        clusterProfile,
        maxmemoryPolicy,
        activeDefragIgnoreMb,
        activeDefragThresholdLowerPct,
        replicaOutputBufferHardMb,
        pubsubOutputBufferHardMb,
        luaEvalScriptingDisabledForApps,
        valkeyVersionCve202549844Patched,
        tlsResp3Enforced,
      };
    }

    if (
      replicaOutputBufferHardMb < 512 ||
      activeDefragIgnoreMb < 100 ||
      activeDefragThresholdLowerPct < 10 ||
      maxmemoryPolicy === 'volatile-ttl' ||
      !luaEvalScriptingDisabledForApps ||
      !valkeyVersionCve202549844Patched
    ) {
      return {
        valid: true,
        posture: 'small-repl-buffer-low-defrag-threshold-or-ttl-eviction-watch',
        clusterProfile,
        maxmemoryPolicy,
        activeDefragIgnoreMb,
        activeDefragThresholdLowerPct,
        replicaOutputBufferHardMb,
        pubsubOutputBufferHardMb,
        luaEvalScriptingDisabledForApps,
        valkeyVersionCve202549844Patched,
        tlsResp3Enforced,
      };
    }

    return {
      valid: true,
      posture: 'lfu-bounded-replbuffer-lua-acl-cve2025-49844-hardened',
      clusterProfile,
      maxmemoryPolicy,
      activeDefragIgnoreMb,
      activeDefragThresholdLowerPct,
      replicaOutputBufferHardMb,
      pubsubOutputBufferHardMb,
      luaEvalScriptingDisabledForApps,
      valkeyVersionCve202549844Patched,
      tlsResp3Enforced,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ValkeyMemoryEvictionLuaAclPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ValkeyMemoryEvictionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((valkeyMemoryEvictionPolicySpec: string, analysis: ValkeyMemoryEvictionPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_VALKEY_SPEC =
    'clusterProfile=valkey9-session-cache-prod; maxmemoryPolicy=allkeys-lfu; activeDefragIgnoreMb=128; activeDefragThresholdLowerPct=10; replicaOutputBufferHardMb=1024; pubsubOutputBufferHardMb=64; luaEvalScriptingDisabledForApps=true; valkeyVersionCve202549844Patched=true; tlsResp3Enforced=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_VALKEY_SPEC),
    presets = DEFAULT_VALKEY_MEMORY_EVICTION_LUA_ACL_PRESETS,
    placeholder = DEFAULT_VALKEY_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: ValkeyMemoryEvictionLuaAclPolicyInputProps = $props();

  const analysis = $derived(inspectValkeyMemoryEvictionLuaAclPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectValkeyMemoryEvictionLuaAclPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ValkeyMemoryEvictionLuaAclPosture): string {
    if (p === 'lfu-bounded-replbuffer-lua-acl-cve2025-49844-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'small-repl-buffer-low-defrag-threshold-or-ttl-eviction-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ValkeyMemoryEvictionLuaAclPosture): string {
    if (p === 'lfu-bounded-replbuffer-lua-acl-cve2025-49844-hardened') {
      return 'VALKEY LFU + ACL HARDENED';
    }
    if (p === 'small-repl-buffer-low-defrag-threshold-or-ttl-eviction-watch') {
      return 'BUFFER / DEFRAG WATCH';
    }
    if (p === 'noeviction-cache-unlimited-buffer-or-cve2025-49844-lua-risk') {
      return 'OOM / LUA RCE RISK';
    }
    return 'INVALID VALKEY POLICY';
  }
</script>

<div
  class={cn('svadmin-valkey-memory-eviction-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ValkeyMemoryEvictionLuaAclPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-valkey-memory-eviction-policy-input-field"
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
      data-testid="svadmin-valkey-memory-eviction-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Valkey memory and Lua ACL policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.valkeyMemoryEvictionPolicySpec)}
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
      cluster={analysis.clusterProfile} · policy={analysis.maxmemoryPolicy} · replBuf={analysis.replicaOutputBufferHardMb}MB · noLua={analysis.luaEvalScriptingDisabledForApps}
    </p>
  {/if}
</div>
