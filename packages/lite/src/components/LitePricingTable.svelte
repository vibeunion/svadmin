<script lang="ts">
  export interface LitePricingPlan {
    key: string;
    title: string;
    description?: string;
    monthlyPrice: string | number;
    yearlyPrice?: string | number;
    badge?: string;
    highlighted?: boolean;
    buttonText?: string;
    features?: Array<{ label: string; included?: boolean } | string>;
  }

  interface Props {
    title?: string;
    plans?: LitePricingPlan[];
    cycle?: 'monthly' | 'yearly';
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Pricing plans',
    plans = [],
    cycle = 'monthly',
    emptyText = 'No plans',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="pricing-table" data-cycle={cycle}>
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if plans.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">Badge</th><th scope="col">Features</th></tr></thead>
          <tbody>
            {#each plans as plan (plan.key)}
              <tr>
                <td>{plan.title}</td>
                <td>{cycle === 'yearly' ? (plan.yearlyPrice ?? plan.monthlyPrice) : plan.monthlyPrice}</td>
                <td>{plan.badge ?? '—'}</td>
                <td>{(plan.features ?? []).map((feature) => typeof feature === 'string' ? feature : feature.label).join(', ') || '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>