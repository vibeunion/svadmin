<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Users } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';

  export interface PresenceUser {
    id: string;
    name: string;
    avatar?: string | undefined;
    role?: string | undefined;
    status?: 'online' | 'viewing' | 'editing' | 'idle' | undefined;
    lastActive?: string | number | undefined;
  }

  export interface PresenceAvatarGroupProps {
    users?: PresenceUser[] | undefined;
    maxVisible?: number | undefined;
    maxCount?: number | undefined;
    maxPopoverTrigger?: 'hover' | 'click' | undefined;
    shape?: 'circle' | 'square' | undefined;
    label?: string | undefined;
    size?: 'sm' | 'md' | 'lg' | 'mini' | 'small' | 'default' | 'large' | undefined;
    zIndexAscend?: boolean | undefined;
    showStatusDot?: boolean | undefined;
    class?: string | undefined;
    onuserclick?: ((user: PresenceUser) => void) | undefined;
    children?: Snippet | undefined;
  }

  let {
    users = [],
    maxVisible,
    maxCount,
    maxPopoverTrigger = 'hover',
    shape = 'circle',
    label,
    size = 'md',
    zIndexAscend = false,
    showStatusDot = true,
    class: className = '',
    onuserclick,
    children,
  }: PresenceAvatarGroupProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );

  function statusLabel(status?: unknown): string {
    switch (status) {
      case 'editing':
        return componentText(i18n, effectiveLocale, 'presence.statusEditing', config.localeMessages);
      case 'viewing':
        return componentText(i18n, effectiveLocale, 'presence.statusViewing', config.localeMessages);
      case 'idle':
        return componentText(i18n, effectiveLocale, 'presence.statusIdle', config.localeMessages);
      case 'online':
      default:
        return componentText(i18n, effectiveLocale, 'presence.statusOnline', config.localeMessages);
    }
  }

  let popoverOpen = $state(false);
  let composableEl = $state<HTMLDivElement | null>(null);
  let composableHiddenLabels = $state<string[]>([]);
  const shapeClass = $derived(shape === 'square' ? 'rounded-md' : 'rounded-full');

  const isComposableMode = $derived(Boolean(children && users.length === 0));
  const effectiveMax = $derived(maxVisible ?? maxCount ?? 4);
  const visibleUsers = $derived(users.slice(0, effectiveMax));
  const hiddenCount = $derived(
    isComposableMode ? composableHiddenLabels.length : Math.max(0, users.length - effectiveMax),
  );
  const hiddenUsers = $derived(
    isComposableMode
      ? composableHiddenLabels.map((name, idx) => ({ id: `overflow-${idx}`, name }))
      : users.slice(effectiveMax),
  );

  $effect(() => {
    if (!isComposableMode || !composableEl) {
      composableHiddenLabels = [];
      return;
    }
    const syncComposableOverflow = () => {
      if (!composableEl) return;
      const childrenNodes = Array.from(composableEl.children).filter(
        (el): el is HTMLElement =>
          el instanceof HTMLElement && !el.hasAttribute('data-svadmin-avatar-overflow-wrapper'),
      );
      const overflowNames: string[] = [];
      const visibleCount = Math.min(childrenNodes.length, effectiveMax);
      childrenNodes.forEach((node, idx) => {
        if (idx >= effectiveMax) {
          node.style.display = 'none';
          node.style.zIndex = '';
          node.setAttribute('data-avatar-truncated', 'true');
          const imgAlt = node.querySelector('img')?.getAttribute('alt');
          const userFallback = componentText(i18n, effectiveLocale, 'presence.userFallback', config.localeMessages).replaceAll('{index}', String(idx + 1));
          const label = node.getAttribute('aria-label') || imgAlt || node.textContent?.trim() || userFallback;
          overflowNames.push(label);
        } else {
          node.style.display = '';
          node.style.zIndex = zIndexAscend ? String(idx + 1) : String(visibleCount - idx);
          node.removeAttribute('data-avatar-truncated');
        }
      });
      composableHiddenLabels = overflowNames;
    };
    syncComposableOverflow();
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => syncComposableOverflow());
      observer.observe(composableEl, { childList: true });
      return () => observer.disconnect();
    }
  });

  const normalizedSize = $derived<'sm' | 'md' | 'lg'>(
    size === 'mini' || size === 'small' || size === 'sm'
      ? 'sm'
      : size === 'large' || size === 'lg'
        ? 'lg'
        : 'md'
  );

  $effect(() => {
    if (!popoverOpen || maxPopoverTrigger !== 'click' || typeof document === 'undefined') return;
    const onDocPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-svadmin-avatar-overflow-wrapper="true"]')) {
        popoverOpen = false;
      }
    };
    const onDocKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') popoverOpen = false;
    };
    document.addEventListener('pointerdown', onDocPointerDown);
    document.addEventListener('keydown', onDocKeydown);
    return () => {
      document.removeEventListener('pointerdown', onDocPointerDown);
      document.removeEventListener('keydown', onDocKeydown);
    };
  });

  const sizeMap = {
    sm: 'h-6 w-6 text-[10px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
  };

  const dotSizeMap = {
    sm: 'h-1.5 w-1.5',
    md: 'h-2 w-2',
    lg: 'h-2.5 w-2.5',
  };

  function getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || (name.trim().charAt(0) || 'U').toUpperCase();
  }

  function getStatusIndicator(status?: PresenceUser['status']) {
    switch (status) {
      case 'editing':
        return 'bg-warning ring-warning/30';
      case 'idle':
        return 'bg-muted-foreground ring-muted-foreground/30';
      case 'viewing':
      case 'online':
      default:
        return 'bg-success ring-success/30';
    }
  }
