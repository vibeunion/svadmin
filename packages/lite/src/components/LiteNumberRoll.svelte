<script lang="ts">
  interface Props {
    title?: string;
    value?: number;
    decimals?: number;
    separator?: string;
    decimalSeparator?: string;
    prefix?: string;
    suffix?: string;
    class?: string;
  }

  let {
    title = 'Number',
    value = 0,
    decimals = 0,
    separator = ',',
    decimalSeparator = '.',
    prefix = '',
    suffix = '',
    class: className = '',
  }: Props = $props();

  const formatted = $derived.by(() => {
    const fixed = Math.abs(value).toFixed(Math.max(0, decimals));
    const [integer, fraction] = fixed.split('.');
    const grouped = (integer ?? '0').replace(/\B(?=(\d{3})+(?!\d))/gu, separator);
    const sign = value < 0 ? '-' : '';
    return `${prefix}${sign}${grouped}${fraction ? `${decimalSeparator}${fraction}` : ''}${suffix}`;
  });
</script>

<section class="lite-card {className}" aria-label={title} data-kind="number-roll">
  <div class="lite-card-body">
    <strong class="lite-number-roll" data-value={value}>{formatted}</strong>
  </div>
</section>