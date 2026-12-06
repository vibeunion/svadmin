<script lang="ts">
  interface Props {
    title?: string;
    percent?: number;
    label?: string;
    class?: string;
  }

  let { title = 'Liquid fill', percent = 0.5, label, class: className = '' }: Props = $props();
  const clipped = $derived(Math.max(0, Math.min(1, percent > 1 ? percent / 100 : percent)));
  const pctText = $derived(label ?? `${Math.round(clipped * 100)}%`);
  const uid = $props.id();
  const fillY = $derived(20 + (1 - clipped) * 120);
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="liquid">
  <h2>{title}</h2>
  <svg viewBox="0 0 160 160" role="img" aria-label={`${title} chart`}>
    <title>{title}: {pctText}</title>
    <defs>
      <clipPath id={`lite-liquid-${uid}`}>
        <circle cx="80" cy="80" r="60" />
      </clipPath>
    </defs>
    <circle cx="80" cy="80" r="60" fill="#F2F3F5" stroke="#165DFF" stroke-width="3" />
    <g clip-path={`url(#lite-liquid-${uid})`}>
      <rect x="20" y={fillY} width="120" height="120" fill="#165DFF" fill-opacity="0.72" />
    </g>
    <text x="80" y="84" text-anchor="middle" font-size="18" font-weight="600" fill="#1D2129">{pctText}</text>
  </svg>
</section>
