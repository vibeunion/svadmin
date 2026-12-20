<script lang="ts">
  import type { ChatSessionController } from '../chat-session.svelte.js';

  export interface ChatDialogThreadBarProps {
    readonly session: ChatSessionController;
    readonly disabled?: boolean;
  }

  let { session, disabled = false }: ChatDialogThreadBarProps = $props();
</script>

<div class="svadmin-ai-thread-bar" role="tablist" aria-label="Conversation threads" data-testid="chat-thread-bar">
  <div class="svadmin-ai-thread-list">
    {#each session.conversations as thread (thread.id)}
      {@const isActive = thread.id === session.activeConversationId}
      <div class="svadmin-ai-thread-pill" data-active={isActive ? 'true' : undefined}>
        <button
          type="button"
          role="tab"
          aria-selected={isActive}
          class="svadmin-ai-thread-select"
          data-thread-id={thread.id}
          {disabled}
          onclick={() => session.switchConversation(thread.id)}
        >
          {thread.title}
        </button>
        {#if session.conversations.length > 1}
          <button
            type="button"
            class="svadmin-ai-thread-delete"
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
    class="svadmin-ai-thread-new"
    data-testid="chat-thread-new"
    aria-label="New conversation"
    {disabled}
    onclick={() => session.createConversation()}
  >
    + New
  </button>
</div>

<style>
  .svadmin-ai-thread-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.375rem 0.75rem;
    border-bottom: 1px solid var(--border);
    background: var(--muted);
  }
  .svadmin-ai-thread-list {
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: center;
    gap: 0.25rem;
    overflow-x: auto;
  }
  .svadmin-ai-thread-pill {
    display: inline-flex;
    align-items: center;
    border: 1px solid transparent;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    white-space: nowrap;
  }
  .svadmin-ai-thread-pill[data-active='true'] {
    border-color: var(--border);
    background: var(--card);
    color: var(--foreground);
    font-weight: 500;
  }
  .svadmin-ai-thread-select {
    max-width: 9rem;
    overflow: hidden;
    padding: 0.25rem 0.5rem;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  .svadmin-ai-thread-delete {
    padding: 0.125rem 0.375rem 0.125rem 0;
    border: 0;
    background: transparent;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    line-height: 1;
    cursor: pointer;
  }
  .svadmin-ai-thread-new {
    flex-shrink: 0;
    height: 1.625rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
  }
</style>
