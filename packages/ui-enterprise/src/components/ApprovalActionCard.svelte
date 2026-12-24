<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, X, ArrowRightLeft, Clock, CheckCircle2, XCircle, Undo2 } from '@lucide/svelte';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import { Badge } from '@svadmin/ui/components/ui/badge/index.js';
  import * as Dialog from '@svadmin/ui/components/ui/dialog/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';

  export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'recalled';

  interface ApplicantInfo {
    name: string;
    avatar?: string;
    department?: string;
    time?: string;
  }

  interface Props {
    title?: string;
    status?: ApprovalStatus;
    applicant?: ApplicantInfo;
    onapprove?: (comment?: string) => void | Promise<void>;
    onreject?: (reason: string) => void | Promise<void>;
    ontransfer?: (targetUser: string, note?: string) => void | Promise<void>;
    disabled?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    title,
    status = 'pending',
    applicant,
    onapprove,
    onreject,
    ontransfer,
    disabled = false,
    class: className = '',
    children,
  }: Props = $props();

  const controlId = $props.id();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale === 'zh-CN');
  const resolvedTitle = $derived(title ?? (isZh ? '审批申请' : 'Approval Request'));
  let approveDialogOpen = $state(false);
  let rejectDialogOpen = $state(false);
  let transferDialogOpen = $state(false);

  let approveComment = $state('');
  let rejectReason = $state('');
  let transferTarget = $state('');
  let isSubmitting = $state(false);
  let errorMessage = $state('');

  const statusConfig = $derived.by(() => {
    switch (status) {
      case 'approved':
        return {
          label: isZh ? '已通过' : 'Approved',
          icon: CheckCircle2,
          toneClass:
            'border-[color-mix(in_oklch,var(--success)_20%,transparent)] bg-[color-mix(in_oklch,var(--success)_15%,transparent)] text-success',
        };
      case 'rejected':
        return {
          label: isZh ? '已驳回' : 'Rejected',
          icon: XCircle,
          toneClass:
            'border-[color-mix(in_oklch,var(--destructive)_20%,transparent)] bg-[color-mix(in_oklch,var(--destructive)_15%,transparent)] text-destructive',
        };
      case 'recalled':
        return {
          label: isZh ? '已撤回' : 'Recalled',
          icon: Undo2,
          toneClass: 'border-[var(--color-border,var(--border))] bg-muted text-muted-foreground',
        };
      default:
        return {
          label: isZh ? '待审批' : 'Pending Approval',
          icon: Clock,
          toneClass:
            'border-[color-mix(in_oklch,var(--warning)_20%,transparent)] bg-[color-mix(in_oklch,var(--warning)_15%,transparent)] text-[var(--warning-foreground,var(--warning))]',
        };
    }
  });

  const fieldBaseClass =
    'w-full rounded-[2px] border border-input bg-background p-2 text-[length:var(--svadmin-text-body,0.875rem)] leading-[var(--svadmin-leading-body,1.5715)] text-foreground focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring';

  function failureMessage(): string {
    return i18n.t('common.operationFailed');
  }

  async function handleApprove() {
    isSubmitting = true;
    errorMessage = '';
    try {
      await onapprove?.(approveComment || undefined);
      approveDialogOpen = false;
      approveComment = '';
    } catch {
      errorMessage = failureMessage();
    } finally {
      isSubmitting = false;
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) return;
    isSubmitting = true;
    errorMessage = '';
    try {
      await onreject?.(rejectReason);
      rejectDialogOpen = false;
      rejectReason = '';
    } catch {
      errorMessage = failureMessage();
    } finally {
      isSubmitting = false;
    }
  }

  async function handleTransfer() {
    if (!transferTarget.trim()) return;
    isSubmitting = true;
    errorMessage = '';
    try {
      await ontransfer?.(transferTarget);
      transferDialogOpen = false;
      transferTarget = '';
    } catch {
      errorMessage = failureMessage();
    } finally {
      isSubmitting = false;
    }
  }
</script>

<div
  class={cn(
    'svadmin-approval-card flex flex-col gap-3 rounded-[var(--radius)] border border-border bg-card p-4 text-foreground shadow-none',
    className,
  )}
  data-status={status}
