<script module lang="ts">
  export type OtelTraceparentPosture =
    | 'sampled-valid-v00'
    | 'unsampled-or-future-version-watch'
    | 'zero-id-or-version-ff-risk'
    | 'invalid';

  export interface OtelTraceparentPresetOption {
    readonly label: string;
    readonly header: string;
  }

  export interface OtelTraceparentParseResult {
    readonly valid: boolean;
    readonly posture: OtelTraceparentPosture;
    readonly versionHex: string;
    readonly traceId: string;
    readonly parentId: string;
    readonly flagsHex: string;
    readonly sampled: boolean;
    readonly randomTraceIdFlag: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_OTEL_TRACEPARENT_PRESETS: readonly OtelTraceparentPresetOption[] =
    [
      {
        label: 'Sampled W3C v00 Trace',
        header: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
      },
      {
        label: 'Unsampled Trace Watch',
        header: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00',
      },
      {
        label: 'All-Zero ID / Version FF Risk',
        header: 'ff-00000000000000000000000000000000-00f067aa0ba902b7-01',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const TRACEPARENT_RE =
    /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})(?:-[0-9a-f-]+)?$/u;
  const ALL_ZERO_32 = '0'.repeat(32);
  const ALL_ZERO_16 = '0'.repeat(16);

  export function parseOtelTraceparentSpec(
    rawInput: string,
  ): OtelTraceparentParseResult {
    const trimmed = rawInput.trim().toLowerCase();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        versionHex: '',
        traceId: '',
        parentId: '',
        flagsHex: '',
        sampled: false,
        randomTraceIdFlag: false,
        error:
          'W3C traceparent header is required (e.g. 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 256) {
      return {
        valid: false,
        posture: 'invalid',
        versionHex: '',
        traceId: '',
        parentId: '',
        flagsHex: '',
        sampled: false,
        randomTraceIdFlag: false,
        error: 'Traceparent header contains illegal CRLF characters or exceeds 256 chars.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          versionHex: '',
          traceId: '',
          parentId: '',
          flagsHex: '',
          sampled: false,
          randomTraceIdFlag: false,
          error: `Unsafe prototype token "${bad}" rejected.`,
        };
      }
    }

    const match = TRACEPARENT_RE.exec(trimmed);
    if (!match || !match[1] || !match[2] || !match[3] || !match[4]) {
      return {
        valid: false,
        posture: 'invalid',
        versionHex: '',
        traceId: '',
        parentId: '',
        flagsHex: '',
        sampled: false,
        randomTraceIdFlag: false,
        error:
          'Malformed W3C traceparent format; expected <2-hex-ver>-<32-hex-trace-id>-<16-hex-parent-id>-<2-hex-flags>.',
      };
    }

    const versionHex = match[1];
    const traceId = match[2];
    const parentId = match[3];
    const flagsHex = match[4];
    const flagsByte = Number.parseInt(flagsHex, 16);
    const sampled = (flagsByte & 0x01) === 0x01;
    const randomTraceIdFlag = (flagsByte & 0x02) === 0x02;

    if (versionHex === '00' && trimmed.length !== 55) {
      return {
        valid: false,
        posture: 'invalid',
        versionHex,
        traceId,
        parentId,
        flagsHex,
        sampled,
        randomTraceIdFlag,
        error: 'Version 00 traceparent forbids trailing vendor fields beyond 55 characters.',
      };
    }

    if (
      versionHex === 'ff' ||
      traceId === ALL_ZERO_32 ||
      parentId === ALL_ZERO_16
    ) {
      return {
        valid: false,
        posture: 'zero-id-or-version-ff-risk',
        versionHex,
        traceId,
        parentId,
        flagsHex,
        sampled,
        randomTraceIdFlag,
        error:
          'W3C Trace Context forbids version ff, all-zero trace-id, or all-zero parent-id.',
      };
    }

    if (versionHex !== '00' || !sampled) {
      return {
        valid: true,
        posture: 'unsampled-or-future-version-watch',
        versionHex,
        traceId,
        parentId,
        flagsHex,
        sampled,
        randomTraceIdFlag,
      };
    }

    return {
      valid: true,
      posture: 'sampled-valid-v00',
      versionHex,
      traceId,
      parentId,
      flagsHex,
      sampled,
      randomTraceIdFlag,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OtelTraceparentInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OtelTraceparentPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((header: string, analysis: OtelTraceparentParseResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
    ),
    presets = DEFAULT_OTEL_TRACEPARENT_PRESETS,
    placeholder = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OtelTraceparentInputProps = $props();

  const analysis = $derived(parseOtelTraceparentSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, parseOtelTraceparentSpec(nextRaw));
  }

  function postureBadgeClass(p: OtelTraceparentPosture): string {
    if (p === 'sampled-valid-v00') return 'bg-success/15 text-success';
    if (p === 'unsampled-or-future-version-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OtelTraceparentPosture): string {
    if (p === 'sampled-valid-v00') return 'W3C V00 SAMPLED';
    if (p === 'unsampled-or-future-version-watch') {
      return 'UNSAMPLED / FUTURE VER';
    }
    if (p === 'zero-id-or-version-ff-risk') return 'ZERO-ID / VER FF RISK';
    return 'INVALID TRACEPARENT';
  }
</script>

<div
  class={cn('svadmin-otel-traceparent-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OtelTraceparentInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-traceparent-input-field"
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
      data-testid="svadmin-traceparent-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-traceparent-meta">
      {#if analysis.traceId}
        ver {analysis.versionHex} · trace {analysis.traceId.slice(0, 8)}… · span {analysis.parentId.slice(0, 8)}… · sampled {String(analysis.sampled)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-traceparent-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.header)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