</script>

<div
  class={cn('inline-flex items-center gap-2 text-xs select-none', className)}
  data-svadmin-component="PresenceAvatarGroup"
>
  {#if label}
    <span class="text-muted-foreground flex items-center gap-1 font-medium">
      <Users class="h-3.5 w-3.5" />
      {label}:
    </span>
  {/if}

  <div
    bind:this={composableEl}
    class="flex items-center -space-x-2 overflow-visible py-1"
    data-svadmin-avatar-group-composable={isComposableMode ? 'true' : undefined}
    data-group-size={normalizedSize}
    data-z-index-ascend={zIndexAscend ? 'true' : undefined}
  >
    {#if isComposableMode}
      {@render children?.()}
    {:else}
    {#each visibleUsers as user, idx (user.id)}
      {@const tooltip = `${user.name}${user.role ? ` (${user.role})` : ''} · ${statusLabel(user.status)}`}
      {@const itemZ = zIndexAscend ? idx + 1 : visibleUsers.length - idx}
      <button
        type="button"
        class={cn(
          'relative inline-flex shrink-0 items-center justify-center border-2 border-background bg-muted font-semibold text-foreground shadow-xs transition-all hover:z-20 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary',
          shapeClass,
          sizeMap[normalizedSize]
        )}
        style={`z-index: ${itemZ};`}
        title={tooltip}
        aria-label={tooltip}
        onclick={() => onuserclick?.(user)}
        data-svadmin-presence-user={user.id}
      >
        {#if user.avatar}
          <img src={user.avatar} alt={user.name} class={cn('h-full w-full object-cover', shapeClass)} />
        {:else}
          <span>{getInitials(user.name)}</span>
        {/if}

        <!-- Status Dot Indicator -->
        {#if showStatusDot && user.status}
          <span
            class={cn(
              'absolute bottom-0 end-0 rounded-full ring-2 ring-background',
              dotSizeMap[normalizedSize],
              getStatusIndicator(user.status)
            )}
          >
            {#if user.status === 'editing'}
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-warning opacity-75"></span>
            {/if}
          </span>
        {/if}
      </button>
    {/each}

    {/if}

    {#if hiddenCount > 0}
      <div
        role="group"
        class="relative inline-block"
        data-svadmin-avatar-overflow-wrapper="true"
        onmouseenter={() => { if (maxPopoverTrigger === 'hover') popoverOpen = true; }}
        onmouseleave={() => { if (maxPopoverTrigger === 'hover') popoverOpen = false; }}
      >
        <button
          type="button"
          class={cn(
            'relative inline-flex shrink-0 items-center justify-center border-2 border-background bg-secondary font-medium text-secondary-foreground shadow-xs transition-transform hover:scale-105',
            shapeClass,
            sizeMap[normalizedSize]
          )}
          title={hiddenUsers.map((u) => u.name).join(', ')}
          aria-label={componentText(i18n, effectiveLocale, 'presence.moreUsers', config.localeMessages).replaceAll('{count}', String(hiddenCount))}
          aria-expanded={popoverOpen}
          data-svadmin-presence-overflow={hiddenCount}
          onclick={() => { if (maxPopoverTrigger === 'click') popoverOpen = !popoverOpen; }}
        >
          +{hiddenCount}
        </button>
        {#if popoverOpen}
          <div class="absolute end-0 top-full z-40 mt-1.5 min-w-44 rounded-md border border-border bg-popover p-2 text-xs text-popover-foreground shadow-md" data-svadmin-presence-popover>
            {#each hiddenUsers as extraUser (extraUser.id)}
              <div class="flex items-center justify-between gap-2 py-1">
                <span class="truncate font-medium">{extraUser.name}</span>
                {#if 'status' in extraUser && typeof extraUser.status === 'string'}
                  <span class="text-[11px] text-muted-foreground">{statusLabel(extraUser.status)}</span>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
