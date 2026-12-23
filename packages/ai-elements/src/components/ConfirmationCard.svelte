<script module lang="ts">
  export type ConfirmationCardSemanticSlot = 'root' | 'header' | 'params' | 'reason' | 'actions';
  export type ConfirmationRiskLevel = 'low' | 'medium' | 'high';
  export type ConfirmationStatus = 'pending' | 'approved' | 'rejected';

  export interface ConfirmationDecisionPayload {
    readonly id?: string;
    readonly toolName?: string;
    readonly reason?: string;
  }

  export interface ConfirmationCardProps {
    id?: string;
    title: string;
    toolName?: string;
    description?: string;
    riskLevel?: ConfirmationRiskLevel;
    status?: ConfirmationStatus;
    parameters?: Readonly<Record<string, string | number | boolean | null>>;
    allowReason?: boolean;
    reasonPlaceholder?: string;
    approveLabel?: string;
    rejectLabel?: string;
    disabled?: boolean;
    onApprove?: (payload: ConfirmationDecisionPayload) => void;
    onReject?: (payload: ConfirmationDecisionPayload) => void;
    classNames?: Partial<Readonly<Record<ConfirmationCardSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<ConfirmationCardSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { AlertTriangle, Check, ShieldAlert, ShieldCheck, X } from '@lucide/svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    id,
    title,
    toolName,
    description,
    riskLevel = 'medium',
    status = $bindable<ConfirmationStatus>('pending'),
    parameters,
    allowReason = false,
    reasonPlaceholder,
    approveLabel,
    rejectLabel,
    disabled = false,
    onApprove,
    onReject,
    classNames,
    styles,
    class: className = '',
    style,
  }: ConfirmationCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ConfirmationCardSemanticSlot>(
      aiContext,
      'ConfirmationCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let reasonDraft = $state('');

  const paramEntries = $derived(parameters ? Object.entries(parameters) : []);

  const riskBadgeMeta = $derived(
    riskLevel === 'high'
      ? {
          label: isZh ? '高风险' : 'High Risk',
          cls: 'bg-destructive/15 text-destructive',
          borderCls: 'border-destructive/40',
        }
      : riskLevel === 'medium'
        ? {
            label: isZh ? '需确认' : 'Medium Risk',
            cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
            borderCls: 'border-amber-500/40',
          }
        : {
            label: isZh ? '低风险' : 'Low Risk',
            cls: 'bg-primary/12 text-primary',
            borderCls: 'border-border',
          },
  );

  function buildPayload(): ConfirmationDecisionPayload {
    const trimmed = reasonDraft.trim();
    return {
      ...(id !== undefined ? { id } : {}),
      ...(toolName !== undefined ? { toolName } : {}),
      ...(trimmed ? { reason: trimmed } : {}),
    };
  }

  function decide(next: 'approved' | 'rejected'): void {
    if (disabled || status !== 'pending') return;
    status = next;
    const payload = buildPayload();
    if (next === 'approved') {
      onApprove?.(payload);
    } else {
      onReject?.(payload);
    }
    aiContext.telemetry.onFeedback?.({
      component: 'ConfirmationCard',
      value: next,
      ...(id !== undefined ? { targetId: id } : toolName !== undefined ? { targetId: toolName } : {}),
    });
  }
</script>

<section
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border bg-card p-3.5 text-foreground shadow-xs',
    status === 'pending' ? riskBadgeMeta.borderCls : 'border-border',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  dir={aiContext.dir}
  aria-label={title}
  data-svadmin-component="ConfirmationCard"
  data-slot="confirmation-card-root"
  data-risk={riskLevel}
  data-status={status}
  data-testid="ai-confirmation-card"
>
  <div
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="confirmation-card-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      {#if riskLevel === 'high'}
        <ShieldAlert class="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
      {:else if riskLevel === 'medium'}
        <AlertTriangle class="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />
      {:else}
        <ShieldCheck class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      {/if}
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
          {#if toolName}
            <code class="rounded-[2px] bg-[var(--svadmin-fill-2)] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {toolName}
            </code>
          {/if}
        </div>
        {#if description}
          <p class="m-0 text-xs text-muted-foreground">{description}</p>
        {/if}
      </div>
    </div>

    <span class={cn('inline-flex shrink-0 items-center rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium', riskBadgeMeta.cls)}>
      {riskBadgeMeta.label}
    </span>
  </div>

  {#if paramEntries.length > 0}
    <dl
      class={cn(
        'm-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-[4px] border border-border bg-[var(--svadmin-fill-1,var(--muted))]/40 px-3 py-2 text-xs',
        semantic.classes['params'],
      )}
      style={semantic.styles['params']}
      data-slot="confirmation-card-params"
      data-testid="ai-confirmation-params"
    >
      {#each paramEntries as [key, val] (key)}
        <dt class="font-mono text-muted-foreground">{key}</dt>
        <dd class="m-0 break-all font-mono text-foreground">{val === null ? 'null' : String(val)}</dd>
      {/each}
    </dl>
  {/if}

  {#if allowReason && status === 'pending'}
    <input
      type="text"
      bind:value={reasonDraft}
      {disabled}
      placeholder={reasonPlaceholder ?? (isZh ? '可选审批备注或原因…' : 'Optional approval note or reason…')}
      data-slot="confirmation-card-reason"
      data-testid="ai-confirmation-reason"
      class={cn(
        'h-8 w-full rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2)] px-2.5 text-xs text-foreground placeholder:text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-3)] focus:border-[var(--ring)] focus:bg-card focus:outline-none',
        semantic.classes['reason'],
      )}
      style={semantic.styles['reason']}
    />
  {/if}

  <div
    class={cn('flex flex-wrap items-center justify-end gap-2', semantic.classes['actions'])}
    style={semantic.styles['actions']}
    data-slot="confirmation-card-actions"
  >
    {#if status === 'pending'}
      <button
        type="button"
        {disabled}
        data-testid="ai-confirmation-reject"
        class="inline-flex h-7 items-center gap-1 rounded-[2px] border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        onclick={() => decide('rejected')}
      >
        <X class="size-3.5" aria-hidden="true" />
        <span>{rejectLabel ?? (isZh ? '拒绝执行' : 'Reject')}</span>
      </button>
      <button
        type="button"
        {disabled}
        data-testid="ai-confirmation-approve"
        class={cn(
          'inline-flex h-7 items-center gap-1 rounded-[2px] border-0 px-3 text-xs font-medium text-primary-foreground transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
          riskLevel === 'high' ? 'bg-destructive hover:bg-destructive/90 text-white' : 'bg-primary hover:bg-primary/90',
        )}
        onclick={() => decide('approved')}
      >
        <Check class="size-3.5" aria-hidden="true" />
        <span>{approveLabel ?? (isZh ? '确认执行' : 'Approve')}</span>
      </button>
    {:else}
      <span
        data-testid="ai-confirmation-verdict"
        class={cn(
          'inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-xs font-medium',
          status === 'approved'
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            : 'bg-destructive/15 text-destructive',
        )}
      >
        {#if status === 'approved'}
          <Check class="size-3.5" aria-hidden="true" />
          <span>{isZh ? '已批准执行' : 'Approved'}</span>
        {:else}
          <X class="size-3.5" aria-hidden="true" />
          <span>{isZh ? '已拒绝执行' : 'Rejected'}</span>
        {/if}
      </span>
    {/if}
  </div>
</section>
