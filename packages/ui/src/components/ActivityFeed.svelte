<script lang="ts">
  import { Button } from './ui/button/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Send, Clock, MessageSquare, Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';

  export interface ActivityItem {
    id: string;
    user?: {
      name: string;
      avatar?: string;
    };
    action: string;
    target?: string;
    timestamp: string;
    comment?: string;
    status?: 'info' | 'success' | 'warning' | 'destructive';
  }

  interface Props {
    activities?: ActivityItem[];
    title?: string;
    emptyLabel?: string;
    countLabel?: string;
    onaddcomment?: (comment: string) => void | Promise<void>;
    allowComment?: boolean;
    class?: string;
  }

  let {
    activities = [],
    title = 'Activity & Timeline Stream',
    emptyLabel = 'No recent activities',
    countLabel,
    onaddcomment,
    allowComment = true,
    class: className = '',
  }: Props = $props();

  let newComment = $state('');
  let isSending = $state(false);

  async function handleSend() {
    if (!newComment.trim()) return;
    isSending = true;
    try {
      await onaddcomment?.(newComment.trim());
      newComment = '';
    } finally {
      isSending = false;
    }
  }
</script>

<div class={cn('svadmin-activity-feed flex min-w-0 flex-col gap-3', className)}>
  <div class="svadmin-activity-feed__header flex items-center justify-between gap-2">
    <h4 class="svadmin-activity-feed__title m-0 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
      <MessageSquare class="svadmin-activity-feed__icon size-4 shrink-0 text-muted-foreground" />
      {title}
    </h4>
    <span class="svadmin-activity-feed__count text-xs text-muted-foreground tabular-nums">
      {countLabel ?? `${activities.length} event${activities.length === 1 ? '' : 's'}`}
    </span>
  </div>

  <div class="svadmin-activity-feed__timeline flex flex-col gap-3">
    {#each activities as act (act.id)}
      <div class="svadmin-activity-feed__item flex items-start gap-2.5">
        <div class="svadmin-activity-feed__dot mt-1.5 size-2 shrink-0 rounded-full bg-primary"></div>

        <div class="svadmin-activity-feed__body flex min-w-0 flex-1 flex-col gap-1.5">
          <div class="svadmin-activity-feed__meta flex flex-wrap items-center justify-between gap-1">
            <div class="svadmin-activity-feed__summary flex flex-row flex-wrap items-center gap-1.5 text-xs">
              <span class="svadmin-activity-feed__user font-medium text-foreground">{act.user?.name ?? 'System'}</span>
              <span class="svadmin-activity-feed__action text-muted-foreground">{act.action}</span>
              {#if act.target}
                <strong class="svadmin-activity-feed__target font-semibold text-foreground">{act.target}</strong>
              {/if}
              {#if act.status}
                <Badge variant="outline" data-status={act.status}>
                  {act.status}
                </Badge>
              {/if}
            </div>

            <div class="svadmin-activity-feed__timestamp inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
              <Clock class="svadmin-activity-feed__timestamp-icon size-3 shrink-0" />
              <span>{act.timestamp}</span>
            </div>
          </div>

          {#if act.comment}
            <div class="svadmin-activity-feed__comment rounded-lg border border-border/40 bg-muted/40 p-2.5 text-xs text-foreground [overflow-wrap:anywhere]">
              {act.comment}
            </div>
          {/if}
        </div>
      </div>
    {/each}

    {#if activities.length === 0}
      <div class="svadmin-activity-feed__empty py-6 text-center text-xs text-muted-foreground">
        {emptyLabel}
      </div>
    {/if}
  </div>

  {#if allowComment && onaddcomment}
    <div class="svadmin-activity-feed__composer flex flex-col gap-2 border-t border-border/60 pt-3">
      <textarea
        bind:value={newComment}
        placeholder="Add an internal comment or update note…"
        class="svadmin-activity-feed__textarea min-h-16 w-full resize-y rounded-md border border-input bg-background p-2 text-xs leading-4 text-foreground focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring"
      ></textarea>
      <div class="svadmin-activity-feed__send flex justify-end">
        <Button
          size="sm"
          class="svadmin-activity-feed__send-button h-7 min-h-7 gap-1 text-xs"
          disabled={isSending || !newComment.trim()}
          onclick={handleSend}
        >
          {#if isSending}
            <Loader2 class="svadmin-activity-feed__send-icon svadmin-activity-feed__send-icon--loading size-3.5 animate-spin motion-reduce:animate-none" />
          {:else}
            <Send class="svadmin-activity-feed__send-icon size-3.5" />
          {/if}
          Send Comment
        </Button>
      </div>
    </div>
  {/if}
</div>
