<script lang="ts">
  import KpiCard from '../../../packages/ui/src/components/KpiCard.svelte';

  const cards = [
    {
      title: 'Quarterly revenue',
      value: 1284500,
      prefix: '$',
      suffix: 'USD',
      subtitle: 'Revenue through the current quarter, including committed renewals and recognized services.',
      subtitleLines: 2,
      prevValue: 1050000,
      trendPrefix: 'YoY',
      sparklineData: [12, 18, 15, 24, 38, 35, 52],
      sparklineTone: 'success' as const,
      badge: 'Primary KPI',
    },
    {
      title: 'Active accounts',
      value: 4520,
      subtitle: 'Accounts with activity in the last 30 days.',
      subtitleLines: 2,
      prevValue: 4200,
      trendPrefix: 'MoM',
      sparklineData: [10, 25, 18, 42, 60, 55, 80],
      sparklineTone: 'primary' as const,
    },
    {
      title: 'Support response time',
      value: '18 min',
      subtitle: 'Current median response time across all support queues and escalation paths.',
      subtitleLines: 4,
      alertStatus: 'warning' as const,
      alertMessage: 'Above the 15 minute operating target',
      sparklineData: [34, 30, 28, 26, 22, 20, 18],
      sparklineTone: 'warning' as const,
    },
    {
      title: 'Service availability',
      value: '99.98%',
      subtitle: 'Rolling 30-day availability.',
      subtitleLines: 2,
      targetProgress: { current: 99.98, target: 100, label: 'SLA target' },
      sparklineData: [99.9, 99.95, 99.92, 99.97, 99.98, 99.99, 99.98],
      sparklineTone: 'success' as const,
    },
  ];
</script>

<main data-testid="kpi-evidence">
  <header>
    <p class="eyebrow">Enterprise dashboard component</p>
    <h1>KpiCard subtitle alignment</h1>
    <p class="lede">
      Long supporting copy stays within its configured row count while cards in the same grid keep an equal height.
    </p>
  </header>

  <section class="kpi-grid" aria-label="KpiCard examples">
    {#each cards as card (card.title)}
      <KpiCard {...card} />
    {/each}
  </section>

  <output hidden data-testid="kpi-card-count">{cards.length}</output>
</main>

<style>
  :global(body) {
    min-width: 0;
    margin: 0;
    background: var(--background);
    color: var(--foreground);
  }

  main {
    min-height: 100vh;
    padding: 48px;
  }

  header {
    max-width: 720px;
    margin-block-end: 32px;
  }

  .eyebrow {
    margin: 0 0 8px;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    font-size: 2.5rem;
    line-height: 1.1;
  }

  .lede {
    margin: 12px 0 0;
    color: var(--muted-foreground);
    font-size: 1rem;
    line-height: 1.6;
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: stretch;
    gap: 16px;
  }

  @media (max-width: 1100px) {
    main {
      padding: 32px;
    }

    h1 {
      font-size: 2rem;
    }

    .kpi-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 640px) {
    main {
      padding: 20px;
    }

    .kpi-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
