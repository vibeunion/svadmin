<script module lang="ts">
  export type PortTransportProtocol = 'TCP' | 'UDP' | 'GRPC' | 'ANY';
  export type PortRangeTier = 'well-known' | 'registered' | 'ephemeral' | 'mixed-span';

  export interface PortRangePresetOption {
    readonly label: string;
    readonly spec: string;
    readonly protocol: PortTransportProtocol;
  }

  export interface ParsePortRangeOptions {
    readonly disallowPrivileged?: boolean | undefined;
    readonly maxSpan?: number | undefined;
  }

  export interface PortRangeValidationResult {
    readonly valid: boolean;
    readonly startPort?: number | undefined;
    readonly endPort?: number | undefined;
    readonly spanCount?: number | undefined;
    readonly tier?: PortRangeTier | undefined;
    readonly normalized?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_PORT_RANGE_PRESETS: readonly PortRangePresetOption[] = [
    { label: 'HTTPS 443', spec: '443', protocol: 'TCP' },
    { label: 'PostgreSQL 5432', spec: '5432', protocol: 'TCP' },
    { label: 'Redis 6379', spec: '6379', protocol: 'TCP' },
    { label: 'K8s NodePort', spec: '30000-32767', protocol: 'TCP' },
  ];

  function classifyPortTier(start: number, end: number): PortRangeTier {
    const tierOf = (p: number): 'well-known' | 'registered' | 'ephemeral' =>
      p <= 1023 ? 'well-known' : p <= 49151 ? 'registered' : 'ephemeral';
    const startTier = tierOf(start);
    const endTier = tierOf(end);
    return startTier === endTier ? startTier : 'mixed-span';
  }

  export function parsePortRangeSpec(
    raw: string,
    options: ParsePortRangeOptions = {},
  ): PortRangeValidationResult {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { valid: false, error: 'Port or port range (1-65535) is required.' };
    }
    const match = /^(\d{1,5})(?:\s*-\s*(\d{1,5}))?$/u.exec(trimmed);
    if (!match) {
      return {
        valid: false,
        error: 'Enter a single port (443) or ascending range (8000-8080).',
      };
    }
    const startPort = Number(match[1]);
    const endPort = match[2] !== undefined ? Number(match[2]) : startPort;
    if (
      !Number.isInteger(startPort) ||
      !Number.isInteger(endPort) ||
      startPort < 1 ||
      endPort > 65535
    ) {
      return {
        valid: false,
        error: 'Port numbers must be between 1 and 65535 (IANA port space).',
      };
    }
    if (startPort > endPort) {
      return {
        valid: false,
        error: `Start port (${startPort}) cannot exceed end port (${endPort}).`,
      };
    }
    const spanCount = endPort - startPort + 1;
    const tier = classifyPortTier(startPort, endPort);
    const normalized = startPort === endPort ? `${startPort}` : `${startPort}-${endPort}`;

    if (options.disallowPrivileged && startPort <= 1023) {
      return {
        valid: false,
        startPort,
        endPort,
        spanCount,
        tier,
        normalized,
        error: 'Privileged system ports (1-1023) are disallowed by policy.',
      };
    }
    if (options.maxSpan !== undefined && spanCount > options.maxSpan) {
      return {
        valid: false,
        startPort,
        endPort,
        spanCount,
        tier,
        normalized,
        error: `Port span (${spanCount}) exceeds maximum allowed span (${options.maxSpan}).`,
      };
    }

    return {
      valid: true,
      startPort,
      endPort,
      spanCount,
      tier,
      normalized,
    };
  }

  export interface PortRangeInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    protocol?: PortTransportProtocol | undefined;
    disallowPrivileged?: boolean | undefined;
    maxSpan?: number | undefined;
    presets?: readonly PortRangePresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((
      spec: string,
      protocol: PortTransportProtocol,
      validation: PortRangeValidationResult,
    ) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Network } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('8080-8090'),
    protocol = $bindable<PortTransportProtocol>('TCP'),
    disallowPrivileged = false,
    maxSpan,
    presets = DEFAULT_PORT_RANGE_PRESETS,
    placeholder = '443 or 8000-8080',
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'Network port or port range',
    class: className = '',
    onchange,
  }: PortRangeInputProps = $props();

  const validation = $derived(
    parsePortRangeSpec(value, { disallowPrivileged, maxSpan }),
  );

  function commitPort(nextSpec: string, nextProto: PortTransportProtocol = protocol): void {
    if (disabled || readonly) return;
    value = nextSpec;
    protocol = nextProto;
    onchange?.(
      nextSpec,
      nextProto,
      parsePortRangeSpec(nextSpec, { disallowPrivileged, maxSpan }),
    );
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="PortRangeInput"
  data-valid={validation.valid ? 'true' : 'false'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div
      class="inline-flex items-center rounded-[2px] border border-border bg-muted/40 p-0.5"
      role="group"
      aria-label="Transport protocol"
    >
      {#each ['TCP', 'UDP', 'GRPC', 'ANY'] as const as proto (proto)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-port-protocol-{proto}"
          class={cn(
            'h-6 cursor-pointer rounded-[2px] border-0 px-2 font-mono text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            protocol === proto
              ? 'bg-primary text-primary-foreground'
              : 'bg-transparent text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitPort(value, proto)}
        >
          {proto}
        </button>
      {/each}
    </div>

    <div class="relative flex min-w-44 flex-1 items-center">
      <Network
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
        aria-invalid={!validation.valid || undefined}
        data-testid="svadmin-port-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) => commitPort((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-port-validity-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {validation.valid ? `${protocol} ${validation.spanCount} PORT${validation.spanCount === 1 ? '' : 'S'}` : 'INVALID PORT'}
    </span>

    {#if validation.tier}
      <span
        data-testid="svadmin-port-tier-badge"
        class="inline-flex h-6 items-center rounded-[2px] bg-primary/12 px-2 font-mono text-[10px] font-semibold uppercase text-primary"
      >
        {validation.tier}
      </span>
    {/if}
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-port-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.spec && protocol === preset.protocol
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitPort(preset.spec, preset.protocol)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-port-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      Binding: {protocol}/{validation.normalized} ({validation.spanCount} port{validation.spanCount === 1 ? '' : 's'} · {validation.tier})
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
