<script module lang="ts">
  export type DragonflyP2pOciModelPreheatPosture =
    | 'dragonfly-p2p-oci-seedpeer-digest-bounded-source-hardened'
    | 'elevated-backtosource-rate-or-small-piece-overhead-watch'
    | 'origin-registry-thundering-herd-or-unverified-digest-risk'
    | 'invalid';

  export interface DragonflyP2pPresetOption {
    readonly label: string;
    readonly dragonflySpec: string;
  }

  export interface DragonflyP2pInspectResult {
    readonly valid: boolean;
    readonly posture: DragonflyP2pOciModelPreheatPosture;
    readonly seedPeerClusterProfile: string;
    readonly pieceLengthMiB: number;
    readonly concurrentPeerPieceLimit: number;
    readonly parentLoadLimit: number;
    readonly backToSourceLimitPerSec: number;
    readonly verifyPieceBlake3Digest: boolean;
    readonly disablePlaintextHttpRegistryFallback: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_DRAGONFLY_P2P_OCI_MODEL_PREHEAT_PRESETS: readonly DragonflyP2pPresetOption[] =
    [
      {
        label: 'Hardened Dragonfly P2P (16 MiB Pieces + 12/s Back-to-Source Cap + BLAKE3 Digest + HTTPS Only)',
        dragonflySpec:
          'seedPeerClusterProfile=dfly-oci-safetensors-prod; pieceLengthMiB=16; concurrentPeerPieceLimit=16; parentLoadLimit=80; backToSourceLimitPerSec=12; verifyPieceBlake3Digest=true; disablePlaintextHttpRegistryFallback=true',
      },
      {
        label: 'Small 4 MiB Piece Metadata Overhead or Elevated 45/s Origin Pull Watch',
        dragonflySpec:
          'seedPeerClusterProfile=dfly-oci-nydus-stage; pieceLengthMiB=4; concurrentPeerPieceLimit=32; parentLoadLimit=220; backToSourceLimitPerSec=45; verifyPieceBlake3Digest=true; disablePlaintextHttpRegistryFallback=true',
      },
      {
        label: 'Origin OCI Thundering-Herd Meltdown & Unverified Piece Poisoning Risk',
        dragonflySpec:
          'seedPeerClusterProfile=dfly-oci-public-unsafe; pieceLengthMiB=4; concurrentPeerPieceLimit=96; parentLoadLimit=450; backToSourceLimitPerSec=160; verifyPieceBlake3Digest=false; disablePlaintextHttpRegistryFallback=false',
      },
    ];

  export function inspectDragonflyP2pOciModelPreheatPolicySpec(
    raw: string | null | undefined,
  ): DragonflyP2pInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      seedPeerClusterProfile = '',
    ): DragonflyP2pInspectResult => ({
      valid: false,
      posture: 'invalid',
      seedPeerClusterProfile,
      pieceLengthMiB: 16,
      concurrentPeerPieceLimit: 16,
      parentLoadLimit: 80,
      backToSourceLimitPerSec: 12,
      verifyPieceBlake3Digest: true,
      disablePlaintextHttpRegistryFallback: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Dragonfly P2P OCI model preheat policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Dragonfly policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Dragonfly policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Dragonfly directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid Dragonfly directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const seedPeerClusterProfile = kv['seedPeerClusterProfile'] ?? '';
    const pieceMiB = Number(kv['pieceLengthMiB'] ?? NaN);
    const peerPieces = Number(kv['concurrentPeerPieceLimit'] ?? NaN);
    const parentLoad = Number(kv['parentLoadLimit'] ?? NaN);
    const backSource = Number(kv['backToSourceLimitPerSec'] ?? NaN);
    const verifyRaw = kv['verifyPieceBlake3Digest'] ?? '';
    const noHttpRaw = kv['disablePlaintextHttpRegistryFallback'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(seedPeerClusterProfile) ||
      !Number.isInteger(pieceMiB) ||
      pieceMiB < 4 ||
      pieceMiB > 64 ||
      !Number.isInteger(peerPieces) ||
      peerPieces < 4 ||
      peerPieces > 128 ||
      !Number.isInteger(parentLoad) ||
      parentLoad < 10 ||
      parentLoad > 500 ||
      !Number.isInteger(backSource) ||
      backSource < 1 ||
      backSource > 200 ||
      (verifyRaw !== 'true' && verifyRaw !== 'false') ||
      (noHttpRaw !== 'true' && noHttpRaw !== 'false')
    ) {
      return invalidBase(
        'Dragonfly policy requires valid seedPeerClusterProfile, pieceLengthMiB [4..64], concurrentPeerPieceLimit [4..128], parentLoadLimit [10..500], backToSourceLimitPerSec [1..200], and boolean digest/HTTPS flags.',
        seedPeerClusterProfile,
      );
    }

    const verifyPieceBlake3Digest = verifyRaw === 'true';
    const disablePlaintextHttpRegistryFallback = noHttpRaw === 'true';

    if (
      !verifyPieceBlake3Digest ||
      !disablePlaintextHttpRegistryFallback ||
      backSource > 80 ||
      parentLoad > 350
    ) {
      return {
        valid: true,
        posture: 'origin-registry-thundering-herd-or-unverified-digest-risk',
        seedPeerClusterProfile,
        pieceLengthMiB: pieceMiB,
        concurrentPeerPieceLimit: peerPieces,
        parentLoadLimit: parentLoad,
        backToSourceLimitPerSec: backSource,
        verifyPieceBlake3Digest,
        disablePlaintextHttpRegistryFallback,
      };
    }

    if (backSource > 25 || pieceMiB < 8 || parentLoad > 180) {
      return {
        valid: true,
        posture: 'elevated-backtosource-rate-or-small-piece-overhead-watch',
        seedPeerClusterProfile,
        pieceLengthMiB: pieceMiB,
        concurrentPeerPieceLimit: peerPieces,
        parentLoadLimit: parentLoad,
        backToSourceLimitPerSec: backSource,
        verifyPieceBlake3Digest,
        disablePlaintextHttpRegistryFallback,
      };
    }

    return {
      valid: true,
      posture: 'dragonfly-p2p-oci-seedpeer-digest-bounded-source-hardened',
      seedPeerClusterProfile,
      pieceLengthMiB: pieceMiB,
      concurrentPeerPieceLimit: peerPieces,
      parentLoadLimit: parentLoad,
      backToSourceLimitPerSec: backSource,
      verifyPieceBlake3Digest,
      disablePlaintextHttpRegistryFallback,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface DragonflyP2pOciModelPreheatPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly DragonflyP2pPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((dragonflySpec: string, analysis: DragonflyP2pInspectResult) => void)
      | undefined;
  }

  const DEFAULT_DRAGONFLY_SPEC =
    'seedPeerClusterProfile=dfly-oci-safetensors-prod; pieceLengthMiB=16; concurrentPeerPieceLimit=16; parentLoadLimit=80; backToSourceLimitPerSec=12; verifyPieceBlake3Digest=true; disablePlaintextHttpRegistryFallback=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_DRAGONFLY_SPEC),
    presets = DEFAULT_DRAGONFLY_P2P_OCI_MODEL_PREHEAT_PRESETS,
    placeholder = DEFAULT_DRAGONFLY_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: DragonflyP2pOciModelPreheatPolicyInputProps = $props();

  const analysis = $derived(inspectDragonflyP2pOciModelPreheatPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectDragonflyP2pOciModelPreheatPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: DragonflyP2pOciModelPreheatPosture): string {
    if (p === 'dragonfly-p2p-oci-seedpeer-digest-bounded-source-hardened') return 'bg-success/15 text-success';
    if (p === 'elevated-backtosource-rate-or-small-piece-overhead-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: DragonflyP2pOciModelPreheatPosture): string {
    if (p === 'dragonfly-p2p-oci-seedpeer-digest-bounded-source-hardened') return 'DRAGONFLY P2P HARDENED';
    if (p === 'elevated-backtosource-rate-or-small-piece-overhead-watch') return 'ORIGIN PULL / PIECE WATCH';
    if (p === 'origin-registry-thundering-herd-or-unverified-digest-risk') return 'ORIGIN HERD / DIGEST RISK';
    return 'INVALID DRAGONFLY SPEC';
  }
</script>

<div
  class={cn('svadmin-dragonfly-p2p-oci-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="DragonflyP2pOciModelPreheatPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-dragonfly-p2p-oci-input-field"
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
      data-testid="svadmin-dragonfly-p2p-oci-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Dragonfly P2P OCI presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.dragonflySpec)}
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
      cluster={analysis.seedPeerClusterProfile} · piece={analysis.pieceLengthMiB}MiB · backToSource={analysis.backToSourceLimitPerSec}/s · parentLoad={analysis.parentLoadLimit}
    </p>
  {/if}
</div>
