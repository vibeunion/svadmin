<script module lang="ts">
  export type EndpointScheme = 'https:' | 'http:' | 'wss:' | 'ws:';
  export type EndpointHostSafety =
    | 'public-tls'
    | 'public-cleartext'
    | 'private-rfc1918'
    | 'loopback-local'
    | 'cloud-imds-blocked';

  export interface EndpointPresetOption {
    readonly label: string;
    readonly url: string;
  }

  export interface ParseEndpointOptions {
    readonly requireTls?: boolean | undefined;
    readonly disallowPrivateHosts?: boolean | undefined;
    readonly allowedSchemes?: readonly EndpointScheme[] | undefined;
  }

  export interface EndpointValidationResult {
    readonly valid: boolean;
    readonly scheme?: EndpointScheme | undefined;
    readonly hostname?: string | undefined;
    readonly port?: number | undefined;
    readonly pathname?: string | undefined;
    readonly isTls?: boolean | undefined;
    readonly hostSafety?: EndpointHostSafety | undefined;
    readonly normalized?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ENDPOINT_PRESETS: readonly EndpointPresetOption[] = [
    { label: 'HTTPS Webhook', url: 'https://hooks.enterprise.example/v1/events' },
    { label: 'WSS Stream', url: 'wss://realtime.enterprise.example/v1/socket' },
    { label: 'OIDC Discovery', url: 'https://sso.enterprise.example/.well-known/openid-configuration' },
  ];

  const DEFAULT_ALLOWED_SCHEMES: readonly EndpointScheme[] = ['https:', 'http:', 'wss:', 'ws:'];

  function classifyEndpointHost(hostnameRaw: string, isTls: boolean): EndpointHostSafety {
    const host = hostnameRaw.toLowerCase().replace(/^\[|\]$/gu, '');
    if (host === '169.254.169.254' || host === 'metadata.google.internal' || host === 'fd00:ec2::254') {
      return 'cloud-imds-blocked';
    }
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host === '::1' ||
      host.startsWith('127.')
    ) {
      return 'loopback-local';
    }
    const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/u.exec(host);
    if (ipv4Match) {
      const a = Number(ipv4Match[1]);
      const b = Number(ipv4Match[2]);
      if (
        a === 10 ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 169 && b === 254) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return 'private-rfc1918';
      }
    }
    if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
      return 'private-rfc1918';
    }
    return isTls ? 'public-tls' : 'public-cleartext';
  }

  export function parseEndpointUrl(
    raw: string,
    options: ParseEndpointOptions = {},
  ): EndpointValidationResult {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { valid: false, error: 'Endpoint URL is required (e.g. https://api.example.com/v1).' };
    }
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { valid: false, error: 'Enter a valid URL including protocol (https:// or wss://).' };
    }

    const allowed = options.allowedSchemes ?? DEFAULT_ALLOWED_SCHEMES;
    const scheme = parsed.protocol as EndpointScheme;
    if (!allowed.includes(scheme)) {
      return {
        valid: false,
        error: `Unsupported protocol "${parsed.protocol}". Allowed: ${allowed.join(', ')}.`,
      };
    }

    if (parsed.username || parsed.password) {
      return { valid: false, error: 'Do not embed credentials inside endpoint URLs.' };
    }

    const isTls = scheme === 'https:' || scheme === 'wss:';
    if (options.requireTls && !isTls) {
      return { valid: false, error: 'TLS encrypted transport (https:// or wss://) is required.' };
    }

    const hostSafety = classifyEndpointHost(parsed.hostname, isTls);
    if (hostSafety === 'cloud-imds-blocked') {
      return {
        valid: false,
        scheme,
        hostname: parsed.hostname,
        isTls,
        hostSafety,
        error: 'Cloud instance metadata (IMDS) endpoints are blocked for SSRF safety.',
      };
    }

    if (
      options.disallowPrivateHosts &&
      (hostSafety === 'private-rfc1918' || hostSafety === 'loopback-local')
    ) {
      return {
        valid: false,
        scheme,
        hostname: parsed.hostname,
        isTls,
        hostSafety,
        error: 'Private RFC 1918 or loopback addresses are disallowed by SSRF egress policy.',
      };
    }

    const defaultPort = isTls ? 443 : 80;
    const port = parsed.port ? Number(parsed.port) : defaultPort;

    return {
      valid: true,
      scheme,
      hostname: parsed.hostname,
      port,
      pathname: parsed.pathname,
      isTls,
      hostSafety,
      normalized: parsed.toString(),
    };
  }

  export interface EndpointInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    placeholder?: string | undefined;
    requireTls?: boolean | undefined;
    disallowPrivateHosts?: boolean | undefined;
    presets?: readonly EndpointPresetOption[] | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((url: string, validation: EndpointValidationResult) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Globe } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('https://hooks.enterprise.example/v1/events'),
    placeholder = 'https://hooks.enterprise.example/v1/events',
    requireTls = false,
    disallowPrivateHosts = true,
    presets = DEFAULT_ENDPOINT_PRESETS,
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'Upstream or webhook endpoint URL',
    class: className = '',
    onchange,
  }: EndpointInputProps = $props();

  const validation = $derived(
    parseEndpointUrl(value, { requireTls, disallowPrivateHosts }),
  );

  function updateEndpoint(next: string): void {
    if (disabled || readonly) return;
    value = next;
    onchange?.(next, parseEndpointUrl(next, { requireTls, disallowPrivateHosts }));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="EndpointInput"
  data-valid={validation.valid ? 'true' : 'false'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Globe
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="url"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!validation.valid || undefined}
        data-testid="svadmin-endpoint-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) => updateEndpoint((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-endpoint-validity-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {validation.valid ? `${validation.scheme?.replace(':', '').toUpperCase()} READY` : 'BLOCKED / INVALID'}
    </span>

    {#if validation.hostSafety}
      <span
        data-testid="svadmin-endpoint-safety-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
          validation.hostSafety === 'public-tls'
            ? 'bg-primary/12 text-primary'
            : validation.hostSafety === 'public-cleartext'
              ? 'bg-warning/15 text-warning'
              : 'bg-destructive/15 text-destructive',
        )}
      >
        {validation.hostSafety}
      </span>
    {/if}
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-endpoint-preset-{preset.label}"
          class={cn(
            'cursor-pointer rounded-[2px] border border-border px-2 py-0.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.url
              ? 'border-primary bg-primary/12 font-medium text-primary'
              : 'bg-muted/50 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => updateEndpoint(preset.url)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-endpoint-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      Host: {validation.hostname}:{validation.port} · Path: {validation.pathname}
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
