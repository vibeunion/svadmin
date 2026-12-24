<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useMessageBranch } from './context.svelte.js';

  type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'class'> & { class?: string };
  let { class: className = '', ...rest }: Props = $props();
  const branch = useMessageBranch('MessageBranchPage');
</script>

<span {...rest} class={cn('svadmin-ai-message-branch-page inline-flex min-h-8 items-center px-1.5 text-muted-foreground text-xs tabular-nums', className)} data-slot="message-branch-page" aria-live="polite">
  {branch.currentBranch + 1} of {branch.totalBranches}
</span>
