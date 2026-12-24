<script module lang="ts">
  export type WebPreviewDevice = 'desktop' | 'tablet' | 'mobile';
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';
  import { ExternalLink, Globe, Monitor, RefreshCw, Smartphone, Tablet } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  interface Props {
    url?: string;
    defaultUrl?: string;
    srcdoc?: string;
    title?: string;
    device?: WebPreviewDevice;
    open?: boolean;
    editable?: boolean;
    sandbox?: string;
    class?: string;
    children?: Snippet;
    onurlchange?: (url: string) => void;
    onUrlChange?: (url: string) => void;
    onload?: () => void;
  }

  let {
    defaultUrl = '',
    url = $bindable(defaultUrl),
    srcdoc,
    title = 'Web preview',
    device = $bindable<WebPreviewDevice>('desktop'),
    open = $bindable(true),
    editable = true,
    sandbox = 'allow-scripts',
    class: className = '',
    children,
    onurlchange,
    onUrlChange,
    onload,
  }: Props = $props();

  import { provideWebPreviewContext, sanitizePreviewUrl } from './context.svelte.js';

  const previewId = $props.id();
  let draftUrl = $state(url);
  let revision = $state(0);
  let loading = $state(false);
  let consoleOpen = $state(false);
  let history = $state<string[]>(url ? [url] : []);
  let historyIndex = $state(url ? 0 : -1);
  const safeUrl = $derived(sanitizePreviewUrl(url));
  const invalidUrl = $derived(Boolean(url.trim()) && !safeUrl && !srcdoc);

  $effect(() => {
    draftUrl = url;
    if (url && history[historyIndex] !== url) {
      history = [...history.slice(0, historyIndex + 1), url];
      historyIndex = history.length - 1;
    }
  });
  $effect(() => { if (safeUrl || srcdoc) loading = true; });

  function navigateTo(nextUrl: string): boolean {
    const next = nextUrl.trim();
    if (next && !sanitizePreviewUrl(next)) return false;
    url = next;
    loading = Boolean(next || srcdoc);
    onurlchange?.(next);
    onUrlChange?.(next);
    return true;
  }

  function navigate() {
    navigateTo(draftUrl);
  }

  function reload() {
    loading = Boolean(safeUrl || srcdoc);
    revision += 1;
  }

  function back(): void { if (historyIndex <= 0) return; historyIndex -= 1; url = history[historyIndex] ?? ''; loading = Boolean(url || srcdoc); onurlchange?.(url); onUrlChange?.(url); }
  function forward(): void { if (historyIndex >= history.length - 1) return; historyIndex += 1; url = history[historyIndex] ?? ''; loading = Boolean(url || srcdoc); onurlchange?.(url); onUrlChange?.(url); }

  function handleLoad() {
    loading = false;
    onload?.();
  }

  provideWebPreviewContext(definedReactiveOptions({
    get url() { return url; },
    get safeUrl() { return safeUrl; },
    get srcdoc() { return srcdoc; },
    get sandbox() { return sandbox; },
    get title() { return title; },
    get loading() { return loading; },
    get revision() { return revision; },
    get consoleOpen() { return consoleOpen; },
    get canGoBack() { return historyIndex > 0; },
    get canGoForward() { return historyIndex < history.length - 1; },
    navigate: navigateTo,
    back,
    forward,
    reload,
    setConsoleOpen(nextOpen: boolean) { consoleOpen = nextOpen; },
    frameLoaded: handleLoad,
  }));
</script>

