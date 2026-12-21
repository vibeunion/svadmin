<script lang="ts">
  import { Plus, Trash2 } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    groupCopilotConversations,
    type CopilotConversationSession,
  } from '../copilot-conversations.js';

  interface Props {
    readonly sessions: readonly CopilotConversationSession[];
    readonly activeSessionId: string;
    readonly groupBy?: 'date' | 'resource';
    readonly onSelectSession: (sessionId: string) => void;
    readonly onNewSession: () => void;
    readonly onDeleteSession: (sessionId: string) => void;
  }

  let {
    sessions,
    activeSessionId,
    groupBy = 'date',
    onSelectSession,
    onNewSession,
    onDeleteSession,
  }: Props = $props();

  let searchQuery = $state('');
  let activeGroupMode = $state<'date' | 'resource'>(untrack(() => groupBy));

  const groups = $derived(
    groupCopilotConversations(sessions, {
      searchQuery,
      groupBy: activeGroupMode,
    }),
  );
</script>

<section
  class="svadmin-copilot-sessions"
  aria-label="Conversation history"
  data-testid="copilot-conversations-drawer"
>
  <div class="svadmin-copilot-sessions__bar">
    <input
      type="search"
      class="svadmin-copilot-sessions__search"
      placeholder="Search sessions…"
      aria-label="Search conversations"
      data-testid="copilot-conversations-search"
      bind:value={searchQuery}
    />
    <button
      type="button"
      class="svadmin-copilot-sessions__mode"
      data-testid="copilot-conversations-groupby"
      onclick={() => {
        activeGroupMode = activeGroupMode === 'date' ? 'resource' : 'date';
      }}
    >
      {activeGroupMode === 'date' ? 'By Date' : 'By Resource'}
    </button>
    <button
      type="button"
      class="svadmin-copilot-sessions__new"
      aria-label="New conversation"
      data-testid="copilot-conversations-new"
      onclick={onNewSession}
    >
      <Plus size={12} aria-hidden="true" />
      <span>New</span>
    </button>
  </div>

  {#if groups.length === 0}
    <p class="svadmin-copilot-sessions__empty">No matching conversations.</p>
  {:else}
    <div class="svadmin-copilot-sessions__groups">
      {#each groups as group (group.key)}
        <div class="svadmin-copilot-sessions__group" data-group-key={group.key}>
          <div class="svadmin-copilot-sessions__group-title">{group.label}</div>
          <ul>
            {#each group.sessions as item (item.id)}
              <li class="svadmin-copilot-sessions__row" data-active={item.id === activeSessionId ? 'true' : undefined}>
                <button
                  type="button"
                  class="svadmin-copilot-sessions__pick"
                  data-testid="copilot-session-item-{item.id}"
                  onclick={() => onSelectSession(item.id)}
                >
                  <span class="truncate">{item.title}</span>
                  <span class="svadmin-copilot-sessions__count">{item.turns.length}</span>
                </button>
                {#if sessions.length > 1}
                  <button
                    type="button"
                    class="svadmin-copilot-sessions__del"
                    aria-label="Delete session {item.title}"
                    data-testid="copilot-session-delete-{item.id}"
                    onclick={() => onDeleteSession(item.id)}
                  >
                    <Trash2 size={11} aria-hidden="true" />
                  </button>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .svadmin-copilot-sessions {
    border-bottom: 1px solid var(--border);
    background: var(--muted);
    padding: 0.5rem 0.75rem;
    max-height: 13rem;
    overflow-y: auto;
    font-size: 0.75rem;
  }
  .svadmin-copilot-sessions__bar {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    margin-bottom: 0.5rem;
  }
  .svadmin-copilot-sessions__search {
    flex: 1;
    min-width: 0;
    height: 1.625rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.6875rem;
  }
  .svadmin-copilot-sessions__mode,
  .svadmin-copilot-sessions__new {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    height: 1.625rem;
    padding: 0 0.45rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.6875rem;
    cursor: pointer;
  }
  .svadmin-copilot-sessions__new {
    border-color: var(--primary);
    color: var(--primary);
  }
  .svadmin-copilot-sessions__groups { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-copilot-sessions__group-title {
    font-size: 0.625rem;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--muted-foreground);
    margin-bottom: 0.15rem;
  }
  .svadmin-copilot-sessions ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.15rem; }
  .svadmin-copilot-sessions__row {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    border-radius: 0.25rem;
    background: var(--card);
    border: 1px solid transparent;
  }
  .svadmin-copilot-sessions__row[data-active='true'] { border-color: var(--primary); }
  .svadmin-copilot-sessions__pick {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.375rem;
    padding: 0.25rem 0.5rem;
    border: 0;
    background: transparent;
    color: var(--foreground);
    font-size: 0.6875rem;
    cursor: pointer;
    text-align: start;
  }
  .svadmin-copilot-sessions__count {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.625rem;
    color: var(--muted-foreground);
  }
  .svadmin-copilot-sessions__del {
    padding: 0.2rem 0.35rem;
    border: 0;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .svadmin-copilot-sessions__empty { margin: 0; color: var(--muted-foreground); font-size: 0.6875rem; }
</style>
