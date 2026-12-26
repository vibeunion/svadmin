<script module lang="ts">
  export type MimeSecurityPosture =
    | 'safe-structured'
    | 'wildcard-media'
    | 'active-content-risk'
    | 'invalid';

  export interface MimeTypePresetOption {
    readonly label: string;
    readonly mime: string;
  }

  export interface MimeTypeValidationResult {
    readonly valid: boolean;
    readonly posture: MimeSecurityPosture;
    readonly normalizedMime?: string | undefined;
    readonly primaryType?: string | undefined;
    readonly subtype?: string | undefined;
    readonly structuredSuffix?: string | undefined;
    readonly parameters: Readonly<Record<string, string>>;
    readonly error?: string | undefined;
  }

  export const DEFAULT_MIME_TYPE_PRESETS: readonly MimeTypePresetOption[] = [
    { label: 'JSON API', mime: 'application/vnd.api+json; charset=utf-8' },
    { label: 'SSE Stream', mime: 'text/event-stream' },
    { label: 'PDF Report', mime: 'application/pdf' },
    { label: 'Image Wildcard', mime: 'image/*' },
    { label: 'SVG Active Risk', mime: 'image/svg+xml' },
  ];

  // RFC 6838 Section 4.2 restricted-name grammar (1..127 chars).
  const RFC6838_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]{0,126}$/u;
  const PARAM_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9!#$&^_.-]{0,63}$/u;
  const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

  const STANDARD_PRIMARY_TYPES = new Set([
    'application',
    'audio',
    'font',
    'haptics',
    'image',
    'message',
    'model',
    'multipart',
    'text',
    'video',
  ]);

  const ACTIVE_CONTENT_MIMES = new Set([
    'text/html',
    'application/xhtml+xml',
    'image/svg+xml',
    'text/javascript',
    'application/javascript',
    'application/x-javascript',
    'application/wasm',
    'application/x-msdownload',
    'application/x-sh',
  ]);

  export function parseMimeTypeSpec(rawInput: string): MimeTypeValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        parameters: Object.freeze({}),
        error: 'RFC 6838 MIME media type is required (for example application/json).',
      };
    }
    if (trimmed.length > 256 || /[\r\n\0]/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        parameters: Object.freeze({}),
        error: 'MIME media type exceeds 256 characters or contains control characters.',
      };
    }

    const segments = trimmed.split(';');
    const essenceRaw = (segments[0] ?? '').trim();
    const slashParts = essenceRaw.split('/');
    if (slashParts.length !== 2) {
      return {
        valid: false,
        posture: 'invalid',
        parameters: Object.freeze({}),
        error: `Expected "type/subtype" media-type syntax: "${rawInput}".`,
      };
    }

    const primaryType = (slashParts[0] ?? '').trim().toLowerCase();
    const subtype = (slashParts[1] ?? '').trim().toLowerCase();

    const isAllWildcard = primaryType === '*' && subtype === '*';
    const isSubtypeWildcard =
      STANDARD_PRIMARY_TYPES.has(primaryType) && subtype === '*';

    if (!isAllWildcard && !isSubtypeWildcard) {
      if (
        !STANDARD_PRIMARY_TYPES.has(primaryType) ||
        !RFC6838_NAME_RE.test(subtype)
      ) {
        return {
          valid: false,
          posture: 'invalid',
          parameters: Object.freeze({}),
          error: `Invalid RFC 6838 media type or subtype: "${essenceRaw}".`,
        };
      }
    }

    const paramsRecord: Record<string, string> = Object.create(null) as Record<
      string,
      string
    >;
    const formattedParams: string[] = [];

    for (let i = 1; i < segments.length; i += 1) {
      const seg = (segments[i] ?? '').trim();
      if (!seg) continue;
      const eqIdx = seg.indexOf('=');
      if (eqIdx <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          parameters: Object.freeze({}),
          error: `Malformed MIME parameter "${seg}" (expected key=value).`,
        };
      }
      const key = seg.slice(0, eqIdx).trim().toLowerCase();
      let val = seg.slice(eqIdx + 1).trim();
      if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) {
        val = val.slice(1, -1);
      }
      if (!PARAM_KEY_RE.test(key) || FORBIDDEN_KEYS.has(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          parameters: Object.freeze({}),
          error: `Invalid MIME parameter name or empty value: "${seg}".`,
        };
      }
      paramsRecord[key] = val;
      formattedParams.push(`${key}=${val}`);
    }

    const plusIdx = subtype.lastIndexOf('+');
    const structuredSuffix =
      plusIdx > 0 && plusIdx < subtype.length - 1
        ? subtype.slice(plusIdx + 1)
        : undefined;

    const essence = `${primaryType}/${subtype}`;
    const normalizedMime =
      formattedParams.length > 0
        ? `${essence}; ${formattedParams.join('; ')}`
        : essence;

    let posture: MimeSecurityPosture = 'safe-structured';
    if (isAllWildcard || ACTIVE_CONTENT_MIMES.has(essence)) {
      posture = 'active-content-risk';
    } else if (isSubtypeWildcard) {
      posture = 'wildcard-media';
    }

    return {
      valid: true,
      posture,
      normalizedMime,
      primaryType,
      subtype,
      structuredSuffix,
      parameters: Object.freeze({ ...paramsRecord }),
    };
  }
</script>

<script lang="ts">
  import FileType from '@lucide/svelte/icons/file-type';
  import { cn } from '../utils.js';

  export interface MimeTypeInputProps {
    value?: string | undefined;
    presets?: readonly MimeTypePresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((mime: string, analysis: MimeTypeValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('application/json'),
    presets = DEFAULT_MIME_TYPE_PRESETS,
    placeholder = 'application/json; charset=utf-8',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'RFC 6838 MIME media type input',
    class: className = '',
    onchange,
  }: MimeTypeInputProps = $props();

  const analysis = $derived(parseMimeTypeSpec(value));

  function commitMime(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = parseMimeTypeSpec(nextRaw);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedMime
        ? parsed.normalizedMime
        : nextRaw;
    value = committed;
    onchange?.(committed, parseMimeTypeSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="MimeTypeInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <FileType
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
        data-testid="svadmin-mime-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitMime((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitMime(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-mime-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'safe-structured' && 'bg-success/15 text-success',
        analysis.posture === 'wildcard-media' && 'bg-warning/15 text-warning',
        (analysis.posture === 'active-content-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'safe-structured'
        ? 'RFC 6838 SAFE'
        : analysis.posture === 'wildcard-media'
          ? 'WILDCARD MEDIA'
          : analysis.posture === 'active-content-risk'
            ? 'ACTIVE CONTENT RISK'
            : 'INVALID MIME'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-mime-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedMime === preset.mime || value === preset.mime
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitMime(preset.mime, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-mime-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      type={analysis.primaryType} · subtype={analysis.subtype}{analysis.structuredSuffix ? ` · +${analysis.structuredSuffix}` : ''} · params={Object.keys(analysis.parameters).length}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
