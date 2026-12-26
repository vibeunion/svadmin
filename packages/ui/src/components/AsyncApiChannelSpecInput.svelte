<script module lang="ts">
  export type AsyncApiChannelSpecPosture =
    | 'asyncapi-v3-schema-pinned-hardened'
    | 'unversioned-payload-or-amqp-default-watch'
    | 'wildcard-address-or-legacy-v2-risk'
    | 'invalid';

  export interface AsyncApiChannelPresetOption {
    readonly label: string;
    readonly spec: string;
  }

  export interface AsyncApiChannelParseResult {
    readonly valid: boolean;
    readonly posture: AsyncApiChannelSpecPosture;
    readonly asyncapiVersion: string;
    readonly address: string;
    readonly action: 'send' | 'receive' | '';
    readonly binding: string;
    readonly schemaId: string;
    readonly hasVersionedSchema: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ASYNCAPI_CHANNEL_SPEC_PRESETS: readonly AsyncApiChannelPresetOption[] =
    [
      {
        label: 'AsyncAPI v3.0 Pinned Schema Hardened',
        spec: 'asyncapi=3.0.0; address=ledger.orders.settled.v1; action=receive; binding=kafka; schema=urn:svadmin:schema:ledger.order.settled:v1',
      },
      {
        label: 'Unversioned Schema Watch',
        spec: 'asyncapi=3.0.0; address=ledger.orders.created; action=send; binding=nats; schema=urn:svadmin:schema:order-created',
      },
      {
        label: 'Wildcard Topic / Legacy v2 Risk',
        spec: 'asyncapi=2.6.0; address=ledger.orders.*; action=receive; binding=mqtt; schema=urn:svadmin:schema:raw',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const ALLOWED_BINDINGS = new Set([
    'kafka',
    'amqp',
    'mqtt',
    'nats',
    'ws',
    'pulsar',
    'redis',
    'googlepubsub',
  ]);

  export function parseAsyncApiChannelSpec(
    rawInput: string,
  ): AsyncApiChannelParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion: '',
        address: '',
        action: '',
        binding: '',
        schemaId: '',
        hasVersionedSchema: false,
        error:
          'AsyncAPI channel specification is required (asyncapi, address, action, binding, schema).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion: '',
        address: '',
        action: '',
        binding: '',
        schemaId: '',
        hasVersionedSchema: false,
        error: 'AsyncAPI channel spec rejects CRLF injection and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          asyncapiVersion: '',
          address: '',
          action: '',
          binding: '',
          schemaId: '',
          hasVersionedSchema: false,
          error: `Unsafe prototype token "${bad}" rejected in AsyncAPI channel spec.`,
        };
      }
    }

    const attrs = new Map<string, string>();
    for (const part of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          asyncapiVersion: '',
          address: '',
          action: '',
          binding: '',
          schemaId: '',
          hasVersionedSchema: false,
          error: `Malformed AsyncAPI attribute "${part}"; expected key=value.`,
        };
      }
      const key = part.slice(0, eq).trim().toLowerCase();
      const val = part.slice(eq + 1).trim();
      if (!/^[a-z0-9_]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          asyncapiVersion: '',
          address: '',
          action: '',
          binding: '',
          schemaId: '',
          hasVersionedSchema: false,
          error: `Invalid AsyncAPI attribute key or empty value in "${part}".`,
        };
      }
      attrs.set(key, val);
    }

    const asyncapiVersion = attrs.get('asyncapi') ?? '';
    const address = attrs.get('address') ?? '';
    const actionRaw = (attrs.get('action') ?? '').toLowerCase();
    const binding = (attrs.get('binding') ?? '').toLowerCase();
    const schemaId = attrs.get('schema') ?? '';

    if (!asyncapiVersion || !address || !actionRaw || !binding) {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion,
        address,
        action: '',
        binding,
        schemaId,
        hasVersionedSchema: false,
        error:
          'AsyncAPI channel requires asyncapi, address, action (send|receive), and binding.',
      };
    }

    if (!/^(?:3\.0\.[0-9]+|2\.[0-6]\.[0-9]+)$/u.test(asyncapiVersion)) {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion,
        address,
        action: '',
        binding,
        schemaId,
        hasVersionedSchema: false,
        error: `Unsupported AsyncAPI version "${asyncapiVersion}"; expected 3.0.x (or legacy 2.x).`,
      };
    }

    if (actionRaw !== 'send' && actionRaw !== 'receive') {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion,
        address,
        action: '',
        binding,
        schemaId,
        hasVersionedSchema: false,
        error: `Invalid AsyncAPI v3 operation action "${actionRaw}"; expected send or receive.`,
      };
    }

    if (!ALLOWED_BINDINGS.has(binding)) {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion,
        address,
        action: actionRaw,
        binding,
        schemaId,
        hasVersionedSchema: false,
        error: `Unsupported AsyncAPI protocol binding "${binding}".`,
      };
    }

    if (!/^[A-Za-z0-9._/#+*{}:-]{2,160}$/u.test(address)) {
      return {
        valid: false,
        posture: 'invalid',
        asyncapiVersion,
        address,
        action: actionRaw,
        binding,
        schemaId,
        hasVersionedSchema: false,
        error: `Invalid AsyncAPI channel address "${address}".`,
      };
    }

    const hasVersionedSchema =
      schemaId.length > 0 && /(?::v[0-9]+|\.v[0-9]+)$/iu.test(schemaId);
    const hasWildcard =
      address.includes('*') || address.includes('#') || address.includes('+');

    if (!asyncapiVersion.startsWith('3.') || hasWildcard) {
      return {
        valid: true,
        posture: 'wildcard-address-or-legacy-v2-risk',
        asyncapiVersion,
        address,
        action: actionRaw,
        binding,
        schemaId,
        hasVersionedSchema,
      };
    }

    if (!hasVersionedSchema || !/\.v[0-9]+$/iu.test(address)) {
      return {
        valid: true,
        posture: 'unversioned-payload-or-amqp-default-watch',
        asyncapiVersion,
        address,
        action: actionRaw,
        binding,
        schemaId,
        hasVersionedSchema,
      };
    }

    return {
      valid: true,
      posture: 'asyncapi-v3-schema-pinned-hardened',
      asyncapiVersion,
      address,
      action: actionRaw,
      binding,
      schemaId,
      hasVersionedSchema,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface AsyncApiChannelSpecInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly AsyncApiChannelPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((spec: string, analysis: AsyncApiChannelParseResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'asyncapi=3.0.0; address=ledger.orders.settled.v1; action=receive; binding=kafka; schema=urn:svadmin:schema:ledger.order.settled:v1',
    ),
    presets = DEFAULT_ASYNCAPI_CHANNEL_SPEC_PRESETS,
    placeholder = 'asyncapi=3.0.0; address=domain.events.v1; action=receive; binding=kafka; schema=urn:svadmin:schema:event:v1',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: AsyncApiChannelSpecInputProps = $props();

  const analysis = $derived(parseAsyncApiChannelSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, parseAsyncApiChannelSpec(nextRaw));
  }

  function postureBadgeClass(p: AsyncApiChannelSpecPosture): string {
    if (p === 'asyncapi-v3-schema-pinned-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unversioned-payload-or-amqp-default-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AsyncApiChannelSpecPosture): string {
    if (p === 'asyncapi-v3-schema-pinned-hardened') return 'ASYNCAPI V3 PINNED';
    if (p === 'unversioned-payload-or-amqp-default-watch') {
      return 'UNVERSIONED SCHEMA';
    }
    if (p === 'wildcard-address-or-legacy-v2-risk') {
      return 'WILDCARD / V2 RISK';
    }
    return 'INVALID ASYNCAPI';
  }
</script>

<div
  class={cn('svadmin-asyncapi-channel-spec-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="AsyncApiChannelSpecInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-asyncapi-input-field"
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
      data-testid="svadmin-asyncapi-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-asyncapi-meta">
      {#if analysis.valid}
        v{analysis.asyncapiVersion} · {analysis.action} {analysis.address} [{analysis.binding}] · schemaPinned {String(analysis.hasVersionedSchema)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-asyncapi-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.spec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
