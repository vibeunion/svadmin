<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Button } from './ui/button/index.js';
  import { Badge } from './ui/badge/index.js';
  import {
    clampDocumentZoom,
    summarizeVerifyDiagnostics,
    type DocumentVerifyDiagnostic,
    type DocumentVerifyRegion,
  } from './document-verify-helpers.js';

  export interface DocumentVerifyWorkbenchProps {
    documentSrc?: string | undefined;
    documentAlt?: string | undefined;
    documentTitle?: string | undefined;
    regions?: readonly DocumentVerifyRegion[] | undefined;
    diagnostics?: readonly DocumentVerifyDiagnostic[] | undefined;
    activeFieldKey?: string | undefined;
    zoomPercent?: number | undefined;
    customLayout?: boolean | undefined;
    documentPane?: Snippet | undefined;
    customStage?: Snippet | undefined;
    actions?: Snippet | undefined;
    children?: Snippet | undefined;
    class?: string | undefined;
    onselectfield?: ((fieldKey: string) => void) | undefined;
  }

  let {
    documentSrc = '',
    documentAlt = '待核对原始单据影像',
    documentTitle = '原件影像核对',
    regions = [],
    diagnostics = [],
    activeFieldKey = $bindable(''),
    zoomPercent = $bindable(100),
    customLayout = false,
    documentPane,
    customStage,
    actions,
    children,
    class: className = '',
    onselectfield,
  }: DocumentVerifyWorkbenchProps = $props();

  let rootEl = $state<HTMLElement | null>(null);
  let diagnosticsExpanded = $state(false);

  const summary = $derived(summarizeVerifyDiagnostics(diagnostics));

  export function jumpToField(fieldKey: string): void {
    activeFieldKey = fieldKey;
    onselectfield?.(fieldKey);
    if (!rootEl || !fieldKey) return;
    const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(fieldKey) : fieldKey;
    const target = rootEl.querySelector<HTMLElement>(`[data-verify-field="${escaped}"]`);
    if (!target) return;
    target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    const focusable = target.matches('input, textarea, select, button, [tabindex]')
      ? target
      : target.querySelector<HTMLElement>('input, textarea, select, button, [tabindex]');
    focusable?.focus({ preventScroll: true });
  }

  function stepZoom(delta: number): void {
    zoomPercent = clampDocumentZoom(zoomPercent + delta);
  }
</script>

<section
  bind:this={rootEl}
  class={`flex flex-col gap-3 rounded-lg border border-border bg-background p-4 text-foreground ${className}`.trim()}
  data-slot="document-verify-workbench"
  data-svadmin-component="DocumentVerifyWorkbench"
>
  {#if customLayout}
    {#if children}{@render children()}{/if}
  {:else if customStage}
    {@render customStage()}
  {:else}
    <div class="grid min-h-[50vh] grid-cols-1 gap-4 lg:grid-cols-12">
      <div class="flex flex-col overflow-hidden rounded-md border border-border bg-card lg:col-span-6">
        <header class="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
          <span class="truncate text-sm font-medium">{documentTitle}</span>
          <div class="flex items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" onclick={() => stepZoom(-25)} aria-label="缩小原件">
              -
            </Button>
            <span class="min-w-12 text-center text-xs tabular-nums text-muted-foreground">{zoomPercent}%</span>
            <Button type="button" variant="outline" size="sm" onclick={() => stepZoom(25)} aria-label="放大原件">
              +
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={zoomPercent === 100}
              onclick={() => {
                zoomPercent = 100;
              }}
            >
              重置
            </Button>
          </div>
        </header>

        <div class="relative flex-1 overflow-auto bg-muted/30 p-3">
          {#if documentPane}
            {@render documentPane()}
          {:else if documentSrc}
            <div
              class="relative mx-auto origin-top-left transition-transform"
              data-slot="document-verify-stage"
              data-zoom={zoomPercent}
            >
              <img src={documentSrc} alt={documentAlt} class="block h-auto w-full rounded select-none" draggable="false" />
              <svg
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                class="absolute inset-0 h-full w-full"
                aria-label="原件字段识别锚点图层"
              >
                {#each regions as region (region.id)}
                  <g
                    role="button"
                    tabindex="0"
                    aria-label={`定位字段 ${region.label}`}
                    class="cursor-pointer"
                    onclick={() => jumpToField(region.fieldKey)}
                    onkeydown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        jumpToField(region.fieldKey);
                      }
                    }}
                  >
                    <rect
                      x={region.x * 1000}
                      y={region.y * 1000}
                      width={region.width * 1000}
                      height={region.height * 1000}
                      class={region.fieldKey === activeFieldKey
                        ? 'fill-primary/20 stroke-primary'
                        : region.needsReview
                          ? 'fill-destructive/15 stroke-destructive'
                          : 'fill-transparent stroke-primary/60'}
                      stroke-width={region.fieldKey === activeFieldKey ? '4' : '2'}
                    />
                  </g>
                {/each}
              </svg>
            </div>
          {:else}
            <div class="flex h-full min-h-24 items-center justify-center text-sm text-muted-foreground">
              暂未上传待核对原件
            </div>
          {/if}
        </div>
      </div>

      <div
        class="flex flex-col gap-3 overflow-y-auto rounded-md border border-border bg-card p-4 lg:col-span-6"
        data-slot="document-verify-form-pane"
      >
        {#if children}{@render children()}{/if}
      </div>
    </div>
  {/if}

  {#if diagnostics.length > 0 || actions}
    <footer
      class="sticky bottom-0 z-10 flex flex-col gap-2 rounded-md border border-border bg-card/95 px-4 py-3 backdrop-blur"
      data-slot="document-verify-footer"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2 text-sm">
          {#if summary.blockerCount > 0}
            <Badge variant="destructive">{summary.blockerCount} 项待核对阻塞</Badge>
          {:else if summary.warningCount > 0}
            <Badge variant="secondary">{summary.warningCount} 项核对提示</Badge>
          {:else}
            <Badge variant="outline">全部字段已就绪</Badge>
          {/if}
          {#if summary.primaryBlocker}
            {@const primaryBlocker = summary.primaryBlocker}
            <button
              type="button"
              class="text-left text-sm text-foreground underline-offset-4 hover:underline"
              onclick={() => jumpToField(primaryBlocker.fieldKey)}
            >
              首项阻塞：{primaryBlocker.label} — {primaryBlocker.message}（点击定位）
            </button>
          {/if}
          {#if diagnostics.length > 1}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onclick={() => {
                diagnosticsExpanded = !diagnosticsExpanded;
              }}
            >
              {diagnosticsExpanded ? '收起全部诊断' : `展开全部 ${diagnostics.length} 项`}
            </Button>
          {/if}
        </div>
        {#if actions}
          <div class="flex items-center gap-2">{@render actions()}</div>
        {/if}
      </div>

      {#if diagnosticsExpanded}
        <ul class="grid grid-cols-1 gap-1.5 border-t border-border pt-2 md:grid-cols-2" data-slot="document-verify-diagnostics">
          {#each diagnostics as diag (diag.id)}
            <li>
              <button
                type="button"
                class="flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                onclick={() => jumpToField(diag.fieldKey)}
              >
                <span class="font-medium text-foreground">{diag.label}：{diag.message}</span>
                <span class="shrink-0 text-primary">定位字段</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </footer>
  {/if}
</section>
