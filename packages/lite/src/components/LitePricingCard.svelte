<script lang="ts">
  export interface LitePricingFeature {
    label: string;
    included?: boolean;
    hint?: string;
  }

  interface Props {
    title?: string;
    description?: string;
    price?: string | number;
    interval?: string;
    badge?: string;
    highlighted?: boolean;
    features?: Array<LitePricingFeature | string>;
    buttonText?: string;
    disabled?: boolean;
    class?: string;
  }

  let {
    title = 'Plan',
    description = '',
    price = '',
    interval = '',
    badge = '',
    highlighted = false,
    features = [],
    buttonText = 'Choose plan',
    disabled = false,
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="pricing-card" data-highlighted={highlighted ? 'true' : 'false'}>
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if description}<p class="lite-card-subtitle">{description}</p>{/if}
    </div>
    {#if badge}<span class="lite-badge">{badge}</span>{/if}
  </header>
  <div class="lite-card-body">
    <p class="lite-pricing-price"><strong>{price}</strong>{interval ? ` / ${interval}` : ''}</p>
    {#if features.length > 0}
      <ul class="lite-pricing-features">
        {#each features as feature, index (index)}
          {@const label = typeof feature === 'string' ? feature : feature.label}
          {@const included = typeof feature === 'string' ? true : feature.included !== false}
          <li data-included={included ? 'true' : 'false'}>{included ? '✓' : '×'} {label}</li>
        {/each}
      </ul>
    {/if}
    <button type="button" class="lite-btn lite-btn-primary" disabled={disabled}>{buttonText}</button>
  </div>
</section>