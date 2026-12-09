<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { AlertTriangle, Loader2, RefreshCw } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import {
    mountRemoteMicroApp,
    type MountRemoteMicroAppOptions,
    type MountedRemoteMicroApp,
    type SandboxWindowOptions,
  } from '@svadmin/core/micro-app';
  import { Button } from './ui/button/index.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';

  export type MicroAppStatus = 'idle' | 'loading' | 'mounted' | 'error';

  interface Props {
    entry: string;
    name?: string | undefined;
    basename?: string | undefined;
    sandbox?: boolean | SandboxWindowOptions | undefined;
    cssScope?: boolean | string | undefined;
    props?: Record<string, unknown> | undefined;
    globalName?: string | undefined;
    timeoutMs?: number | undefined;
    fetchImpl?: typeof fetch | undefined;
    importModule?: MountRemoteMicroAppOptions['importModule'] | undefined;
    loadingFallback?: Snippet | undefined;
    errorFallback?: Snippet<[{ error: Error; retry: () => void }]> | undefined;
    class?: string | undefined;
    onMount?: ((handle: MountedRemoteMicroApp) => void) | undefined;
    onUnmount?: (() => void) | undefined;
    onError?: ((error: Error) => void) | undefined;
  }

  let {
    entry,
    name,
    basename,
    sandbox = true,
    cssScope = true,
    props: appProps,
    globalName,
    timeoutMs,
    fetchImpl,
    importModule,
    loadingFallback,
    errorFallback,
    class: className = '',
    onMount: onAppMount,
    onUnmount: onAppUnmount,
    onError: onAppError,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));

  function microAppText(key: string, en: string, zh: string): string {
    const overridden = config.localeMessages?.[key];
    if (overridden !== undefined) return overridden;
    const target = activeLocale.trim().toLowerCase();
    const current = i18n.locale?.trim().toLowerCase();
    const direct = !target || !current || target === current;
    const translated = direct ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) return translated;
    return target.startsWith('zh') ? zh : en;
  }

  const loadingText = $derived(microAppText('microApp.loading', 'Loading micro-app…', '正在加载微应用…'));
  const errorTitleText = $derived(microAppText('microApp.error', 'Failed to load micro-app', '微应用加载失败'));
  const retryText = $derived(microAppText('common.retry', 'Retry', '重试'));

  const resolvedName = $derived(name?.trim() || 'micro-app');
  let containerEl = $state<HTMLDivElement | null>(null);
  let status = $state<MicroAppStatus>('idle');
  let error = $state<Error | null>(null);
  let reloadTick = $state(0);

  let activeHandle: MountedRemoteMicroApp | null = null;
  let lastUpdatedHandle: MountedRemoteMicroApp | null = null;
  let prevMountParams: unknown[] | null = null;
  let activeEpoch = 0;
  let activeAbort: AbortController | null = null;
  let destroyed = false;

  async function teardownActive(notifyUnmount: boolean): Promise<void> {
    activeAbort?.abort();
    activeAbort = null;
    const prev = activeHandle;
    activeHandle = null;
    lastUpdatedHandle = null;
    if (prev) {
      try {
        await prev.unmount();
      } finally {
        if (notifyUnmount) onAppUnmount?.();
      }
    }
  }

  function buildScopeSelector(): string | undefined {
    if (cssScope === false) return ' ';
    if (typeof cssScope === 'string' && cssScope.trim()) return cssScope.trim();
    return undefined;
  }

  function buildMergedProps(): Record<string, unknown> {
    return {
      ...(appProps ?? {}),
      ...(basename !== undefined ? { basename } : {}),
    };
  }

  export function reload(): void {
    reloadTick += 1;
  }

  $effect(() => {
    const host = containerEl;
    const currentEntry = entry;
    const currentName = resolvedName;
    const currentBasename = basename;
    const currentSandbox = sandbox;
    const currentScopeSelector = buildScopeSelector();
    const currentGlobalName = globalName;
    const currentTimeoutMs = timeoutMs;
    const currentFetchImpl = fetchImpl;
    const currentImportModule = importModule;
    void reloadTick;

    if (!host || !currentEntry.trim()) return;

    const mountParams = [
      host,
      currentEntry,
      currentName,
      currentBasename,
      currentSandbox,
      currentScopeSelector,
      currentGlobalName,
      currentTimeoutMs,
      currentFetchImpl,
      currentImportModule,
      reloadTick,
    ];
    if (
      prevMountParams
      && prevMountParams.length === mountParams.length
      && prevMountParams.every((val, idx) => Object.is(val, mountParams[idx]))
    ) {
      return;
    }
    prevMountParams = mountParams;

    const epoch = ++activeEpoch;
    const controller = new AbortController();
    const initialProps = untrack(() => buildMergedProps());

    status = 'loading';
    error = null;

    void (async () => {
      await teardownActive(true);
      if (destroyed || epoch !== activeEpoch) return;
      activeAbort = controller;

      try {
        const handle = await mountRemoteMicroApp(currentEntry, {
          name: currentName,
          container: host,
          props: initialProps,
          signal: controller.signal,
          ...(currentBasename !== undefined ? { route: currentBasename } : {}),
          ...(currentSandbox === false
            ? { sandbox: false }
            : typeof currentSandbox === 'object'
              ? { sandbox: currentSandbox }
              : {}),
          ...(currentScopeSelector !== undefined ? { scopeSelector: currentScopeSelector } : {}),
          ...(currentGlobalName !== undefined ? { globalName: currentGlobalName } : {}),
          ...(currentTimeoutMs !== undefined ? { timeoutMs: currentTimeoutMs } : {}),
          ...(currentFetchImpl !== undefined ? { fetchImpl: currentFetchImpl } : {}),
          ...(currentImportModule !== undefined ? { importModule: currentImportModule } : {}),
        });

        if (destroyed || epoch !== activeEpoch) {
          await handle.unmount();
          return;
        }

        activeHandle = handle;
        status = 'mounted';
        onAppMount?.(handle);
      } catch (cause) {
        if (destroyed || epoch !== activeEpoch || controller.signal.aborted) return;
        const normalized = cause instanceof Error ? cause : new Error(String(cause));
        error = normalized;
        status = 'error';
        onAppError?.(normalized);
      }
    })();
  });

  $effect(() => {
    const nextProps = buildMergedProps();
    if (status !== 'mounted' || !activeHandle) return;
    if (lastUpdatedHandle !== activeHandle) {
      lastUpdatedHandle = activeHandle;
      return;
    }
    void activeHandle.update(nextProps).catch((cause) => {
      if (destroyed) return;
      const normalized = cause instanceof Error ? cause : new Error(String(cause));
      error = normalized;
      status = 'error';
      onAppError?.(normalized);
    });
  });

  onDestroy(() => {
    destroyed = true;
    activeEpoch += 1;
    void teardownActive(true);
  });
