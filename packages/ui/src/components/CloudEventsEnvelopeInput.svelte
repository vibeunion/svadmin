<script module lang="ts">
  export type CloudEventsEnvelopePosture =
    | 'cloudevents-v1-reverse-dns-hardened'
    | 'unversioned-type-or-relative-source-watch'
    | 'wildcard-type-or-legacy-v03-risk'
    | 'invalid';

  export interface CloudEventsEnvelopePresetOption {
    readonly label: string;
    readonly envelope: string;
  }

  export interface CloudEventsEnvelopeParseResult {
    readonly valid: boolean;
    readonly posture: CloudEventsEnvelopePosture;
    readonly specversion: string;
    readonly eventId: string;
    readonly source: string;
    readonly eventType: string;
    readonly datacontenttype: string;
    readonly hasReverseDnsType: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CLOUDEVENTS_ENVELOPE_PRESETS: readonly CloudEventsEnvelopePresetOption[] =
    [
      {
        label: 'CloudEvents v1.0 Reverse-DNS Hardened',
        envelope:
          'specversion=1.0; id=evt_01J9Z8K4M2; source=urn:svadmin:ledger:orders; type=com.svadmin.ledger.invoice.paid.v1; datacontenttype=application/json',
      },
      {
        label: 'Relative Source / Unversioned Type Watch',
        envelope:
          'specversion=1.0; id=evt_01J9Z8K4M3; source=/orders/worker; type=ledger.invoice',
      },
      {
        label: 'Legacy v0.3 / Wildcard Type Risk',
        envelope:
          'specversion=0.3; id=evt_legacy_99; source=urn:legacy:bus:orders; type=com.svadmin.*',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const REVERSE_DNS_VERSIONED_RE =
    /^[a-z][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*){2,}\.v[0-9]+$/u;
  const REVERSE_DNS_MIN_RE = /^[a-z][a-z0-9-]*(\.[a-z0-9_*][a-z0-9_-]*)+$/iu;

  export function parseCloudEventsEnvelopeSpec(
    rawInput: string,
  ): CloudEventsEnvelopeParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        specversion: '',
        eventId: '',
        source: '',
        eventType: '',
        datacontenttype: '',
        hasReverseDnsType: false,
        error:
          'CNCF CloudEvents envelope attributes are required (specversion, id, source, type).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        specversion: '',
        eventId: '',
        source: '',
        eventType: '',
        datacontenttype: '',
        hasReverseDnsType: false,
        error: 'CloudEvents envelope rejects CRLF header injection and >2,048 chars.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          specversion: '',
          eventId: '',
          source: '',
          eventType: '',
          datacontenttype: '',
          hasReverseDnsType: false,
          error: `Unsafe prototype token "${bad}" rejected in CloudEvents envelope.`,
        };
      }
    }

    const attrs = new Map<string, string>();
    const clauses = trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const clause of clauses) {
      const eqIdx = clause.indexOf('=');
      if (eqIdx <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          specversion: '',
          eventId: '',
          source: '',
          eventType: '',
          datacontenttype: '',
          hasReverseDnsType: false,
          error: `Malformed CloudEvents attribute "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eqIdx).trim().toLowerCase();
      const val = clause.slice(eqIdx + 1).trim();
      if (!/^[a-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          specversion: '',
          eventId: '',
          source: '',
          eventType: '',
          datacontenttype: '',
          hasReverseDnsType: false,
          error: `Invalid CloudEvents attribute name or empty value in "${clause}".`,
        };
      }
      attrs.set(key, val);
    }

    const specversion = attrs.get('specversion') ?? '';
    const eventId = attrs.get('id') ?? '';
    const source = attrs.get('source') ?? '';
    const eventType = attrs.get('type') ?? '';
    const datacontenttype = attrs.get('datacontenttype') ?? 'application/json';

    if (!specversion || !eventId || !source || !eventType) {
      return {
        valid: false,
        posture: 'invalid',
        specversion,
        eventId,
        source,
        eventType,
        datacontenttype,
        hasReverseDnsType: false,
        error:
          'CloudEvents requires all 4 context attributes: specversion, id, source, and type.',
      };
    }

    if (specversion !== '1.0' && specversion !== '0.3') {
      return {
        valid: false,
        posture: 'invalid',
        specversion,
        eventId,
        source,
        eventType,
        datacontenttype,
        hasReverseDnsType: false,
        error: `Unsupported CloudEvents specversion "${specversion}"; expected 1.0 (or legacy 0.3).`,
      };
    }

    if (
      !/^(?:urn:[a-z0-9][a-z0-9:-]*[^\s]*|\/[^\s]*|[a-z][a-z0-9+.-]*:\/\/[^\s]+)$/iu.test(
        source,
      )
    ) {
      return {
        valid: false,
        posture: 'invalid',
        specversion,
        eventId,
        source,
        eventType,
        datacontenttype,
        hasReverseDnsType: false,
        error: `Invalid CloudEvents URI-reference source "${source}".`,
      };
    }

    if (!REVERSE_DNS_MIN_RE.test(eventType)) {
      return {
        valid: false,
        posture: 'invalid',
        specversion,
        eventId,
        source,
        eventType,
        datacontenttype,
        hasReverseDnsType: false,
        error: `CloudEvents type "${eventType}" must be dot-namespaced (e.g. com.svadmin.domain.event.v1).`,
      };
    }

    const hasReverseDnsType = REVERSE_DNS_VERSIONED_RE.test(eventType);

    if (
      specversion !== '1.0' ||
      eventType.includes('*') ||
      source.toLowerCase().startsWith('urn:legacy:')
    ) {
      return {
        valid: true,
        posture: 'wildcard-type-or-legacy-v03-risk',
        specversion,
        eventId,
        source,
        eventType,
        datacontenttype,
        hasReverseDnsType,
      };
    }

    if (!hasReverseDnsType || source.startsWith('/')) {
      return {
        valid: true,
        posture: 'unversioned-type-or-relative-source-watch',
        specversion,
        eventId,
        source,
        eventType,
        datacontenttype,
        hasReverseDnsType,
      };
    }

    return {
      valid: true,
      posture: 'cloudevents-v1-reverse-dns-hardened',
      specversion,
      eventId,
      source,
      eventType,
      datacontenttype,
      hasReverseDnsType,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CloudEventsEnvelopeInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CloudEventsEnvelopePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((envelope: string, analysis: CloudEventsEnvelopeParseResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'specversion=1.0; id=evt_01J9Z8K4M2; source=urn:svadmin:ledger:orders; type=com.svadmin.ledger.invoice.paid.v1; datacontenttype=application/json',
    ),
    presets = DEFAULT_CLOUDEVENTS_ENVELOPE_PRESETS,
    placeholder = 'specversion=1.0; id=evt_01; source=urn:svadmin:bus:orders; type=com.svadmin.order.created.v1',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CloudEventsEnvelopeInputProps = $props();

  const analysis = $derived(parseCloudEventsEnvelopeSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, parseCloudEventsEnvelopeSpec(nextRaw));
  }

  function postureBadgeClass(p: CloudEventsEnvelopePosture): string {
    if (p === 'cloudevents-v1-reverse-dns-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unversioned-type-or-relative-source-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CloudEventsEnvelopePosture): string {
    if (p === 'cloudevents-v1-reverse-dns-hardened') return 'CLOUDEVENTS V1.0';
    if (p === 'unversioned-type-or-relative-source-watch') {
      return 'UNVERSIONED / REL SOURCE';
    }
    if (p === 'wildcard-type-or-legacy-v03-risk') {
      return 'WILDCARD / V0.3 RISK';
    }
    return 'INVALID CLOUDEVENTS';
  }
</script>

<div
  class={cn('svadmin-cloudevents-envelope-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CloudEventsEnvelopeInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cloudevents-input-field"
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
      data-testid="svadmin-cloudevents-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-cloudevents-meta">
      {#if analysis.valid}
        v{analysis.specversion} · id {analysis.eventId} · type {analysis.eventType} · versioned {String(analysis.hasReverseDnsType)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-cloudevents-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.envelope)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
