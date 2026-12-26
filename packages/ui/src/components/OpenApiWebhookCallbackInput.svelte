<script module lang="ts">
  export type OpenApiWebhookCallbackPosture =
    | 'hmac-tls-idempotent-hardened'
    | 'retry-storm-or-missing-idempotency-watch'
    | 'unauthenticated-or-ssrf-callback-risk'
    | 'invalid';

  export interface OpenApiWebhookPresetOption {
    readonly label: string;
    readonly callbackSpec: string;
  }

  export interface OpenApiWebhookInspectResult {
    readonly valid: boolean;
    readonly posture: OpenApiWebhookCallbackPosture;
    readonly eventName: string;
    readonly expression: string;
    readonly transportScheme: 'tls' | 'cleartext';
    readonly signatureHeader: string;
    readonly idempotencyHeader: string;
    readonly maxRetries: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_OPENAPI_WEBHOOK_CALLBACK_PRESETS: readonly OpenApiWebhookPresetOption[] =
    [
      {
        label: 'OAS 3.1 HMAC + TLS Hardened',
        callbackSpec:
          'event=payment.settled; expr={$request.body#/callbackUrl}; scheme=tls; sigHeader=X-Webhook-Signature-256; idempotencyHeader=X-Webhook-Delivery-Id; maxRetries=5',
      },
      {
        label: 'Missing Idempotency / High Retry Watch',
        callbackSpec:
          'event=invoice.updated; expr={$request.body#/webhookEndpoint}; scheme=tls; sigHeader=X-Hub-Signature-256; idempotencyHeader=none; maxRetries=12',
      },
      {
        label: 'Cleartext Unsigned Callback Risk',
        callbackSpec:
          'event=order.created; expr={$request.query.target}; scheme=cleartext; sigHeader=none; idempotencyHeader=none; maxRetries=3',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const OAS_RUNTIME_EXPR_RE =
    /^\{\$(?:url|method|statusCode|request\.(?:body#\/[A-Za-z0-9_/-]+|header\.[A-Za-z0-9-]+|query\.[A-Za-z0-9_.-]+))\}$/u;

  export function inspectOpenApiWebhookCallbackSpec(
    rawInput: string,
  ): OpenApiWebhookInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        eventName: '',
        expression: '',
        transportScheme: 'tls',
        signatureHeader: '',
        idempotencyHeader: '',
        maxRetries: 0,
        error:
          'OpenAPI 3.1 webhook callback spec is required (event, expr, scheme, sigHeader, idempotencyHeader, maxRetries).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        eventName: '',
        expression: '',
        transportScheme: 'tls',
        signatureHeader: '',
        idempotencyHeader: '',
        maxRetries: 0,
        error: 'OpenAPI 3.1 webhook callback spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          eventName: '',
          expression: '',
          transportScheme: 'tls',
          signatureHeader: '',
          idempotencyHeader: '',
          maxRetries: 0,
          error: `Unsafe prototype token "${bad}" rejected in OpenAPI webhook callback spec.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          eventName: '',
          expression: '',
          transportScheme: 'tls',
          signatureHeader: '',
          idempotencyHeader: '',
          maxRetries: 0,
          error: `Malformed OpenAPI webhook directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          eventName: '',
          expression: '',
          transportScheme: 'tls',
          signatureHeader: '',
          idempotencyHeader: '',
          maxRetries: 0,
          error: `Invalid OpenAPI webhook key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const eventName = kv.get('event') ?? '';
    const expression = kv.get('expr') ?? '';
    const schemeRaw = (kv.get('scheme') ?? '').toLowerCase();
    const signatureHeader = kv.get('sigHeader') ?? '';
    const idempotencyHeader = kv.get('idempotencyHeader') ?? '';
    const maxRetries = Number(kv.get('maxRetries') ?? NaN);

    if (
      !/^[a-z0-9][a-z0-9._-]{2,96}$/iu.test(eventName) ||
      !OAS_RUNTIME_EXPR_RE.test(expression) ||
      !['tls', 'cleartext'].includes(schemeRaw) ||
      !/^[A-Za-z0-9-]{2,64}$/u.test(signatureHeader) ||
      !/^[A-Za-z0-9-]{2,64}$/u.test(idempotencyHeader) ||
      !Number.isInteger(maxRetries) ||
      maxRetries < 0 ||
      maxRetries > 50
    ) {
      return {
        valid: false,
        posture: 'invalid',
        eventName,
        expression,
        transportScheme: 'tls',
        signatureHeader,
        idempotencyHeader,
        maxRetries: 0,
        error:
          'OpenAPI 3.1 webhook requires valid event name, {$request.body#/...} runtime expression, scheme=tls|cleartext, header names, and maxRetries (0..50).',
      };
    }

    const transportScheme = schemeRaw as 'tls' | 'cleartext';
    const hasSig = signatureHeader.toLowerCase() !== 'none';
    const hasIdemp = idempotencyHeader.toLowerCase() !== 'none';
    const queryControlled = expression.startsWith('{$request.query.');

    if (transportScheme === 'cleartext' || !hasSig || queryControlled) {
      return {
        valid: true,
        posture: 'unauthenticated-or-ssrf-callback-risk',
        eventName,
        expression,
        transportScheme,
        signatureHeader,
        idempotencyHeader,
        maxRetries,
      };
    }

    if (!hasIdemp || maxRetries > 8 || maxRetries === 0) {
      return {
        valid: true,
        posture: 'retry-storm-or-missing-idempotency-watch',
        eventName,
        expression,
        transportScheme,
        signatureHeader,
        idempotencyHeader,
        maxRetries,
      };
    }

    return {
      valid: true,
      posture: 'hmac-tls-idempotent-hardened',
      eventName,
      expression,
      transportScheme,
      signatureHeader,
      idempotencyHeader,
      maxRetries,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OpenApiWebhookCallbackInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenApiWebhookPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((callbackSpec: string, analysis: OpenApiWebhookInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'event=payment.settled; expr={$request.body#/callbackUrl}; scheme=tls; sigHeader=X-Webhook-Signature-256; idempotencyHeader=X-Webhook-Delivery-Id; maxRetries=5',
    ),
    presets = DEFAULT_OPENAPI_WEBHOOK_CALLBACK_PRESETS,
    placeholder = 'event=domain.action; expr={$request.body#/callbackUrl}; scheme=tls; sigHeader=X-Webhook-Signature-256; idempotencyHeader=X-Delivery-Id; maxRetries=5',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OpenApiWebhookCallbackInputProps = $props();

  const analysis = $derived(inspectOpenApiWebhookCallbackSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOpenApiWebhookCallbackSpec(nextRaw));
  }

  function postureBadgeClass(p: OpenApiWebhookCallbackPosture): string {
    if (p === 'hmac-tls-idempotent-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'retry-storm-or-missing-idempotency-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OpenApiWebhookCallbackPosture): string {
    if (p === 'hmac-tls-idempotent-hardened') return 'OAS 3.1 WEBHOOK HARDENED';
    if (p === 'retry-storm-or-missing-idempotency-watch') {
      return 'RETRY / IDEMPOTENCY WATCH';
    }
    if (p === 'unauthenticated-or-ssrf-callback-risk') {
      return 'UNSIGNED / SSRF RISK';
    }
    return 'INVALID WEBHOOK';
  }
</script>

<div
  class={cn('svadmin-openapi-webhook-callback-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OpenApiWebhookCallbackInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-openapi-webhook-input-field"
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
      data-testid="svadmin-openapi-webhook-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-openapi-webhook-meta">
      {#if analysis.valid}
        {analysis.eventName} · {analysis.expression} · {analysis.transportScheme} · sig {analysis.signatureHeader} · retries {analysis.maxRetries}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-openapi-webhook-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.callbackSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