<section class={cn('svadmin-ai-web-preview overflow-hidden rounded-lg border border-border bg-card text-card-foreground', children ? 'svadmin-ai-web-preview--compound flex flex-col' : 'grid', className)} aria-labelledby={children ? undefined : `${previewId}-title`} data-slot="web-preview">
  {#if children}
    {@render children()}
  {:else}
  <header class="svadmin-ai-web-preview__toolbar grid min-h-12 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 border-b border-border px-3 py-2 max-[42rem]:grid-cols-[minmax(0,1fr)_auto]">
    <div class="svadmin-ai-web-preview__identity flex min-w-0 items-center gap-2"><span class="inline-flex flex-none text-primary" aria-hidden="true"><Globe size={16} /></span><h3 id={`${previewId}-title`} class="m-0 truncate text-[0.82rem] font-semibold">{title}</h3></div>
    <div class="svadmin-ai-web-preview__devices flex items-center gap-1 max-[42rem]:col-span-full max-[42rem]:row-start-2 max-[42rem]:justify-center" aria-label="Preview viewport">
      <button class="inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-muted-foreground [font:inherit] hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-border aria-pressed:bg-muted aria-pressed:text-foreground" type="button" aria-label="Desktop viewport" title="Desktop viewport" aria-pressed={device === 'desktop'} onclick={() => { device = 'desktop'; }}><Monitor size={15} aria-hidden="true" /></button>
      <button class="inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-muted-foreground [font:inherit] hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-border aria-pressed:bg-muted aria-pressed:text-foreground" type="button" aria-label="Tablet viewport" title="Tablet viewport" aria-pressed={device === 'tablet'} onclick={() => { device = 'tablet'; }}><Tablet size={15} aria-hidden="true" /></button>
      <button class="inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-muted-foreground [font:inherit] hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-border aria-pressed:bg-muted aria-pressed:text-foreground" type="button" aria-label="Mobile viewport" title="Mobile viewport" aria-pressed={device === 'mobile'} onclick={() => { device = 'mobile'; }}><Smartphone size={15} aria-hidden="true" /></button>
    </div>
    <div class="svadmin-ai-web-preview__actions flex items-center gap-1 justify-self-end max-[42rem]:col-start-2 max-[42rem]:row-start-1">
      <button class="inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-muted-foreground [font:inherit] hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-label="Reload preview" title="Reload preview" onclick={reload}><RefreshCw size={15} aria-hidden="true" /></button>
      {#if safeUrl}<a class="inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-muted-foreground [font:inherit] hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={safeUrl} target="_blank" rel="external noreferrer" aria-label="Open preview in new tab" title="Open preview in new tab"><ExternalLink size={15} aria-hidden="true" /></a>{/if}
      <button class="svadmin-ai-web-preview__text-button inline-flex h-[1.9rem] w-auto cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent px-2 text-xs text-muted-foreground [font:inherit] hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-expanded={open} aria-controls={`${previewId}-frame`} onclick={() => { open = !open; }}>{open ? 'Hide' : 'Show'}</button>
    </div>
  </header>

  {#if editable}
    <form class="svadmin-ai-web-preview__address flex gap-1.5 border-b border-border bg-muted px-3 py-2" onsubmit={(event) => { event.preventDefault(); navigate(); }}>
      <label class="svadmin-ai-web-preview__sr-only sr-only" for={`${previewId}-url`}>Preview URL</label>
      <input id={`${previewId}-url`} class="min-h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-1 text-xs text-foreground [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="text" inputmode="url" bind:value={draftUrl} placeholder="https://example.com" aria-invalid={invalidUrl} />
      <button class="min-w-10 cursor-pointer rounded-lg border border-transparent bg-primary px-2.5 text-xs text-primary-foreground [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="submit">Go</button>
    </form>
  {/if}

  {#if invalidUrl}<p class="svadmin-ai-web-preview__error m-0 px-3 py-1.5 text-xs text-destructive" role="alert">Enter an HTTP, HTTPS, blob, about, or relative URL.</p>{/if}

  {#if open}
    <div id={`${previewId}-frame`} class="svadmin-ai-web-preview__stage relative flex min-h-96 justify-center overflow-auto bg-muted p-3" data-device={device}>
      {#if loading}<div class="svadmin-ai-web-preview__loading absolute top-4 left-1/2 z-10 -translate-x-1/2 rounded-full border border-border bg-popover px-2.5 py-1 text-[0.7rem] text-muted-foreground" role="status">Loading preview…</div>{/if}
      {#if safeUrl || srcdoc}
        {#key revision}
          <iframe class={cn('block min-h-[32rem] rounded-lg border border-border bg-background', device === 'tablet' ? 'w-[min(48rem,100%)]' : device === 'mobile' ? 'w-[min(24rem,100%)]' : 'w-full')} title={title} src={safeUrl || undefined} {srcdoc} {sandbox} onload={handleLoad}></iframe>
        {/key}
      {:else}
        <p class="svadmin-ai-web-preview__empty m-0 self-center text-center text-[0.8rem] text-muted-foreground">Enter a URL to start the preview.</p>
      {/if}
    </div>
  {/if}
  {/if}
</section>
