<script lang="ts">
  import { parseAnsi } from './ansi.js';

  let { text }: { text: string } = $props();
  const segments = $derived(parseAnsi(text));
</script>

{#each segments as segment, index (`${index}-${segment.text}`)}
  <span
    class="data-[ansi-bold=true]:font-bold data-[ansi-dim=true]:opacity-65 data-[ansi-italic=true]:italic data-[ansi-underline=true]:underline data-[ansi-strikethrough=true]:line-through data-[ansi-foreground=black]:text-muted-foreground data-[ansi-foreground=red]:text-destructive data-[ansi-foreground=green]:text-success data-[ansi-foreground=yellow]:text-warning data-[ansi-foreground=blue]:text-[var(--info,var(--primary))] data-[ansi-foreground=magenta]:text-[var(--chart-4,var(--primary))] data-[ansi-foreground=cyan]:text-[var(--chart-5,var(--info,var(--primary)))] data-[ansi-foreground=white]:text-foreground data-[ansi-background=black]:bg-muted data-[ansi-background=red]:bg-destructive/20 data-[ansi-background=green]:bg-success/20 data-[ansi-background=yellow]:bg-warning/20 data-[ansi-background=blue]:bg-[var(--info,var(--primary))]/20 data-[ansi-background=magenta]:bg-[var(--chart-4,var(--primary))]/20 data-[ansi-background=cyan]:bg-[var(--chart-5,var(--info,var(--primary)))]/20 data-[ansi-background=white]:bg-foreground/20"
    data-ansi-foreground={segment.foreground}
    data-ansi-background={segment.background}
    data-ansi-bold={segment.bold || undefined}
    data-ansi-dim={segment.dim || undefined}
    data-ansi-italic={segment.italic || undefined}
    data-ansi-underline={segment.underline || undefined}
    data-ansi-strikethrough={segment.strikethrough || undefined}
  >{segment.text}</span>
{/each}