</script>

<div
  class={cn('svadmin-micro-app relative w-full min-w-0', className)}
  data-svadmin-component="MicroApp"
  data-micro-app-name={resolvedName}
  data-micro-app-status={status}
  data-micro-app-basename={basename}
>
  {#if status === 'loading'}
    <div
      role="status"
      data-micro-app-loading
      class="flex min-h-24 items-center justify-center gap-2 rounded-sm border border-border bg-card px-4 py-6 text-xs text-muted-foreground"
    >
      {#if loadingFallback}
        {@render loadingFallback()}
      {:else}
        <Loader2 class="size-4 animate-spin" aria-hidden="true" />
        <span>{loadingText}</span>
      {/if}
    </div>
  {:else if status === 'error' && error}
    <div
      role="alert"
      data-micro-app-error
      class="flex flex-col items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive"
    >
      {#if errorFallback}
        {@render errorFallback({ error, retry: reload })}
      {:else}
        <div class="flex items-center gap-1.5 font-medium">
          <AlertTriangle class="size-4 shrink-0" aria-hidden="true" />
          <span>{errorTitleText}</span>
        </div>
        <p class="m-0 text-foreground">{error.message}</p>
        <Button type="button" variant="outline" size="sm" onclick={reload}>
          <RefreshCw class="me-1 size-3.5" aria-hidden="true" />
          {retryText}
        </Button>
      {/if}
    </div>
  {/if}

  <div
    bind:this={containerEl}
    class={cn('svadmin-micro-app__host w-full min-w-0', status === 'error' && 'hidden')}
    data-micro-app-container={resolvedName}
  ></div>
</div>
