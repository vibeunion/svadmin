<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Avatar } from './ui/avatar/index.js';
  import { Button } from './ui/button/index.js';
  import { Textarea } from './ui/textarea/index.js';
  import { formatAdminTime } from '@svadmin/core';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';

  export interface CommentItem {
    id: string;
    author: string;
    content: string;
    time?: string | Date;
    avatar?: string;
    actions?: Snippet;
    replies?: CommentItem[];
  }

  interface Props {
    comments: CommentItem[];
    placeholder?: string;
    submitText?: string;
    emptyText?: string;
    submitting?: boolean;
    class?: string;
    onsubmit?: (content: string) => void | Promise<void>;
  }

  let {
    comments,
    placeholder: placeholderProp,
    submitText: submitTextProp,
    emptyText: emptyTextProp,
    submitting = false,
    class: className = '',
    onsubmit,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: configProvided ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const placeholder = $derived(
    placeholderProp ?? componentText(i18n, activeLocale, 'comment.placeholder', config.localeMessages),
  );
  const submitText = $derived(
    submitTextProp ?? componentText(i18n, activeLocale, 'comment.submit', config.localeMessages),
  );
  const emptyText = $derived(
    emptyTextProp ?? componentText(i18n, activeLocale, 'comment.empty', config.localeMessages),
  );
  const sectionLabel = $derived(componentText(i18n, activeLocale, 'comment.title', config.localeMessages));
  const sendingText = $derived(componentText(i18n, activeLocale, 'comment.sending', config.localeMessages));

  let draft = $state('');

  function formatTime(value: string | Date | undefined): string {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : formatAdminTime(date, { dateStyle: 'medium', seconds: false });
  }

  async function submit(): Promise<void> {
    const content = draft.trim();
    if (!content || submitting) return;
    await onsubmit?.(content);
    draft = '';
  }
</script>

{#snippet renderComment(comment: CommentItem, depth: number)}
  <li class="svadmin-comments__item grid grid-cols-[auto_minmax(0,1fr)] gap-3" data-depth={depth}>
    <Avatar
      src={comment.avatar}
      alt={comment.author}
      fallback={comment.author.slice(0, 1)}
      size={depth > 0 ? 'sm' : 'default'}
    />
    <div class="svadmin-comments__body grid min-w-0 gap-1">
      <header class="flex flex-wrap items-baseline gap-2">
        <strong class="text-[13px] font-semibold text-foreground">{comment.author}</strong>
        {#if comment.time}
          <time
            class="text-xs text-muted-foreground"
            datetime={comment.time instanceof Date ? comment.time.toISOString() : comment.time}
          >
            {formatTime(comment.time)}
          </time>
        {/if}
      </header>
      <p class="m-0 text-[13px] leading-relaxed wrap-anywhere text-foreground">{comment.content}</p>
      {#if comment.actions}
        <div class="svadmin-comments__actions flex gap-2">{@render comment.actions()}</div>
      {/if}
      {#if comment.replies?.length}
        <ol class="svadmin-comments__replies m-0 mt-2 grid list-none gap-4 border-s border-border p-0 ps-3">
          {#each comment.replies as reply (reply.id)}
            {@render renderComment(reply, depth + 1)}
          {/each}
        </ol>
      {/if}
    </div>
  </li>
{/snippet}

<section class={cn('svadmin-comments grid min-w-0 gap-4', className)} aria-label={sectionLabel}>
  {#if comments.length === 0}
    <p class="svadmin-comments__empty m-0 rounded-md border border-dashed border-border bg-[var(--svadmin-fill-1,var(--muted))]/30 p-6 text-center text-[13px] text-muted-foreground">
      {emptyText}
    </p>
  {:else}
    <ol class="svadmin-comments__list m-0 grid list-none gap-4 p-0">
      {#each comments as comment (comment.id)}
        {@render renderComment(comment, 0)}
      {/each}
    </ol>
  {/if}
  {#if onsubmit}
    <form
      class="svadmin-comments__form grid gap-2"
      onsubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Textarea bind:value={draft} {placeholder} rows={3} aria-label={placeholder} disabled={submitting} />
      <div class="flex justify-end">
        <Button type="submit" size="sm" disabled={submitting || !draft.trim()}>
          {submitting ? sendingText : submitText}
        </Button>
      </div>
    </form>
  {/if}
</section>
