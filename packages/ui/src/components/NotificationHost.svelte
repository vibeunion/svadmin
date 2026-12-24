<script lang="ts">
  import { CheckCircle2, Info, AlertTriangle, XCircle, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useNotificationController, type NotificationPlacement } from '../notifications.svelte.js';

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const noticeRegionLabel = $derived(componentText(i18n, activeLocale, 'notificationHost.regionLabel', config.localeMessages));
  const closeLabel = $derived(componentText(i18n, activeLocale, 'common.close', config.localeMessages));

  const placements: NotificationPlacement[] = ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'top', 'bottom'];
  const controller = useNotificationController();
  const hostConfig = $derived(controller.getConfig?.() ?? {});
  const stackThreshold = $derived.by<number | null>(() => {
    if (!hostConfig.stack) return null;
    if (hostConfig.stack === true) return 3;
    const t = hostConfig.stack.threshold;
    return typeof t === 'number' && t > 0 ? t : 3;
  });
  let expandedPlacements = $state<Record<string, boolean>>({});
  const groups = $derived(placements
    .map((placement) => ({
      placement,
      items: controller.items.filter((item) => item.placement === placement),
    }))
    .filter((group) => group.items.length > 0));
  function hostOffsetStyle(placement: NotificationPlacement): string | undefined {
    if (placement.startsWith('top') && hostConfig.top !== undefined) {
      return `inset-block-start: ${hostConfig.top}px;`;
    }
    if (placement.startsWith('bottom') && hostConfig.bottom !== undefined) {
      return `inset-block-end: ${hostConfig.bottom}px;`;
    }
    return undefined;
  }
</script>

