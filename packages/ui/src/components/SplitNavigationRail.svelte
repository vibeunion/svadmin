<script lang="ts">
  import type { MenuItem } from '@svadmin/core';
  import { resolveIcon } from '../icons.js';
  import { Settings } from '@lucide/svelte';
  import * as Tooltip from './ui/tooltip/index.js';
  import { useTranslation } from '@svadmin/core/i18n';

  interface Props {
    items: MenuItem[];
    activeRootName?: string | null;
    onSelectRoot: (item: MenuItem) => void;
    label?: string;
  }

  let {
    items,
    activeRootName = null,
    onSelectRoot,
    label = 'Primary navigation',
  }: Props = $props();

  const i18n = useTranslation();

  function resolveItemLabel(item: MenuItem): string {
    return item.label ?? i18n.t(`menu.${item.name}`);
  }
</script>

<nav
  data-svadmin-split-rail
  aria-label={label}
  class="svadmin-split-rail flex w-16 shrink-0 flex-col items-center gap-2 border-e border-border/50 bg-sidebar py-4 px-2"
>
  {#each items as item (item.name)}
    {@const active = activeRootName === item.name}
    {@const ItemIcon = (typeof item.icon === 'string' ? resolveIcon(item.icon, Settings) : item.icon) ?? resolveIcon(item.name, Settings) ?? Settings}
    {@const itemLabel = resolveItemLabel(item)}
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <button
            {...props}
            type="button"
            class="svadmin-split-rail__item flex h-11 w-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium transition-colors {active ? 'bg-sidebar-accent text-primary shadow-xs' : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
            aria-label={itemLabel}
            aria-current={active ? 'page' : undefined}
            data-active={active ? 'true' : undefined}
            data-split-root={item.name}
            onclick={() => onSelectRoot(item)}
          >
            <ItemIcon class="h-4 w-4 shrink-0" />
            <span class="max-w-full truncate px-0.5 leading-none">{itemLabel}</span>
          </button>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side="right">{itemLabel}</Tooltip.Content>
    </Tooltip.Root>
  {/each}
</nav>
