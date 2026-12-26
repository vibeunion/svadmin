<script module lang="ts">
  export type HttpHeaderSecurityPosture =
    | 'compliant'
    | 'sensitive-masked'
    | 'hop-by-hop-warning'
    | 'invalid';

  export interface HttpHeaderEntry {
    readonly name: string;
    readonly value: string;
  }

  export interface HttpHeaderPresetOption {
    readonly label: string;
    readonly name: string;
    readonly value: string;
  }

  export interface HttpHeaderValidationResult {
    readonly valid: boolean;
    readonly posture: HttpHeaderSecurityPosture;
    readonly entryCount: number;
    readonly sensitiveHeaders: readonly string[];
    readonly hopByHopHeaders: readonly string[];
    readonly duplicateHeaders: readonly string[];
    readonly invalidHeaders: readonly string[];
    readonly normalizedMap: Readonly<Record<string, string>>;
    readonly error?: string | undefined;
  }

  export const DEFAULT_HTTP_HEADER_PRESETS: readonly HttpHeaderPresetOption[] = [
    {
      label: 'JSON Content',
      name: 'Content-Type',
      value: 'application/json',
    },
    {
      label: 'Trace Context',
      name: 'traceparent',
      value: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
    },
    {
      label: 'Idempotency',
      name: 'Idempotency-Key',
      value: 'req-2026-ledger-001',
    },
    {
      label: 'Bearer Auth',
      name: 'Authorization',
      value: 'Bearer sk_live_redacted_token',
    },
  ];

  // RFC 9110 Section 5.1 tchar token grammar for HTTP field names.
  const RFC9110_HEADER_NAME_RE = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/u;
  const CRLF_INJECTION_RE = /[\r\n\0]/u;

  const HOP_BY_HOP_HEADER_SET = new Set<string>([
    'connection',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
  ]);

  const SENSITIVE_HEADER_RE =
    /^(?:authorization|proxy-authorization|cookie|set-cookie|x-api-key|api-key|x-auth-token|x-csrf-token)$/iu;

  export function isSensitiveHttpHeaderName(headerName: string): boolean {
    const trimmed = headerName.trim();
    return (
      SENSITIVE_HEADER_RE.test(trimmed) ||
      /(?:secret|token|apikey|api-key|password|signature)/iu.test(trimmed)
    );
  }

  export function validateHttpHeadersList(
    entries: readonly HttpHeaderEntry[],
  ): HttpHeaderValidationResult {
    const sensitiveHeaders: string[] = [];
    const hopByHopHeaders: string[] = [];
    const duplicateHeaders: string[] = [];
    const invalidHeaders: string[] = [];
    const seenLower = new Set<string>();
    const normalizedRecord: Record<string, string> = Object.create(null) as Record<
      string,
      string
    >;
    let activeCount = 0;

    for (const entry of entries) {
      const rawName = entry.name.trim();
      const rawValue = entry.value;
      if (!rawName && !rawValue.trim()) {
        continue;
      }
      activeCount += 1;

      if (
        !rawName ||
        rawName.length > 128 ||
        !RFC9110_HEADER_NAME_RE.test(rawName) ||
        CRLF_INJECTION_RE.test(rawValue)
      ) {
        invalidHeaders.push(rawName || '(empty-name)');
        continue;
      }

      const lower = rawName.toLowerCase();
      if (
        lower === '__proto__' ||
        lower === 'constructor' ||
        lower === 'prototype'
      ) {
        invalidHeaders.push(rawName);
        continue;
      }

      if (seenLower.has(lower)) {
        if (!duplicateHeaders.includes(lower)) {
          duplicateHeaders.push(lower);
        }
      } else {
        seenLower.add(lower);
      }

      if (HOP_BY_HOP_HEADER_SET.has(lower) && !hopByHopHeaders.includes(lower)) {
        hopByHopHeaders.push(lower);
      }
      if (
        isSensitiveHttpHeaderName(rawName) &&
        !sensitiveHeaders.includes(lower)
      ) {
        sensitiveHeaders.push(lower);
      }

      normalizedRecord[rawName] = rawValue.trim();
    }

    if (invalidHeaders.length > 0) {
      return {
        valid: false,
        posture: 'invalid',
        entryCount: activeCount,
        sensitiveHeaders,
        hopByHopHeaders,
        duplicateHeaders,
        invalidHeaders,
        normalizedMap: Object.freeze({ ...normalizedRecord }),
        error: `Invalid RFC 9110 HTTP header token or CRLF injection detected: ${invalidHeaders.join(', ')}.`,
      };
    }

    if (duplicateHeaders.length > 0) {
      return {
        valid: false,
        posture: 'invalid',
        entryCount: activeCount,
        sensitiveHeaders,
        hopByHopHeaders,
        duplicateHeaders,
        invalidHeaders,
        normalizedMap: Object.freeze({ ...normalizedRecord }),
        error: `Duplicate case-insensitive HTTP header names: ${duplicateHeaders.join(', ')}.`,
      };
    }

    const posture: HttpHeaderSecurityPosture =
      hopByHopHeaders.length > 0
        ? 'hop-by-hop-warning'
        : sensitiveHeaders.length > 0
          ? 'sensitive-masked'
          : 'compliant';

    return {
      valid: true,
      posture,
      entryCount: activeCount,
      sensitiveHeaders,
      hopByHopHeaders,
      duplicateHeaders,
      invalidHeaders,
      normalizedMap: Object.freeze({ ...normalizedRecord }),
    };
  }

  export function validateHttpHeadersMap(
    headers: Readonly<Record<string, string>>,
  ): HttpHeaderValidationResult {
    const entries: HttpHeaderEntry[] = Object.entries(headers).map(
      ([name, value]) => ({
        name,
        value: typeof value === 'string' ? value : String(value ?? ''),
      }),
    );
    return validateHttpHeadersList(entries);
  }
