<script module lang="ts">
  export type SshKeyStrengthPosture =
    | 'modern-strong-key'
    | 'legacy-rsa-acceptable'
    | 'deprecated-weak-key'
    | 'invalid';

  export interface SshPublicKeyPresetOption {
    readonly label: string;
    readonly publicKey: string;
  }

  export interface SshPublicKeyInspectionResult {
    readonly valid: boolean;
    readonly posture: SshKeyStrengthPosture;
    readonly keyType?: string | undefined;
    readonly estimatedBits?: number | undefined;
    readonly comment?: string | undefined;
    readonly wireHeaderMatches: boolean;
    readonly error?: string | undefined;
  }

  // Deterministic RFC 4253 wire-format OpenSSH public key test specimens
  export const DEFAULT_SSH_PUBLIC_KEY_PRESETS: readonly SshPublicKeyPresetOption[] =
    [
      {
        label: 'Ed25519 Deploy Key',
        publicKey:
          'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIG5vcnRoLXN0YXItZGVwbG95LWtleS1zcGVjaW1lbi0wMQ== deploy@prod-cluster',
      },
      {
        label: 'FIDO2 Hardware SK',
        publicKey:
          'sk-ssh-ed25519@openssh.com AAAAGnNrLXNzaC1lZDI1NTE5QG9wZW5zc2guY29tAAAAIG5vcnRoLXN0YXItZmlkbzItaGFyZHdhcmUta2V5LTAxAAAABHNzaDo= yubikey@bastion',
      },
      {
        label: 'Deprecated SSH-DSS',
        publicKey:
          'ssh-dss AAAAB3NzaC1kc3MAAACBAJ1vcnRoLXN0YXItbGVnYWN5LWRzYS1zcGVjaW1lbi0wMQ== legacy@old-host',
      },
    ];

  const MODERN_KEY_BITS: Readonly<Record<string, number>> = {
    'ssh-ed25519': 256,
    'sk-ssh-ed25519@openssh.com': 256,
    'ecdsa-sha2-nistp256': 256,
    'sk-ecdsa-sha2-nistp256@openssh.com': 256,
    'ecdsa-sha2-nistp384': 384,
    'ecdsa-sha2-nistp521': 521,
  };

  function decodeBase64Bytes(b64: string): Uint8Array | null {
    if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(b64) || b64.length % 4 !== 0) {
      return null;
    }
    try {
      const bin =
        typeof atob === 'function'
          ? atob(b64)
          : Buffer.from(b64, 'base64').toString('binary');
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i) & 0xff;
      }
      return bytes;
    } catch {
      return null;
    }
  }

  function readUint32BE(buf: Uint8Array, offset: number): number | null {
    if (offset + 4 > buf.length) return null;
    return (
      (((buf[offset] ?? 0) << 24) |
        ((buf[offset + 1] ?? 0) << 16) |
        ((buf[offset + 2] ?? 0) << 8) |
        (buf[offset + 3] ?? 0)) >>>
      0
    );
  }

  export function inspectSshPublicKeySpec(
    rawInput: string,
  ): SshPublicKeyInspectionResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        wireHeaderMatches: false,
        error:
          'OpenSSH public key is required (e.g. ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... user@host).',
      };
    }

    const tokens = trimmed.split(/\s+/u);
    if (tokens.length < 2) {
      return {
        valid: false,
        posture: 'invalid',
        wireHeaderMatches: false,
        error: 'Expected "<key-type> <base64-wire-blob> [comment]".',
      };
    }

    const keyType = tokens[0] ?? '';
    const blobB64 = tokens[1] ?? '';
    const comment = tokens.length > 2 ? tokens.slice(2).join(' ') : undefined;

    const bytes = decodeBase64Bytes(blobB64);
    if (!bytes || bytes.length < 12) {
      return {
        valid: false,
        posture: 'invalid',
        keyType,
        wireHeaderMatches: false,
        error: 'Invalid RFC 4253 base64 public-key wire payload.',
      };
    }

    const algLen = readUint32BE(bytes, 0);
    if (algLen === null || algLen === 0 || 4 + algLen > bytes.length) {
      return {
        valid: false,
        posture: 'invalid',
        keyType,
        wireHeaderMatches: false,
        error: 'Corrupted RFC 4253 length-prefixed algorithm header.',
      };
    }

    let wireAlg = '';
    for (let i = 0; i < algLen; i += 1) {
      wireAlg += String.fromCharCode(bytes[4 + i] ?? 0);
    }
    const wireHeaderMatches = wireAlg === keyType;
    if (!wireHeaderMatches) {
      return {
        valid: false,
        posture: 'invalid',
        keyType,
        wireHeaderMatches: false,
        error: `Outer key type "${keyType}" mismatches wire header "${wireAlg}".`,
      };
    }

    if (keyType === 'ssh-dss') {
      return {
        valid: true,
        posture: 'deprecated-weak-key',
        keyType,
        estimatedBits: 1024,
        comment,
        wireHeaderMatches: true,
      };
    }

    const modernBits = MODERN_KEY_BITS[keyType];
    if (modernBits !== undefined) {
      return {
        valid: true,
        posture: 'modern-strong-key',
        keyType,
        estimatedBits: modernBits,
        comment,
        wireHeaderMatches: true,
      };
    }

    if (keyType === 'ssh-rsa') {
      let cursor = 4 + algLen;
      const eLen = readUint32BE(bytes, cursor);
      if (eLen === null || cursor + 4 + eLen > bytes.length) {
        return {
          valid: false,
          posture: 'invalid',
          keyType,
          wireHeaderMatches: true,
          error: 'Truncated RSA public exponent in wire payload.',
        };
      }
      cursor += 4 + eLen;
      const nLen = readUint32BE(bytes, cursor);
      if (nLen === null || cursor + 4 + nLen > bytes.length || nLen < 16) {
        return {
          valid: false,
          posture: 'invalid',
          keyType,
          wireHeaderMatches: true,
          error: 'Truncated RSA modulus in wire payload.',
        };
      }
      const leadByte = bytes[cursor + 4] ?? 0;
      const modulusBytes = leadByte === 0 ? nLen - 1 : nLen;
      const estimatedBits = modulusBytes * 8;
      return {
        valid: true,
        posture:
          estimatedBits < 2048
            ? 'deprecated-weak-key'
            : 'legacy-rsa-acceptable',
        keyType,
        estimatedBits,
        comment,
        wireHeaderMatches: true,
      };
    }

    return {
      valid: false,
      posture: 'invalid',
      keyType,
      wireHeaderMatches: true,
      error: `Unsupported OpenSSH key type "${keyType}".`,
    };
  }