{#each groups as group (group.placement)}
  {@const isStacked = stackThreshold !== null && group.items.length > stackThreshold && !expandedPlacements[group.placement]}
  <div
    class="svadmin-notification-host pointer-events-none fixed top-5 end-5 z-[calc(var(--svadmin-z-index-base,1000)+3)] grid w-[min(var(--svadmin-notification-width,340px),calc(100vw-40px))] {isStacked ? 'gap-0' : 'gap-5'} data-[placement=top-left]:start-5 data-[placement=top-left]:end-auto data-[placement=bottom-right]:top-auto data-[placement=bottom-right]:bottom-5 data-[placement=bottom-left]:top-auto data-[placement=bottom-left]:bottom-5 data-[placement=bottom-left]:start-5 data-[placement=bottom-left]:end-auto data-[placement=top]:left-1/2 data-[placement=top]:right-auto data-[placement=top]:-translate-x-1/2 data-[placement=bottom]:top-auto data-[placement=bottom]:bottom-5 data-[placement=bottom]:left-1/2 data-[placement=bottom]:right-auto data-[placement=bottom]:-translate-x-1/2"
    role="region"
    data-placement={group.placement}
    data-stacked={isStacked ? 'true' : undefined}
    style={hostOffsetStyle(group.placement)}
    aria-label={group.placement === 'top-right' ? noticeRegionLabel : `${noticeRegionLabel} ${group.placement}`}
    aria-live="polite"
    onmouseenter={() => { if (stackThreshold !== null) expandedPlacements = { ...expandedPlacements, [group.placement]: true }; }}
    onmouseleave={() => { if (stackThreshold !== null) expandedPlacements = { ...expandedPlacements, [group.placement]: false }; }}
  >
    {#each group.items as item, itemIdx (item.id)}
      {@const depth = isStacked ? Math.min(itemIdx, 3) : 0}
      {@const progressToneClass = item.tone === 'success' ? 'bg-success' : item.tone === 'warning' ? 'bg-warning' : item.tone === 'danger' ? 'bg-destructive' : 'bg-primary'}
      {@const iconToneClass = item.tone === 'success' ? 'text-success' : item.tone === 'warning' ? 'text-warning' : item.tone === 'danger' ? 'text-destructive' : 'text-info'}
      <section
        class="svadmin-notification-host__item group pointer-events-auto relative grid w-[var(--svadmin-notification-width,340px)] max-w-full grid-cols-[auto_minmax(0,1fr)_auto] gap-2.5 overflow-hidden rounded-[var(--svadmin-notification-radius,var(--radius))] border border-[var(--svadmin-notification-border-color,var(--border))] bg-[var(--svadmin-notification-bg,var(--card))] p-[var(--svadmin-notification-padding,20px)] text-foreground shadow-lg transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none {depth === 1 ? '-mt-[4.25rem] scale-[0.96] opacity-90' : depth === 2 ? '-mt-[4.25rem] scale-[0.92] opacity-80' : depth >= 3 ? 'pointer-events-none -mt-[4.25rem] scale-[0.88] opacity-0' : ''}"
        data-tone={item.tone}
        data-key={item.key}
        data-stack-depth={isStacked ? depth : undefined}
        data-show-progress={item.showProgress && item.duration > 0 ? 'true' : undefined}
        role="status"
        onmouseenter={() => { if (item.pauseOnHover) controller.pauseTimer(item.id); }}
        onmouseleave={() => { if (item.pauseOnHover) controller.resumeTimer(item.id); }}
      >
        <span class="svadmin-notification-host__icon mt-0.5 shrink-0 {iconToneClass}" aria-hidden="true">
          {#if item.icon}
            {@render item.icon()}
          {:else if item.tone === 'success'}
            <CheckCircle2 size={16} class="text-success" />
          {:else if item.tone === 'warning'}
            <AlertTriangle size={16} class="text-warning" />
          {:else if item.tone === 'danger'}
            <XCircle size={16} class="text-destructive" />
          {:else}
            <Info size={16} class="text-primary" />
          {/if}
        </span>
        <div class="svadmin-notification-host__content min-w-0">
          {#if item.onClick}
            <button
              type="button"
              class="svadmin-notification-host__trigger block w-full cursor-pointer border-0 bg-transparent p-0 text-start"
              onclick={() => item.onClick?.()}
            >
              <div class="svadmin-notification-host__title mb-1 text-[length:var(--svadmin-text-section)] font-medium">
                {#if typeof item.title === 'string'}{item.title}{:else}{@render item.title()}{/if}
              </div>
              {#if item.description}
                <div class="svadmin-notification-host__description m-0 text-[length:var(--svadmin-text-body)] leading-[1.5715] text-foreground">
                  {#if typeof item.description === 'string'}{item.description}{:else}{@render item.description()}{/if}
                </div>
              {/if}
            </button>
          {:else}
            <div class="svadmin-notification-host__title mb-1 text-[length:var(--svadmin-text-section)] font-medium">
              {#if typeof item.title === 'string'}{item.title}{:else}{@render item.title()}{/if}
            </div>
            {#if item.description}
              <div class="svadmin-notification-host__description m-0 text-[length:var(--svadmin-text-body)] leading-[1.5715] text-foreground">
                {#if typeof item.description === 'string'}{item.description}{:else}{@render item.description()}{/if}
              </div>
            {/if}
          {/if}
          {#if item.btn}
            <div class="mt-2">{@render item.btn(() => controller.close(item.id))}</div>
          {:else if item.actionLabel && item.onAction}
            <button
              type="button"
              class="svadmin-notification-host__action mt-[var(--svadmin-space-2)] cursor-pointer border-0 bg-transparent p-0 text-[length:var(--svadmin-text-body)] font-medium text-primary hover:underline"
              onclick={() => { item.onAction?.(); controller.close(item.id); }}
            >{item.actionLabel}</button>
          {/if}
        </div>
        {#if item.closable !== false}
          <button
            type="button"
            class="svadmin-notification-host__close inline-flex size-6 cursor-pointer items-center justify-center self-start rounded-[var(--radius-sm)] border-0 bg-transparent p-0 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
            aria-label={closeLabel}
            onclick={() => controller.close(item.id)}
          >
            <X size={14} aria-hidden="true" />
          </button>
        {/if}
        {#if item.showProgress && item.duration > 0}
          <span
            class="svadmin-notification-host__progress absolute inset-x-0 bottom-0 h-0.5 origin-left transition-transform ease-linear {progressToneClass}"
            data-svadmin-notification-progress
            aria-hidden="true"
            style={`--svadmin-notice-duration: ${item.duration}ms;`}
          ></span>
        {/if}
      </section>
    {/each}
  </div>
{/each}