</script>

<script lang="ts">
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Network from '@lucide/svelte/icons/network';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { cn } from '../utils.js';

  export interface HttpHeaderInputProps {
    value?: readonly HttpHeaderEntry[] | undefined;
    presets?: readonly HttpHeaderPresetOption[] | undefined;
    maskSensitiveValues?: boolean | undefined;
    maxHeaders?: number | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          entries: readonly HttpHeaderEntry[],
          validation: HttpHeaderValidationResult,
        ) => void)
      | undefined;
  }

  let {
    value = $bindable<readonly HttpHeaderEntry[]>([
      { name: 'Content-Type', value: 'application/json' },
    ]),
    presets = DEFAULT_HTTP_HEADER_PRESETS,
    maskSensitiveValues = true,
    maxHeaders = 24,
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'HTTP request and webhook headers editor',
    class: className = '',
    onchange,
  }: HttpHeaderInputProps = $props();

  let revealedIndices = $state<Record<number, boolean>>({});

  const validation = $derived(validateHttpHeadersList(value));

  function commitEntries(nextEntries: readonly HttpHeaderEntry[]): void {
    if (disabled || readonly) return;
    value = nextEntries;
    onchange?.(nextEntries, validateHttpHeadersList(nextEntries));
  }

  function updateRow(
    index: number,
    patch: Partial<HttpHeaderEntry>,
  ): void {
    const next = value.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item,
    );
    commitEntries(next);
  }

  function addRow(preset?: HttpHeaderPresetOption): void {
    if (value.length >= maxHeaders) return;
    const nextRow: HttpHeaderEntry = preset
      ? { name: preset.name, value: preset.value }
      : { name: '', value: '' };
    commitEntries([...value, nextRow]);
  }

  function removeRow(index: number): void {
    const next = value.filter((_, idx) => idx !== index);
    commitEntries(next);
  }

  function toggleReveal(index: number): void {
    revealedIndices = {
      ...revealedIndices,
      [index]: !revealedIndices[index],
    };
  }
</script>

<div
  {id}
  role="group"
  aria-label={ariaLabel}
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="HttpHeaderInput"
  data-valid={validation.valid ? 'true' : 'false'}
  data-posture={validation.posture}