</script>

<script lang="ts">
  import KeyRound from '@lucide/svelte/icons/key-round';
  import { cn } from '../utils.js';

  export interface SshPublicKeyInputProps {
    value?: string | undefined;
    presets?: readonly SshPublicKeyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((publicKey: string, analysis: SshPublicKeyInspectionResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIG5vcnRoLXN0YXItZGVwbG95LWtleS1zcGVjaW1lbi0wMQ== deploy@prod-cluster',
    ),
    presets = DEFAULT_SSH_PUBLIC_KEY_PRESETS,
    placeholder = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... user@host',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'OpenSSH public key input',
    class: className = '',
    onchange,
  }: SshPublicKeyInputProps = $props();

  const analysis = $derived(inspectSshPublicKeySpec(value));

  function commitKey(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, inspectSshPublicKeySpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="SshPublicKeyInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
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
        data-testid="svadmin-sshkey-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitKey((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-sshkey-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'modern-strong-key' &&
          'bg-success/15 text-success',
        analysis.posture === 'legacy-rsa-acceptable' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'deprecated-weak-key' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'modern-strong-key'
        ? 'MODERN STRONG'
        : analysis.posture === 'legacy-rsa-acceptable'
          ? 'LEGACY RSA'
          : analysis.posture === 'deprecated-weak-key'
            ? 'DEPRECATED WEAK'
            : 'INVALID SSH KEY'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-sshkey-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.publicKey
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitKey(preset.publicKey)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-sshkey-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      alg={analysis.keyType} · bits={analysis.estimatedBits} · wire={analysis.wireHeaderMatches ? 'verified' : 'mismatch'} · comment={analysis.comment ?? 'none'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
