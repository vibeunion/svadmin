<script lang="ts">
  import type { ChatSessionController } from '../chat-session.svelte.js';

  export interface ChatDialogThreadBarProps {
    readonly session: ChatSessionController;
    readonly disabled?: boolean;
  }

  let { session, disabled = false }: ChatDialogThreadBarProps = $props();
</script>

<div
  class="svadmin-ai-thread-bar flex items-center justify-between gap-2 border-b border-border bg-[var(--svadmin-fill-2,var(--muted))] px-3 py-1.5"
  role="tablist"
  aria-label="Conversation threads"
  data-testid="chat-thread-bar"
>
  <div class="svadmin-ai-thread-list flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
    {#each session.conversations as thread (thread.id)}
      {@const isActive = thread.id === session.activeConversationId}
      <div
        class="svadmin-ai-thread-pill inline-flex items-center whitespace-nowrap rounded-[2px] border text-xs transition-colors {isActive
          ? 'border-border/80 bg-card font-medium text-foreground shadow-xs'
          : 'border-transparent bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-3,var(--accent))] hover:text-foreground'}"
        data-active={isActive ? 'true' : undefined}
      >
        <button
          type="button"
          role="tab"
          aria-selected={isActive}
          class="svadmin-ai-thread-select max-w-36 cursor-pointer truncate border-0 bg-transparent px-2 py-1 text-inherit disabled:cursor-not-allowed disabled:opacity-50"
          data-thread-id={thread.id}
          {disabled}
          onclick={() => session.switchConversation(thread.id)}
        >
          {thread.title}
        </button>
        {#if session.conversations.length > 1}
          <button
            type="button"
            class="svadmin-ai-thread-delete cursor-pointer border-0 bg-transparent py-0.5 pe-1.5 ps-0 text-[13px] leading-none text-muted-foreground transition-colors hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`Delete conversation ${thread.title}`}
            data-thread-delete={thread.id}
            {disabled}
            onclick={() => session.deleteConversation(thread.id)}
          >
            ×
          </button>
        {/if}
      </div>
    {/each}
  </div>
  <button
    type="button"
    class="svadmin-ai-thread-new inline-flex h-6.5 shrink-0 cursor-pointer items-center rounded-[2px] border border-border bg-card px-2 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] disabled:cursor-not-allowed disabled:opacity-50"
    data-testid="chat-thread-new"
    aria-label="New conversation"
    {disabled}
    onclick={() => session.createConversation()}
  >
    + New
  </button>
</div>