>
  {#if name}
    <input
      type="hidden"
      {name}
      value={JSON.stringify(validation.normalizedMap)}
      {required}
    />
  {/if}

  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Network class="size-3.5 text-muted-foreground" aria-hidden="true" />
      <span class="font-mono" data-testid="svadmin-http-header-count">
        {validation.entryCount} / {maxHeaders} headers
      </span>
    </div>

    <span
      data-testid="svadmin-http-header-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.posture === 'compliant' && 'bg-success/15 text-success',
        validation.posture === 'sensitive-masked' &&
          'bg-primary/15 text-primary',
        validation.posture === 'hop-by-hop-warning' &&
          'bg-warning/15 text-warning',
        validation.posture === 'invalid' &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {validation.posture === 'compliant'
        ? 'RFC 9110 COMPLIANT'
        : validation.posture === 'sensitive-masked'
          ? 'CREDENTIAL MASKED'
          : validation.posture === 'hop-by-hop-warning'
            ? 'HOP-BY-HOP HEADER'
            : 'INVALID HEADER'}
    </span>
  </div>

  <div class="flex flex-col gap-1.5">
    {#each value as row, idx (idx)}
      {@const rowSensitive =
        maskSensitiveValues && isSensitiveHttpHeaderName(row.name)}
      {@const rowRevealed = Boolean(revealedIndices[idx])}
      <div
        class="flex flex-wrap items-center gap-1.5"
        data-testid="svadmin-http-header-row-{idx}"
      >
        <input
          type="text"
          value={row.name}
          placeholder="Header-Name"
          {disabled}
          {readonly}
          aria-label="HTTP header name {idx + 1}"
          data-testid="svadmin-http-header-name-{idx}"
          class="svadmin-input h-8 min-w-36 flex-1 rounded-[2px] px-2.5 font-mono text-xs text-foreground"
          oninput={(e) =>
            updateRow(idx, { name: (e.currentTarget as HTMLInputElement).value })}
        />
        <input
          type={rowSensitive && !rowRevealed ? 'password' : 'text'}
          value={row.value}
          placeholder="Header value"
          {disabled}
          {readonly}
          aria-label="HTTP header value {idx + 1}"
          data-testid="svadmin-http-header-value-{idx}"
          class="svadmin-input h-8 min-w-44 flex-[1.6] rounded-[2px] px-2.5 font-mono text-xs text-foreground"
          oninput={(e) =>
            updateRow(idx, {
              value: (e.currentTarget as HTMLInputElement).value,
            })}
        />

        {#if rowSensitive}
          <button
            type="button"
            aria-label={rowRevealed
              ? `Mask header value ${idx + 1}`
              : `Reveal header value ${idx + 1}`}
            data-testid="svadmin-http-header-mask-toggle-{idx}"
            class="inline-flex size-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
            onclick={() => toggleReveal(idx)}
          >
            {#if rowRevealed}
              <EyeOff class="size-3.5" aria-hidden="true" />
            {:else}
              <Eye class="size-3.5" aria-hidden="true" />
            {/if}
          </button>
        {/if}

        {#if !readonly}
          <button
            type="button"
            {disabled}
            aria-label="Remove HTTP header {idx + 1}"
            data-testid="svadmin-http-header-remove-{idx}"
            class="inline-flex size-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
            onclick={() => removeRow(idx)}
          >
            <Trash2 class="size-3.5" aria-hidden="true" />
          </button>
        {/if}
      </div>
    {/each}
  </div>

  {#if !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={disabled || value.length >= maxHeaders}
        data-testid="svadmin-http-header-add"
        class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
        onclick={() => addRow()}
      >
        <Plus class="size-3.5" aria-hidden="true" />
        Add Header
      </button>

      {#each presets as preset (preset.label)}
        <button
          type="button"
          disabled={disabled || value.length >= maxHeaders}
          data-testid="svadmin-http-header-preset-{preset.label}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border border-border bg-muted/40 px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          onclick={() => addRow(preset)}
        >
          + {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-http-header-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      {validation.entryCount} valid header(s) · Sensitive: {validation.sensitiveHeaders.length} · Hop-by-hop: {validation.hopByHopHeaders.length}
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
