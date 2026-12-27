<script lang="ts">
  import { captureAdminContext, type AppListItem } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { LayoutGrid, ExternalLink } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import { resolveIcon } from '../icons.js';

  interface Props {
    appList: readonly AppListItem[];
    title?: string | undefined;
    onNavigate?: ((path: string) => void) | undefined;
  }

  let { appList, title, onNavigate }: Props = $props();

  const i18n = useTranslation();
  const adminContext = (() => {
    try { return captureAdminContext(); } catch { return undefined; }
  })();

  let open = $state(false);
  const resolvedTitle = $derived(
    title ?? (i18n.locale.toLowerCase().startsWith('zh') ? '应用切换' : 'Applications'),
  );

  interface AppGroup {
    name: string | null;
    items: readonly AppListItem[];
  }

  const groupedApps = $derived.by<AppGroup[]>(() => {
    const groups: AppGroup[] = [];
    const map = new Map<string | null, AppListItem[]>();
    for (const item of appList) {
      const key = item.group ?? null;
      let bucket = map.get(key);
      if (!bucket) {
        bucket = [];
        map.set(key, bucket);
        groups.push({ name: key, items: bucket });
      }
      bucket.push(item);
    }
    return groups;
  });

  function isImageIcon(icon: unknown): icon is string {
    return typeof icon === 'string' && (/^(?:https?:|data:|\/)/i.test(icon) || icon.includes('.'));
  }

  function isExternalTarget(item: AppListItem): boolean {
    const dest = item.url ?? item.href ?? '';
    return item.target === '_blank' || /^https?:\/\//i.test(dest);
  }

  function handleSelect(event: MouseEvent, item: AppListItem): void {
    const dest = item.url ?? item.href;
    const external = isExternalTarget(item);
    item.onClick?.();
    if (!dest) {
      event.preventDefault();
      open = false;
      return;
    }
    if (!external) {
      event.preventDefault();
      if (onNavigate) onNavigate(dest);
      else if (adminContext) void adminContext.navigate(dest);
      open = false;
    } else {
      open = false;
    }
  }
</script>

{#if appList.length > 0}
  <Popover.Root bind:open>
    <Popover.Trigger>
      {#snippet child({ props })}
        <Button
          {...props}
          type="button"
          variant="ghost"
          size="icon-sm"
          class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          data-svadmin-app-list-trigger
          aria-label={resolvedTitle}
          title={resolvedTitle}
        >
          <LayoutGrid class="h-4 w-4" aria-hidden="true" />
        </Button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content align="start" sideOffset={8} class="w-80 p-3" data-svadmin-app-list-popover>
      <div class="mb-2 border-b border-border pb-2 text-xs font-semibold text-foreground">
        {resolvedTitle}
      </div>
      <div class="max-h-80 space-y-3 overflow-y-auto">
        {#each groupedApps as group (group.name ?? '__default__')}
          <div class="space-y-1.5">
            {#if group.name}
              <div class="px-1 text-xs font-medium text-muted-foreground">{group.name}</div>
            {/if}
            <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {#each group.items as item (`${item.title}-${item.url ?? item.href ?? ''}`)}
                {@const dest = item.url ?? item.href}
                {@const external = isExternalTarget(item)}
                {@const resolvedHref = dest ? (external ? dest : (adminContext ? adminContext.formatLink(dest) : dest)) : undefined}
                <a
                  href={resolvedHref ?? '#'}
                  target={external ? (item.target ?? '_blank') : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  data-svadmin-app-list-item={item.title}
                  onclick={(e) => handleSelect(e, item)}
                  class="flex items-start gap-2.5 rounded-md border border-transparent p-2 text-start transition-colors hover:border-border hover:bg-accent/60"
                >
                  <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-primary">
                    {#if isImageIcon(item.icon)}
                      <img src={item.icon} alt="" class="h-5 w-5 rounded object-cover" />
                    {:else if item.icon && typeof item.icon !== 'string'}
                      {@const Comp = item.icon}
                      <Comp class="h-4 w-4" aria-hidden="true" />
                    {:else}
                      {@const FallbackIcon = typeof item.icon === 'string' ? resolveIcon(item.icon, LayoutGrid) : LayoutGrid}
                      <FallbackIcon class="h-4 w-4" aria-hidden="true" />
                    {/if}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1 text-xs font-medium text-foreground">
                      <span class="truncate">{item.title}</span>
                      {#if external}
                        <ExternalLink class="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                      {/if}
                    </div>
                    {#if item.desc}
                      <p class="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.desc}</p>
                    {/if}
                  </div>
                </a>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </Popover.Content>
  </Popover.Root>
{/if}
