<script module lang="ts">
  export type KubernetesNetpolEgressPosture =
    | 'default-deny-imds-blocked-dns-scoped-hardened'
    | 'broad-private-cidr-or-missing-ingress-watch'
    | 'unrestricted-0000-or-imds-exposed-risk'
    | 'invalid';

  export interface KubernetesNetpolEgressPresetOption {
    readonly label: string;
    readonly netpolSpec: string;
  }

  export interface KubernetesNetpolEgressInspectResult {
    readonly valid: boolean;
    readonly posture: KubernetesNetpolEgressPosture;
    readonly namespace: string;
    readonly policyTypes: readonly string[];
    readonly egressCidrs: readonly string[];
    readonly exceptCidrs: readonly string[];
    readonly dnsScoped: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_KUBERNETES_NETPOL_EGRESS_PRESETS: readonly KubernetesNetpolEgressPresetOption[] =
    [
      {
        label: 'Default-Deny IMDS-Blocked Hardened',
        netpolSpec:
          'namespace=prod-payments; policyTypes=Ingress,Egress; egressCidrs=10.24.0.0/16; exceptCidrs=169.254.169.254/32; dnsPort53=kube-system-only',
      },
      {
        label: 'Egress-Only Broad RFC1918 Watch',
        netpolSpec:
          'namespace=staging-jobs; policyTypes=Egress; egressCidrs=10.0.0.0/8; exceptCidrs=169.254.169.254/32; dnsPort53=cluster-wide',
      },
      {
        label: 'Unrestricted 0.0.0.0/0 & IMDS Exposed Risk',
        netpolSpec:
          'namespace=agent-sandbox; policyTypes=Egress; egressCidrs=0.0.0.0/0; exceptCidrs=none; dnsPort53=any',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const CIDR_RE = /^(?:\d{1,3}\.){3}\d{1,3}\/(?:[0-9]|[12][0-9]|3[0-2])$/u;

  export function inspectKubernetesNetworkPolicyEgressSpec(
    rawInput: string,
  ): KubernetesNetpolEgressInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        namespace: '',
        policyTypes: [],
        egressCidrs: [],
        exceptCidrs: [],
        dnsScoped: false,
        error:
          'Kubernetes NetworkPolicy spec is required (namespace, policyTypes, egressCidrs, exceptCidrs, dnsPort53).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        namespace: '',
        policyTypes: [],
        egressCidrs: [],
        exceptCidrs: [],
        dnsScoped: false,
        error: 'Kubernetes NetworkPolicy spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          namespace: '',
          policyTypes: [],
          egressCidrs: [],
          exceptCidrs: [],
          dnsScoped: false,
          error: `Unsafe prototype token "${bad}" rejected in NetworkPolicy spec.`,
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
          namespace: '',
          policyTypes: [],
          egressCidrs: [],
          exceptCidrs: [],
          dnsScoped: false,
          error: `Malformed NetworkPolicy directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          namespace: '',
          policyTypes: [],
          egressCidrs: [],
          exceptCidrs: [],
          dnsScoped: false,
          error: `Invalid NetworkPolicy directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const namespace = kv.get('namespace') ?? '';
    const policyTypes = (kv.get('policyTypes') ?? '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const egressCidrs = (kv.get('egressCidrs') ?? '')
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const exceptRaw = kv.get('exceptCidrs') ?? 'none';
    const exceptCidrs =
      exceptRaw === 'none'
        ? []
        : exceptRaw
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
    const dnsMode = kv.get('dnsPort53') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(namespace) ||
      policyTypes.length === 0 ||
      policyTypes.some((p) => p !== 'Ingress' && p !== 'Egress') ||
      !policyTypes.includes('Egress') ||
      egressCidrs.length === 0 ||
      egressCidrs.some((c) => !CIDR_RE.test(c)) ||
      exceptCidrs.some((c) => !CIDR_RE.test(c)) ||
      !['kube-system-only', 'cluster-wide', 'any'].includes(dnsMode)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        namespace,
        policyTypes,
        egressCidrs: [],
        exceptCidrs: [],
        dnsScoped: false,
        error:
          'NetworkPolicy requires K8s namespace, policyTypes including Egress, valid IPv4 egressCidrs/exceptCidrs, and dnsPort53=kube-system-only|cluster-wide|any.',
      };
    }

    const hasZeroRoute = egressCidrs.includes('0.0.0.0/0');
    const blocksImds = exceptCidrs.some(
      (c) => c === '169.254.169.254/32' || c === '169.254.0.0/16',
    );
    const dnsScoped = dnsMode === 'kube-system-only';

    if (hasZeroRoute || !blocksImds || dnsMode === 'any') {
      return {
        valid: true,
        posture: 'unrestricted-0000-or-imds-exposed-risk',
        namespace,
        policyTypes,
        egressCidrs,
        exceptCidrs,
        dnsScoped,
      };
    }

    const hasVeryBroadCidr = egressCidrs.some((c) => {
      const prefix = Number(c.split('/')[1] ?? 32);
      return prefix < 16;
    });

    if (!policyTypes.includes('Ingress') || hasVeryBroadCidr || !dnsScoped) {
      return {
        valid: true,
        posture: 'broad-private-cidr-or-missing-ingress-watch',
        namespace,
        policyTypes,
        egressCidrs,
        exceptCidrs,
        dnsScoped,
      };
    }

    return {
      valid: true,
      posture: 'default-deny-imds-blocked-dns-scoped-hardened',
      namespace,
      policyTypes,
      egressCidrs,
      exceptCidrs,
      dnsScoped,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KubernetesNetworkPolicyEgressInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KubernetesNetpolEgressPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((netpolSpec: string, analysis: KubernetesNetpolEgressInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'namespace=prod-payments; policyTypes=Ingress,Egress; egressCidrs=10.24.0.0/16; exceptCidrs=169.254.169.254/32; dnsPort53=kube-system-only',
    ),
    presets = DEFAULT_KUBERNETES_NETPOL_EGRESS_PRESETS,
    placeholder = 'namespace=prod; policyTypes=Ingress,Egress; egressCidrs=10.24.0.0/16; exceptCidrs=169.254.169.254/32; dnsPort53=kube-system-only',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KubernetesNetworkPolicyEgressInputProps = $props();

  const analysis = $derived(inspectKubernetesNetworkPolicyEgressSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKubernetesNetworkPolicyEgressSpec(nextRaw));
  }

  function postureBadgeClass(p: KubernetesNetpolEgressPosture): string {
    if (p === 'default-deny-imds-blocked-dns-scoped-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'broad-private-cidr-or-missing-ingress-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KubernetesNetpolEgressPosture): string {
    if (p === 'default-deny-imds-blocked-dns-scoped-hardened') {
      return 'NETPOL EGRESS HARDENED';
    }
    if (p === 'broad-private-cidr-or-missing-ingress-watch') {
      return 'CIDR / INGRESS WATCH';
    }
    if (p === 'unrestricted-0000-or-imds-exposed-risk') {
      return '0.0.0.0/0 / IMDS RISK';
    }
    return 'INVALID K8S NETPOL';
  }
</script>

<div
  class={cn('svadmin-k8s-netpol-egress-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KubernetesNetworkPolicyEgressInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-k8s-netpol-input-field"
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
      data-testid="svadmin-k8s-netpol-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-k8s-netpol-meta">
      {#if analysis.valid}
        ns {analysis.namespace} · {analysis.policyTypes.join('+')} · egress [{analysis.egressCidrs.join(', ')}] · dnsScoped {analysis.dnsScoped}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-k8s-netpol-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.netpolSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
