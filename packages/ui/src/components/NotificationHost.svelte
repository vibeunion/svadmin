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
  <div
    class="svadmin-notification-host"
    data-placement={group.placement}
    style={hostOffsetStyle(group.placement)}
    aria-label={group.placement === 'top-right' ? noticeRegionLabel : `${noticeRegionLabel} ${group.placement}`}
    aria-live="polite"
  >
    {#each group.items as item (item.id)}
      <section
        class="svadmin-notification-host__item"
        data-tone={item.tone}
        data-key={item.key}
        role="status"
        onmouseenter={() => { if (item.pauseOnHover) controller.pauseTimer(item.id); }}
        onmouseleave={() => { if (item.pauseOnHover) controller.resumeTimer(item.id); }}
      >
        <span class="svadmin-notification-host__icon mt-0.5 shrink-0" aria-hidden="true">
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
        <div class="svadmin-notification-host__content">
          {#if item.onClick}
            <button
              type="button"
              class="svadmin-notification-host__trigger block w-full cursor-pointer border-0 bg-transparent p-0 text-start"
              onclick={() => item.onClick?.()}
            >
              <div class="svadmin-notification-host__title">
                {#if typeof item.title === 'string'}{item.title}{:else}{@render item.title()}{/if}
              </div>
              {#if item.description}
                <div class="svadmin-notification-host__description">
                  {#if typeof item.description === 'string'}{item.description}{:else}{@render item.description()}{/if}
                </div>
              {/if}
            </button>
          {:else}
            <div class="svadmin-notification-host__title">
              {#if typeof item.title === 'string'}{item.title}{:else}{@render item.title()}{/if}
            </div>
            {#if item.description}
              <div class="svadmin-notification-host__description">
                {#if typeof item.description === 'string'}{item.description}{:else}{@render item.description()}{/if}
              </div>
            {/if}
          {/if}
          {#if item.btn}
            <div class="mt-2">{@render item.btn(() => controller.close(item.id))}</div>
          {:else if item.actionLabel && item.onAction}
            <button type="button" class="svadmin-notification-host__action" onclick={() => { item.onAction?.(); controller.close(item.id); }}>{item.actionLabel}</button>
          {/if}
        </div>
        {#if item.closable !== false}
          <button type="button" class="svadmin-notification-host__close" aria-label={closeLabel} onclick={() => controller.close(item.id)}>
            <X size={14} aria-hidden="true" />
          </button>
        {/if}
      </section>
    {/each}
  </div>
{/each}

<style>
  .svadmin-notification-host { position: fixed; z-index: calc(var(--svadmin-z-index-base, 1000) + 3); inset-block-start: 20px; inset-inline-end: 20px; display: grid; width: min(340px, calc(100vw - 40px)); gap: 20px; pointer-events: none; }
  .svadmin-notification-host[data-placement='top-left'] { inset-inline-start: 20px; inset-inline-end: auto; }
  .svadmin-notification-host[data-placement='bottom-right'] { inset-block-start: auto; inset-block-end: 20px; }
  .svadmin-notification-host[data-placement='bottom-left'] { inset-block-start: auto; inset-block-end: 20px; inset-inline-start: 20px; inset-inline-end: auto; }
  .svadmin-notification-host[data-placement='top'] { left: 50%; right: auto; transform: translateX(-50%); }
  .svadmin-notification-host[data-placement='bottom'] { inset-block-start: auto; inset-block-end: 20px; left: 50%; right: auto; transform: translateX(-50%); }
  .svadmin-notification-host__item { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; width: 340px; max-width: 100%; padding: 20px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); color: var(--foreground); box-shadow: var(--svadmin-shadow-notification, 0 4px 12px rgb(0 0 0 / 0.15)); pointer-events: auto; animation: svadmin-notification-enter 200ms var(--svadmin-motion-easing, cubic-bezier(0.16, 1, 0.3, 1)); }
  @keyframes svadmin-notification-enter { from { opacity: 0; transform: translateY(-8px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @media (prefers-reduced-motion: reduce) { .svadmin-notification-host__item { animation: none; } }
  .svadmin-notification-host__item[data-tone='info'] .svadmin-notification-host__icon { color: var(--info); }
  .svadmin-notification-host__item[data-tone='success'] .svadmin-notification-host__icon { color: var(--success); }
  .svadmin-notification-host__item[data-tone='warning'] .svadmin-notification-host__icon { color: var(--warning); }
  .svadmin-notification-host__item[data-tone='danger'] .svadmin-notification-host__icon { color: var(--destructive); }
  .svadmin-notification-host__title { margin: 0 0 4px; font-size: var(--svadmin-text-section); font-weight: 500; }
  .svadmin-notification-host__description { margin: 0; color: var(--foreground); font-size: var(--svadmin-text-body); line-height: 1.5715; }
  .svadmin-notification-host__action { margin-block-start: var(--svadmin-space-2); padding: 0; border: 0; background: transparent; color: var(--primary); font-size: var(--svadmin-text-body); font-weight: 500; cursor: pointer; }
  .svadmin-notification-host__close { align-self: start; width: 1.5rem; height: 1.5rem; padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--muted-foreground); cursor: pointer; }
  .svadmin-notification-host__close:hover { background: var(--muted); color: var(--foreground); }
  .svadmin-notification-host__close:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
</style>
