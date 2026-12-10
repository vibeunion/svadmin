<script lang="ts">
  export type StatusIllustrationKind = 'empty' | 'search' | '403' | '404' | '500';

  let {
    kind = 'empty',
    size = 88,
    class: className = '',
  }: {
    kind?: StatusIllustrationKind;
    size?: number;
    class?: string;
  } = $props();
</script>

{#if kind === 'empty'}
  <svg
    class={className}
    width={size}
    height={Math.round(size * 0.78)}
    viewBox="0 0 120 94"
    fill="none"
    aria-hidden="true"
    data-svadmin-illustration="empty"
  >
    <ellipse cx="60" cy="84" rx="44" ry="6" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="24" y="16" width="72" height="58" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
    <path d="M24 28H96" stroke="var(--border)" stroke-width="1.5" />
    <circle cx="32" cy="22" r="2" fill="var(--svadmin-fill-4, var(--border))" />
    <circle cx="39" cy="22" r="2" fill="var(--svadmin-fill-4, var(--border))" />
    <circle cx="46" cy="22" r="2" fill="var(--svadmin-fill-4, var(--border))" />
    <rect x="34" y="38" width="34" height="5" rx="2" fill="var(--svadmin-fill-3, var(--muted))" />
    <rect x="34" y="48" width="52" height="4" rx="2" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="34" y="57" width="40" height="4" rx="2" fill="var(--svadmin-fill-2, var(--muted))" />
    <circle cx="88" cy="64" r="13" fill="var(--primary-light-1, var(--accent))" stroke="var(--primary)" stroke-width="1.5" />
    <path d="M84 64H92" stroke="var(--primary)" stroke-width="1.8" stroke-linecap="round" />
  </svg>
{:else if kind === 'search'}
  <svg
    class={className}
    width={size}
    height={Math.round(size * 0.78)}
    viewBox="0 0 120 94"
    fill="none"
    aria-hidden="true"
    data-svadmin-illustration="search"
  >
    <ellipse cx="60" cy="84" rx="44" ry="6" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="22" y="18" width="66" height="54" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
    <rect x="32" y="30" width="30" height="4" rx="2" fill="var(--svadmin-fill-3, var(--muted))" />
    <rect x="32" y="40" width="44" height="4" rx="2" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="32" y="50" width="24" height="4" rx="2" fill="var(--svadmin-fill-2, var(--muted))" />
    <circle cx="78" cy="54" r="15" fill="var(--primary-light-1, var(--accent))" stroke="var(--primary)" stroke-width="1.8" />
    <path d="M89 65L98 74" stroke="var(--primary)" stroke-width="2.2" stroke-linecap="round" />
    <path d="M74 50L82 58M82 50L74 58" stroke="var(--primary)" stroke-width="1.6" stroke-linecap="round" />
  </svg>
{:else if kind === '403'}
  <svg
    class={className}
    width={size}
    height={Math.round(size * 0.8)}
    viewBox="0 0 140 112"
    fill="none"
    aria-hidden="true"
    data-svadmin-illustration="403"
  >
    <ellipse cx="70" cy="99" rx="52" ry="7" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="28" y="20" width="84" height="64" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
    <path d="M28 33H112" stroke="var(--border)" stroke-width="1.5" />
    <rect x="40" y="45" width="28" height="5" rx="2" fill="var(--svadmin-fill-3, var(--muted))" />
    <rect x="40" y="56" width="44" height="4" rx="2" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="40" y="66" width="32" height="4" rx="2" fill="var(--svadmin-fill-2, var(--muted))" />
    <path d="M98 46L114 52V64C114 73.5 107.2 81.2 98 84C88.8 81.2 82 73.5 82 64V52L98 46Z" fill="var(--warning-light-1, var(--accent))" stroke="var(--warning)" stroke-width="1.8" stroke-linejoin="round" />
    <rect x="93" y="62" width="10" height="8" rx="1.5" fill="var(--card)" stroke="var(--warning)" stroke-width="1.5" />
    <path d="M95.5 62V59.5C95.5 58.1 96.6 57 98 57C99.4 57 100.5 58.1 100.5 59.5V62" stroke="var(--warning)" stroke-width="1.5" stroke-linecap="round" />
  </svg>
{:else if kind === '404'}
  <svg
    class={className}
    width={size}
    height={Math.round(size * 0.8)}
    viewBox="0 0 140 112"
    fill="none"
    aria-hidden="true"
    data-svadmin-illustration="404"
  >
    <ellipse cx="70" cy="99" rx="52" ry="7" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="26" y="18" width="88" height="66" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
    <path d="M26 32H114" stroke="var(--border)" stroke-width="1.5" />
    <circle cx="35" cy="25" r="2.2" fill="var(--svadmin-fill-4, var(--border))" />
    <circle cx="43" cy="25" r="2.2" fill="var(--svadmin-fill-4, var(--border))" />
    <circle cx="51" cy="25" r="2.2" fill="var(--svadmin-fill-4, var(--border))" />
    <path d="M50 48L59 57M59 48L50 57" stroke="var(--muted-foreground)" stroke-width="2" stroke-linecap="round" />
    <path d="M81 48L90 57M90 48L81 57" stroke="var(--muted-foreground)" stroke-width="2" stroke-linecap="round" />
    <path d="M56 71C60.5 67 65 65.5 70 65.5C75 65.5 79.5 67 84 71" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" />
    <circle cx="106" cy="74" r="12" fill="var(--primary-light-1, var(--accent))" stroke="var(--primary)" stroke-width="1.6" />
    <path d="M103.5 71.5C103.5 70 104.6 69 106 69C107.4 69 108.5 70 108.5 71.3C108.5 72.5 107.4 73.1 106.5 73.7C106.1 74 106 74.4 106 75" stroke="var(--primary)" stroke-width="1.6" stroke-linecap="round" />
    <circle cx="106" cy="78.5" r="1" fill="var(--primary)" />
  </svg>
{:else}
  <svg
    class={className}
    width={size}
    height={Math.round(size * 0.8)}
    viewBox="0 0 140 112"
    fill="none"
    aria-hidden="true"
    data-svadmin-illustration="500"
  >
    <ellipse cx="70" cy="99" rx="52" ry="7" fill="var(--svadmin-fill-2, var(--muted))" />
    <rect x="30" y="20" width="80" height="24" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
    <circle cx="42" cy="32" r="3" fill="var(--svadmin-fill-4, var(--border))" />
    <rect x="52" y="30" width="34" height="4" rx="2" fill="var(--svadmin-fill-3, var(--muted))" />
    <rect x="30" y="52" width="80" height="28" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
    <circle cx="42" cy="66" r="3" fill="var(--destructive)" />
    <rect x="52" y="64" width="26" height="4" rx="2" fill="var(--svadmin-fill-3, var(--muted))" />
    <circle cx="102" cy="72" r="14" fill="var(--danger-light-1, var(--accent))" stroke="var(--destructive)" stroke-width="1.8" />
    <path d="M102 65.5V73.5" stroke="var(--destructive)" stroke-width="2" stroke-linecap="round" />
    <circle cx="102" cy="78" r="1.2" fill="var(--destructive)" />
  </svg>
{/if}
