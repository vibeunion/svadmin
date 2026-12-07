<script lang="ts">
  export interface LiteRateLimitConfig {
    id?: string;
    name?: string;
    enabled?: boolean;
    qps?: number;
    burst?: number;
    dimension?: string;
    limitExceededStatusCode?: number;
    circuitBreakerState?: string;
    failureRateThreshold?: number;
    slowCallDurationMs?: number;
    minRequestVolume?: number;
    recoveryTimeoutSeconds?: number;
    fallbackStrategy?: string;
  }

  interface Props {
    title?: string;
    config?: LiteRateLimitConfig;
    class?: string;
  }

  let { title = 'Rate limit policy', config = {}, class: className = '' }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="rate-limit">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>Policy</dt><dd>{config.name ?? '—'}</dd></div>
      <div><dt>Enabled</dt><dd>{config.enabled === false ? 'no' : 'yes'}</dd></div>
      <div><dt>QPS / Burst</dt><dd>{config.qps ?? '—'} / {config.burst ?? '—'}</dd></div>
      <div><dt>Dimension</dt><dd>{config.dimension ?? '—'}</dd></div>
      <div><dt>Status code</dt><dd>{config.limitExceededStatusCode ?? '—'}</dd></div>
      <div><dt>Breaker</dt><dd>{config.circuitBreakerState ?? '—'}</dd></div>
      <div><dt>Failure rate</dt><dd>{config.failureRateThreshold ?? '—'}%</dd></div>
      <div><dt>Slow call</dt><dd>{config.slowCallDurationMs ?? '—'} ms</dd></div>
      <div><dt>Recovery</dt><dd>{config.recoveryTimeoutSeconds ?? '—'} s</dd></div>
      <div><dt>Fallback</dt><dd>{config.fallbackStrategy ?? '—'}</dd></div>
    </dl>
  </div>
</section>