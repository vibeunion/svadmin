<script lang="ts">
  import { cn } from '../utils.js';

  export interface StatisticDividerProps {
    type?: 'vertical' | 'horizontal' | undefined;
    dashed?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }

  let {
    type = 'vertical',
    dashed = false,
    ariaLabel,
    class: className = '',
    style,
  }: StatisticDividerProps = $props();
</script>

<div
  role="separator"
  aria-orientation={type}
  aria-label={ariaLabel}
  data-svadmin-component="StatisticDivider"
  data-divider-type={type}
  class={cn(
    'shrink-0 border-border',
    type === 'vertical'
      ? cn('mx-3 my-auto h-10 w-0 self-center border-s', dashed && 'border-dashed')
      : cn('my-3 h-0 w-full border-t', dashed && 'border-dashed'),
    className,
  )}
  {style}
></div>