>
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
    <div class="flex flex-col gap-0.5">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold">{resolvedTitle}</h4>
        <Badge
          variant="outline"
          class={cn('text-[length:var(--svadmin-text-caption,0.75rem)] font-medium', statusConfig.toneClass)}
          data-status={status}
        >
          <statusConfig.icon class="size-3" />
          {statusConfig.label}
        </Badge>
      </div>
      {#if applicant}
        <p class="m-0 text-xs text-muted-foreground">
          {isZh ? '提交人：' : 'Submitted by '}<strong class="text-foreground">{applicant.name}</strong>
          {#if applicant.department} ({applicant.department}){/if}
          {#if applicant.time} · {applicant.time}{/if}
        </p>
      {/if}
    </div>

    {#if status === 'pending'}
      <div class="flex items-center gap-1.5">
        {#if ontransfer}
          <Button
            variant="outline"
            size="sm"
            class="h-[var(--svadmin-control-h,2rem)] gap-1 text-[length:var(--svadmin-text-body,0.875rem)] text-muted-foreground"
            {disabled}
            onclick={() => { transferDialogOpen = true; errorMessage = ''; }}
          >
            <ArrowRightLeft class="size-3.5" />
            {isZh ? '转交' : 'Transfer'}
          </Button>
        {/if}

        {#if onreject}
          <Button
            variant="outline"
            size="sm"
            class="h-[var(--svadmin-control-h,2rem)] gap-1 border-[var(--danger-3,var(--destructive))] text-[length:var(--svadmin-text-body,0.875rem)] text-destructive hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-[var(--danger-5,var(--destructive))]"
            {disabled}
            onclick={() => { rejectDialogOpen = true; errorMessage = ''; }}
          >
            <X class="size-3.5" />
            {isZh ? '驳回' : 'Reject'}
          </Button>
        {/if}

        {#if onapprove}
          <Button
            size="sm"
            class="h-[var(--svadmin-control-h,2rem)] gap-1 bg-primary text-[length:var(--svadmin-text-body,0.875rem)] text-primary-foreground hover:bg-[var(--primary-5,var(--primary))]"
            {disabled}
            onclick={() => { approveDialogOpen = true; errorMessage = ''; }}
          >
            <Check class="size-3.5" />
            {isZh ? '通过' : 'Approve'}
          </Button>
        {/if}
      </div>
    {/if}
  </div>

  {#if children}
    <div class="flex flex-col gap-2 text-xs">
      {@render children()}
    </div>
  {/if}
</div>

<!-- Approve Dialog -->
{#if approveDialogOpen}
  <Dialog.Dialog bind:open={approveDialogOpen}>
    <Dialog.DialogContent class="w-[calc(100%-2rem)] max-w-[28rem]">
      <Dialog.DialogHeader>
        <Dialog.DialogTitle>{isZh ? '确认通过' : 'Confirm Approval'}</Dialog.DialogTitle>
      </Dialog.DialogHeader>
      <div class="flex flex-col items-stretch gap-2 py-2 text-xs">
        <label class="font-medium" for={`${controlId}-approve-comment`}>{isZh ? '审批意见（可选）' : 'Optional Approval Comment'}</label>
        <textarea
          id={`${controlId}-approve-comment`}
          bind:value={approveComment}
          placeholder={isZh ? '例如：已核验，准予通过' : 'e.g. Verified and approved'}
          class={cn(fieldBaseClass, 'min-h-20 resize-y')}
        ></textarea>
        {#if errorMessage}<p role="alert" class="m-0 text-[length:var(--svadmin-text-caption,0.75rem)] leading-[var(--svadmin-leading-body,1.5715)] text-destructive">{errorMessage}</p>{/if}
      </div>
      <Dialog.DialogFooter>
        <Button variant="outline" size="sm" onclick={() => { approveDialogOpen = false; errorMessage = ''; }}>{isZh ? '取消' : 'Cancel'}</Button>
        <Button size="sm" class="bg-primary text-primary-foreground hover:bg-[var(--primary-5,var(--primary))]" disabled={isSubmitting} onclick={handleApprove}>
          {isSubmitting ? (isZh ? '处理中…' : 'Processing…') : (isZh ? '确认通过' : 'Confirm Approval')}
        </Button>
      </Dialog.DialogFooter>
    </Dialog.DialogContent>
  </Dialog.Dialog>
{/if}

<!-- Reject Dialog -->
{#if rejectDialogOpen}
  <Dialog.Dialog bind:open={rejectDialogOpen}>
    <Dialog.DialogContent class="w-[calc(100%-2rem)] max-w-[28rem]">
      <Dialog.DialogHeader>
        <Dialog.DialogTitle class="text-destructive">{isZh ? '驳回申请' : 'Reject Request'}</Dialog.DialogTitle>
      </Dialog.DialogHeader>
      <div class="flex flex-col items-stretch gap-2 py-2 text-xs">
        <label class="font-medium" for={`${controlId}-reject-reason`}>{isZh ? '驳回原因（必填）' : 'Rejection Reason (Required)'}</label>
        <textarea
          id={`${controlId}-reject-reason`}
          bind:value={rejectReason}
          placeholder={isZh ? '请说明驳回原因…' : 'Please explain why this request is being rejected…'}
          class={cn(
            fieldBaseClass,
            'min-h-20 resize-y border-[color-mix(in_srgb,var(--destructive)_40%,transparent)] focus-visible:outline-destructive',
          )}
          required
        ></textarea>
        {#if errorMessage}<p role="alert" class="m-0 text-[length:var(--svadmin-text-caption,0.75rem)] leading-[var(--svadmin-leading-body,1.5715)] text-destructive">{errorMessage}</p>{/if}
      </div>
      <Dialog.DialogFooter>
        <Button variant="outline" size="sm" onclick={() => { rejectDialogOpen = false; errorMessage = ''; }}>{isZh ? '取消' : 'Cancel'}</Button>
        <Button variant="destructive" size="sm" disabled={isSubmitting || !rejectReason.trim()} onclick={handleReject}>
          {isSubmitting ? (isZh ? '处理中…' : 'Processing…') : (isZh ? '确认驳回' : 'Confirm Rejection')}
        </Button>
      </Dialog.DialogFooter>
    </Dialog.DialogContent>
  </Dialog.Dialog>
{/if}

<!-- Transfer Dialog -->
{#if transferDialogOpen}
  <Dialog.Dialog bind:open={transferDialogOpen}>
    <Dialog.DialogContent class="w-[calc(100%-2rem)] max-w-[28rem]">
      <Dialog.DialogHeader>
        <Dialog.DialogTitle>{isZh ? '转交审批' : 'Transfer Approval'}</Dialog.DialogTitle>
      </Dialog.DialogHeader>
      <div class="flex flex-col items-stretch gap-2 py-2 text-xs">
        <label class="font-medium" for={`${controlId}-transfer-target`}>{isZh ? '目标审批人邮箱或用户名' : 'Target Approver Email / Username'}</label>
        <input
          id={`${controlId}-transfer-target`}
          type="text"
          bind:value={transferTarget}
          placeholder={isZh ? '例如：manager@example.com' : 'e.g. manager@example.com'}
          class={cn(fieldBaseClass, 'h-[var(--svadmin-control-h,2rem)]')}
          required
        />
        {#if errorMessage}<p role="alert" class="m-0 text-[length:var(--svadmin-text-caption,0.75rem)] leading-[var(--svadmin-leading-body,1.5715)] text-destructive">{errorMessage}</p>{/if}
      </div>
      <Dialog.DialogFooter>
        <Button variant="outline" size="sm" onclick={() => { transferDialogOpen = false; errorMessage = ''; }}>{isZh ? '取消' : 'Cancel'}</Button>
        <Button size="sm" disabled={isSubmitting || !transferTarget.trim()} onclick={handleTransfer}>
          {isSubmitting ? (isZh ? '处理中…' : 'Processing…') : (isZh ? '转交' : 'Transfer')}
        </Button>
      </Dialog.DialogFooter>
    </Dialog.DialogContent>
  </Dialog.Dialog>
{/if}
