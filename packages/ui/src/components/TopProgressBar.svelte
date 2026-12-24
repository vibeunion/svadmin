<script lang="ts">
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';

  interface Props {
    /** 0–100 progress. Leave undefined for an idle/hidden bar. */
    value?: number | null;
    /** Renders an animated unknown-progress bar regardless of `value`. */
    indeterminate?: boolean;
    /** Bar thickness in pixels. */
    height?: number;
    /** Pins the bar to the top edge of the viewport. */
    fixed?: boolean;
    ariaLabel?: string;
    class?: string;
  }

  let {
    value,
    indeterminate = false,
    height = 3,
    fixed = true,
    ariaLabel,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const resolvedAriaLabel = $derived(
    ariaLabel ??
      componentText(
        i18n,
        hasComponentConfig() ? config.locale : i18n.locale,
        'common.loading',
        config.localeMessages,
      ),
  );

  const visible = $derived(indeterminate || (value !== null && value !== undefined));
  const clamped = $derived(Math.max(0, Math.min(100, value ?? 0)));
</script>

{#if visible}
  <div
    class={cn(
      'svadmin-top-progress relative h-[var(--svadmin-top-progress-height,3px)] w-full overflow-hidden bg-[var(--muted,color-mix(in_oklch,var(--foreground,currentColor)_12%,transparent))] data-[fixed=true]:fixed data-[fixed=true]:inset-x-0 data-[fixed=true]:top-0 data-[fixed=true]:z-[9999]',
      className,
    )}
    data-slot="top-progress"
    data-fixed={fixed ? 'true' : 'false'}
    style={`--svadmin-top-progress-height: ${height}px;`}
    role="progressbar"
    aria-label={resolvedAriaLabel}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow={indeterminate ? undefined : clamped}
  >
    <span
      class="svadmin-top-progress__bar block h-full w-full origin-left bg-[var(--primary,currentColor)] transition-transform duration-[240ms] ease-out motion-reduce:transition-none data-[indeterminate=true]:w-[40%] data-[indeterminate=true]:-translate-x-full data-[indeterminate=true]:animate-sv-top-progress motion-reduce:data-[indeterminate=true]:[animation-duration:2.2s]"
      data-indeterminate={indeterminate ? 'true' : 'false'}
      style={indeterminate ? undefined : `transform: scaleX(${clamped / 100});`}
    ></span>
  </div>
{/if}
