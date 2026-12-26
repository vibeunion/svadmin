<script module lang="ts">
  export type S3ObjectUriPosture =
    | 'scoped-prefix-uri'
    | 'bucket-root-unscoped-watch'
    | 'wildcard-or-public-prefix-risk'
    | 'invalid';

  export interface S3ObjectUriPresetOption {
    readonly label: string;
    readonly uri: string;
  }

  export interface S3ObjectUriParseResult {
    readonly valid: boolean;
    readonly posture: S3ObjectUriPosture;
    readonly scheme?: 's3' | 'gs' | 'az' | undefined;
    readonly bucket?: string | undefined;
    readonly objectKey: string;
    readonly depth: number;
    readonly hasWildcard: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_S3_OBJECT_URI_PRESETS: readonly S3ObjectUriPresetOption[] =
    [
      {
        label: 'Scoped Parquet Prefix',
        uri: 's3://corp-lakehouse-prod/warehouse/orders/dt=2026-12-26/',
      },
      {
        label: 'Bucket Root Watch',
        uri: 'gs://analytics-archive-eu/',
      },
      {
        label: 'Wildcard Public Risk',
        uri: 's3://public-exports-bucket/dumps/*',
      },
    ];

  const BUCKET_RE = /^[a-z0-9](?:[a-z0-9.-]{1,61}[a-z0-9])$/u;
  const IPV4_BUCKET_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/u;
  const FORBIDDEN_SEGMENTS = new Set([
    '..',
    '.',
    '__proto__',
    'constructor',
    'prototype',
  ]);

  export function parseS3ObjectUriSpec(rawInput: string): S3ObjectUriParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed || /\s/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        objectKey: '',
        depth: 0,
        hasWildcard: false,
        error:
          'Cloud object URI is required without whitespace (s3://bucket/prefix/key, gs://bucket/key, or az://container/blob).',
      };
    }

    const schemeMatch = /^(s3|gs|az):\/\/(.*)$/u.exec(trimmed);
    if (!schemeMatch || !schemeMatch[1] || schemeMatch[2] === undefined) {
      return {
        valid: false,
        posture: 'invalid',
        objectKey: '',
        depth: 0,
        hasWildcard: false,
        error: 'URI must begin with "s3://", "gs://", or "az://".',
      };
    }

    const scheme = schemeMatch[1] as 's3' | 'gs' | 'az';
    const rest = schemeMatch[2];
    const slashIdx = rest.indexOf('/');
    const bucket = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
    const rawKey = slashIdx === -1 ? '' : rest.slice(slashIdx + 1);

    if (
      !BUCKET_RE.test(bucket) ||
      bucket.includes('..') ||
      IPV4_BUCKET_RE.test(bucket)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        objectKey: rawKey,
        depth: 0,
        hasWildcard: false,
        error: `Invalid bucket/container name "${bucket}" (must be 3..63 lowercase DNS characters, non-IPv4, without "..").`,
      };
    }

    if (rawKey.includes('?') || rawKey.includes('#') || rawKey.includes('\\')) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        bucket,
        objectKey: rawKey,
        depth: 0,
        hasWildcard: false,
        error: 'Object URI key must not contain query strings, fragments, or backslashes.',
      };
    }

    const segments = rawKey.split('/').filter((s) => s.length > 0);
    for (const seg of segments) {
      if (FORBIDDEN_SEGMENTS.has(seg)) {
        return {
          valid: false,
          posture: 'invalid',
          scheme,
          bucket,
          objectKey: rawKey,
          depth: segments.length,
          hasWildcard: false,
          error: `Unsafe traversal or prototype segment "${seg}" rejected in object key.`,
        };
      }
    }

    const hasWildcard = rawKey.includes('*');
    const isPublicBucket =
      bucket.startsWith('public-') || bucket.endsWith('-public');

    let posture: S3ObjectUriPosture = 'scoped-prefix-uri';
    if (hasWildcard || isPublicBucket) {
      posture = 'wildcard-or-public-prefix-risk';
    } else if (segments.length === 0) {
      posture = 'bucket-root-unscoped-watch';
    }

    return {
      valid: true,
      posture,
      scheme,
      bucket,
      objectKey: rawKey,
      depth: segments.length,
      hasWildcard,
    };
  }
</script>

<script lang="ts">
  import HardDrive from '@lucide/svelte/icons/hard-drive';
  import { cn } from '../utils.js';

  export interface S3ObjectUriInputProps {
    value?: string | undefined;
    presets?: readonly S3ObjectUriPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((uri: string, analysis: S3ObjectUriParseResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      's3://corp-lakehouse-prod/warehouse/orders/dt=2026-12-26/',
    ),
    presets = DEFAULT_S3_OBJECT_URI_PRESETS,
    placeholder = 's3://bucket-name/prefix/object.parquet',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Cloud object storage URI input',
    class: className = '',
    onchange,
  }: S3ObjectUriInputProps = $props();

  const analysis = $derived(parseS3ObjectUriSpec(value));

  function commitUri(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, parseS3ObjectUriSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="S3ObjectUriInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <HardDrive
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
        data-testid="svadmin-s3uri-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitUri((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-s3uri-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'scoped-prefix-uri' &&
          'bg-success/15 text-success',
        analysis.posture === 'bucket-root-unscoped-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'wildcard-or-public-prefix-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'scoped-prefix-uri'
        ? 'SCOPED PREFIX'
        : analysis.posture === 'bucket-root-unscoped-watch'
          ? 'BUCKET ROOT'
          : analysis.posture === 'wildcard-or-public-prefix-risk'
            ? 'WILDCARD / PUBLIC RISK'
            : 'INVALID OBJECT URI'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-s3uri-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.uri
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitUri(preset.uri)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-s3uri-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      scheme={analysis.scheme} · bucket={analysis.bucket} · depth={analysis.depth} · wildcard={analysis.hasWildcard ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
