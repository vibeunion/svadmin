<script module lang="ts">
  export type ToolCallSemanticSlot = 'root' | 'header' | 'badge' | 'body' | 'section' | 'actions';
  export type ToolCallStatus = 'queued' | 'running' | 'success' | 'error';

  export function formatToolCallPayload(payload: unknown): string {
    if (payload === undefined || payload === null) return '';
    if (typeof payload === 'string') return payload;
    try {
      return JSON.stringify(payload, null, 2);
    } catch {
      return String(payload);
    }
  }

  export interface ToolCallCardProps {
    callId?: string;
    toolName: string;
    serverName?: string;
    status: ToolCallStatus;
    durationMs?: number;
    arguments?: unknown;
    result?: unknown;
    errorText?: string;
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onRerun?: (callId?: string) => void;
    onCopyPayload?: (text: string) => void;
    classNames?: Partial<Readonly<Record<ToolCallSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<ToolCallSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import {
    AlertCircle,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    Copy,
    Loader2,
    RotateCcw,
    Wrench,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    callId,
    toolName,
    serverName,
    status,
    durationMs,
    arguments: toolArgs,
    result: toolResult,
    errorText,
    collapsible = true,
    defaultExpanded = true,
    onRerun,
    onCopyPayload,
    classNames,
    styles,
    class: className = '',
    style,
  }: ToolCallCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ToolCallSemanticSlot>(aiContext, 'ToolCallCard', classNames, styles),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let copied = $state(false);

  const formattedArgs = $derived(formatToolCallPayload(toolArgs));
  const formattedResult = $derived(formatToolCallPayload(toolResult));

  function statusLabel(s: ToolCallStatus, zh: boolean): string {
    if (s === 'queued') return zh ? '排队中' : 'Queued';
    if (s === 'running') return zh ? '执行中' : 'Running';
    if (s === 'error') return zh ? '失败' : 'Failed';
    return zh ? '已完成' : 'Succeeded';
  }

  function statusBadgeClass(s: ToolCallStatus): string {
    if (s === 'running') return 'bg-primary/12 text-primary';
    if (s === 'success') return 'bg-success/15 text-success';
    if (s === 'error') return 'bg-destructive/15 text-destructive';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
  }

  function formatDurationText(ms: number): string {
    if (!Number.isFinite(ms) || ms < 0) return '';
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  }

  function handleCopy(): void {
    const copyPayload = formattedResult || errorText || formattedArgs;
    if (!copyPayload) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(copyPayload).catch(() => undefined);
    }
    copied = true;
    onCopyPayload?.(copyPayload);
    aiContext.telemetry.onCopy?.({
      component: 'ToolCallCard',
      text: copyPayload,
    });
  }

  function handleRerun(): void {
    onRerun?.(callId);
    aiContext.telemetry.onFeedback?.({
      component: 'ToolCallCard',
      value: 'rerun',
      ...(callId !== undefined ? { targetId: callId } : {}),
    });
  }
</script>

<section
  aria-label={toolName}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-3 text-foreground shadow-xs',
    status === 'error' && 'border-destructive/40',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="ToolCallCard"
  data-slot="tool-call-root"
  data-status={status}
  data-expanded={expanded ? 'true' : 'false'}
  data-testid="ai-tool-call-card"
>
  <header
    class={cn('flex flex-wrap items-center justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="tool-call-header"
  >
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
      <Wrench class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      {#if serverName}
        <span
          class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
          data-testid="ai-tool-call-server"
        >
          {serverName}
        </span>
      {/if}
      <code class="truncate font-mono text-xs font-semibold text-foreground" data-testid="ai-tool-call-name">
        {toolName}
      </code>
      <span
        class={cn(
          'inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold',
          statusBadgeClass(status),
          semantic.classes['badge'],
        )}
        style={semantic.styles['badge']}
        data-testid="ai-tool-call-status"
      >
        {#if status === 'running'}
          <Loader2 class="size-2.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {:else if status === 'success'}
          <CheckCircle2 class="size-2.5" aria-hidden="true" />
        {:else if status === 'error'}
          <AlertCircle class="size-2.5" aria-hidden="true" />
        {:else}
          <Clock class="size-2.5" aria-hidden="true" />
        {/if}
        <span>{statusLabel(status, isZh)}</span>
      </span>
      {#if durationMs !== undefined}
        <span
          class="font-mono text-[10px] tabular-nums text-muted-foreground"
          data-testid="ai-tool-call-duration"
        >
          {formatDurationText(durationMs)}
        </span>
      {/if}
    </div>

    <div
      class={cn('flex shrink-0 items-center gap-1', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="tool-call-actions"
    >
      {#if formattedArgs || formattedResult || errorText}
        <button
          type="button"
          data-testid="ai-tool-call-copy"
          aria-label={isZh ? '复制载荷' : 'Copy payload'}
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={handleCopy}
        >
          {#if copied}
            <Check class="size-3 text-success" aria-hidden="true" />
          {:else}
            <Copy class="size-3" aria-hidden="true" />
          {/if}
          <span>{copied ? (isZh ? '已复制' : 'Copied') : isZh ? '复制' : 'Copy'}</span>
        </button>
      {/if}
      {#if onRerun && (status === 'error' || status === 'success')}
        <button
          type="button"
          data-testid="ai-tool-call-rerun"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-1.5 text-[11px] font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={handleRerun}
        >
          <RotateCcw class="size-3" aria-hidden="true" />
          <span>{isZh ? '重新调用' : 'Rerun'}</span>
        </button>
      {/if}
      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? (isZh ? '收起详情' : 'Collapse details') : (isZh ? '展开详情' : 'Expand details')}
          data-testid="ai-tool-call-toggle"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            expanded = !expanded;
          }}
        >
          <ChevronDown
            class={cn('size-3.5 transition-transform duration-150 motion-reduce:transition-none', !expanded && '-rotate-90')}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  {#if expanded && (formattedArgs || formattedResult || errorText)}
    <div
      class={cn('flex flex-col gap-2', semantic.classes['body'])}
      style={semantic.styles['body']}
      data-slot="tool-call-body"
      data-testid="ai-tool-call-body"
    >
      {#if formattedArgs}
        <div
          class={cn('flex flex-col gap-1', semantic.classes['section'])}
          style={semantic.styles['section']}
          data-testid="ai-tool-call-args"
        >
          <span class="text-[10px] font-semibold tracking-wide uppercase text-muted-foreground">
            {isZh ? '入参 (Arguments)' : 'Arguments'}
          </span>
          <pre class="m-0 max-h-36 overflow-auto rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))]/75 p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words text-foreground">{formattedArgs}</pre>
        </div>
      {/if}

      {#if errorText}
        <div
          role="alert"
          class="rounded-[2px] border border-destructive/30 bg-[var(--danger-light-1,var(--destructive-subtle,var(--muted)))] px-2.5 py-1.5 font-mono text-[11px] text-destructive"
          data-testid="ai-tool-call-error"
        >
          {errorText}
        </div>
      {/if}

      {#if formattedResult}
        <div
          class={cn('flex flex-col gap-1', semantic.classes['section'])}
          style={semantic.styles['section']}
          data-testid="ai-tool-call-result"
        >
          <span class="text-[10px] font-semibold tracking-wide uppercase text-muted-foreground">
            {isZh ? '返回结果 (Result)' : 'Result'}
          </span>
          <pre class="m-0 max-h-44 overflow-auto rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))]/75 p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words text-foreground">{formattedResult}</pre>
        </div>
      {/if}
    </div>
  {/if}
</section>
