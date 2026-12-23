<script lang="ts">
  import { Braces, ChevronDown, ChevronRight, Download, Pencil, Pin, Plus, Trash2 } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { useAIProviderContext } from '../ai-provider-context.js';
  import {
    exportCopilotSession,
    groupCopilotConversations,
    matchCopilotSessionShortcut,
    renameCopilotSession,
    togglePinCopilotSession,
    type CopilotConversationSession,
  } from '../copilot-conversations.js';

  interface Props {
    readonly sessions: readonly CopilotConversationSession[];
    readonly activeSessionId: string;
    readonly groupBy?: 'date' | 'resource';
    readonly nowMs?: number;
    readonly defaultCollapsedGroups?: readonly string[];
    readonly onSelectSession: (sessionId: string) => void;
    readonly onNewSession: () => void;
    readonly onDeleteSession: (sessionId: string) => void;
    readonly onTogglePinSession?: (sessionId: string) => void;
    readonly onRenameSession?: (sessionId: string, nextTitle: string) => void;
    readonly onExportSession?: (
      sessionId: string,
      format: 'markdown' | 'json',
      content: string,
    ) => void;
  }

  let {
    sessions,
    activeSessionId,
    groupBy = 'date',
    nowMs,
    defaultCollapsedGroups = [],
    onSelectSession,
    onNewSession,
    onDeleteSession,
    onTogglePinSession,
    onRenameSession,
    onExportSession,
  }: Props = $props();

  const providerContext = useAIProviderContext();
  const copy = $derived(providerContext.messages.conversations);

  let searchQuery = $state('');
  let activeGroupMode = $state<'date' | 'resource'>(untrack(() => groupBy));
  let collapsedGroups = $state<Record<string, boolean>>(
    untrack(() => Object.fromEntries(defaultCollapsedGroups.map((k) => [k, true]))),
  );
  let localSessions = $derived([...sessions]);
  let renamingId = $state<string | null>(null);
  let renameDraft = $state('');

  const groups = $derived(
    groupCopilotConversations(localSessions, {
      searchQuery,
      groupBy: activeGroupMode,
      ...(nowMs !== undefined ? { nowMs } : {}),
    }),
  );

  const shortcutRankById = $derived.by(() => {
    const map = new Map<string, number>();
    for (let i = 0; i < Math.min(9, localSessions.length); i += 1) {
      const s = localSessions[i];
      if (s) map.set(s.id, i + 1);
    }
    return map;
  });

  function handleTogglePin(sessionId: string): void {
    localSessions = togglePinCopilotSession(localSessions, sessionId);
    onTogglePinSession?.(sessionId);
  }

  function startRename(item: CopilotConversationSession): void {
    renamingId = item.id;
    renameDraft = item.title;
  }

  function commitRename(sessionId: string): void {
    if (renamingId !== sessionId) return;
    const nextTitle = renameDraft.trim();
    renamingId = null;
    if (!nextTitle) return;
    const current = localSessions.find((s) => s.id === sessionId);
    if (!current || current.title === nextTitle) return;
    localSessions = renameCopilotSession(localSessions, sessionId, nextTitle);
    onRenameSession?.(sessionId, nextTitle);
  }

  function cancelRename(): void {
    renamingId = null;
    renameDraft = '';
  }

  function handleExport(item: CopilotConversationSession, format: 'markdown' | 'json'): void {
    const content = exportCopilotSession(item, format);
    onExportSession?.(item.id, format, content);
  }

  function toggleGroupCollapsed(groupKey: string): void {
    collapsedGroups = { ...collapsedGroups, [groupKey]: !collapsedGroups[groupKey] };
  }

  function handleDrawerKeydown(event: KeyboardEvent): void {
    const matched = matchCopilotSessionShortcut(event, localSessions, { cmdKAction: 'new_session' });
    if (!matched) return;
    event.preventDefault();
    event.stopPropagation();
    if (matched.type === 'new_session') onNewSession();
    else if (matched.type === 'select_session') onSelectSession(matched.sessionId);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
  class="svadmin-copilot-sessions"
  aria-label={copy.title}
  data-testid="copilot-conversations-drawer"
  onkeydown={handleDrawerKeydown}
>
  <div class="svadmin-copilot-sessions__bar">
    <input
      type="search"
      class="svadmin-copilot-sessions__search"
      placeholder={copy.searchPlaceholder}
      aria-label={copy.searchLabel}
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
      {activeGroupMode === 'date' ? copy.groupByDate : copy.groupByResource}
    </button>
    <button
      type="button"
      class="svadmin-copilot-sessions__new"
      aria-label={copy.newConversation}
      title="{copy.newConversation} (Cmd/Ctrl+K)"
      data-testid="copilot-conversations-new"
      onclick={onNewSession}
    >
      <Plus size={12} aria-hidden="true" />
      <span>{copy.newConversation}</span>
    </button>
  </div>

  {#if groups.length === 0}
    <p class="svadmin-copilot-sessions__empty">{copy.empty}</p>
  {:else}
    <div class="svadmin-copilot-sessions__groups">
      {#each groups as group (group.key)}
        {@const isCollapsed = Boolean(collapsedGroups[group.key])}
        <div
          class="svadmin-copilot-sessions__group"
          data-group-key={group.key}
          data-collapsed={isCollapsed ? 'true' : undefined}
        >
          <button
            type="button"
            class="svadmin-copilot-sessions__group-toggle"
            aria-expanded={!isCollapsed}
            data-testid="copilot-group-toggle-{group.key}"
            onclick={() => toggleGroupCollapsed(group.key)}
          >
            {#if isCollapsed}
              <ChevronRight size={11} aria-hidden="true" />
            {:else}
              <ChevronDown size={11} aria-hidden="true" />
            {/if}
            <span class="svadmin-copilot-sessions__group-title">{group.label}</span>
            <span class="svadmin-copilot-sessions__group-badge">{group.sessions.length}</span>
          </button>
          {#if !isCollapsed}
            <ul>
              {#each group.sessions as item (item.id)}
                {@const rank = shortcutRankById.get(item.id)}
                <li class="svadmin-copilot-sessions__row" data-active={item.id === activeSessionId ? 'true' : undefined} data-pinned={item.pinned ? 'true' : undefined}>
                  {#if renamingId === item.id}
                    <input
                      type="text"
                      class="svadmin-copilot-sessions__rename"
                      aria-label={copy.renameInputLabel}
                      data-testid="copilot-session-rename-input-{item.id}"
                      bind:value={renameDraft}
                      onkeydown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          commitRename(item.id);
                        } else if (event.key === 'Escape') {
                          event.preventDefault();
                          cancelRename();
                        }
                      }}
                      onblur={() => commitRename(item.id)}
                    />
                  {:else}
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__pick"
                      data-testid="copilot-session-item-{item.id}"
                      onclick={() => onSelectSession(item.id)}
                    >
                      <span class="truncate">{item.title}</span>
                      {#if item.pinned}
                        <span class="svadmin-copilot-sessions__pinned" data-testid="copilot-session-pinned-badge-{item.id}">
                          <Pin size={9} aria-hidden="true" />
                          {copy.pinned}
                        </span>
                      {/if}
                      <span class="svadmin-copilot-sessions__meta">
                        {#if rank !== undefined}
                          <kbd class="svadmin-copilot-sessions__kbd" data-shortcut-rank={rank}>⌥{rank}</kbd>
                        {/if}
                        <span class="svadmin-copilot-sessions__count">{item.turns.length}</span>
                      </span>
                    </button>
                  {/if}
                  <span class="svadmin-copilot-sessions__actions">
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act"
                      class:is-active={Boolean(item.pinned)}
                      aria-label={item.pinned ? copy.unpin : copy.pin}
                      aria-pressed={Boolean(item.pinned)}
                      title={item.pinned ? copy.unpin : copy.pin}
                      data-testid="copilot-session-pin-{item.id}"
                      onclick={() => handleTogglePin(item.id)}
                    >
                      <Pin size={11} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act"
                      aria-label="{copy.rename}: {item.title}"
                      title={copy.rename}
                      data-testid="copilot-session-rename-{item.id}"
                      onclick={() => startRename(item)}
                    >
                      <Pencil size={11} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act"
                      aria-label="{copy.exportMarkdown}: {item.title}"
                      title={copy.exportMarkdown}
                      data-testid="copilot-session-export-{item.id}"
                      onclick={() => handleExport(item, 'markdown')}
                    >
                      <Download size={11} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act"
                      aria-label="{copy.exportJson}: {item.title}"
                      title={copy.exportJson}
                      data-testid="copilot-session-export-json-{item.id}"
                      onclick={() => handleExport(item, 'json')}
                    >
                      <Braces size={11} aria-hidden="true" />
                    </button>
                    {#if localSessions.length > 1}
                      <button
                        type="button"
                        class="svadmin-copilot-sessions__del"
                        aria-label="{copy.delete}: {item.title}"
                        data-testid="copilot-session-delete-{item.id}"
                        onclick={() => onDeleteSession(item.id)}
                      >
                        <Trash2 size={11} aria-hidden="true" />
                      </button>
                    {/if}
                  </span>
                </li>
              {/each}
            </ul>
          {/if}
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
    max-height: 14rem;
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
  .svadmin-copilot-sessions__group-toggle {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    width: 100%;
    padding: 0.125rem 0;
    border: 0;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    text-align: start;
  }
  .svadmin-copilot-sessions__group-title {
    font-size: 0.625rem;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--muted-foreground);
  }
  .svadmin-copilot-sessions__group-badge {
    margin-inline-start: auto;
    font-size: 0.625rem;
    opacity: 0.75;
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
  .svadmin-copilot-sessions__meta {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    flex-shrink: 0;
  }
  .svadmin-copilot-sessions__kbd {
    padding: 0 0.25rem;
    border-radius: 0.125rem;
    background: var(--muted);
    color: var(--muted-foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.5625rem;
  }
  .svadmin-copilot-sessions__count {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.625rem;
    color: var(--muted-foreground);
  }
  .svadmin-copilot-sessions__actions {
    display: inline-flex;
    align-items: center;
    gap: 0.05rem;
    flex-shrink: 0;
  }
  .svadmin-copilot-sessions__act,
  .svadmin-copilot-sessions__del {
    display: inline-flex;
    align-items: center;
    padding: 0.2rem 0.3rem;
    border: 0;
    border-radius: 0.2rem;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .svadmin-copilot-sessions__act:hover,
  .svadmin-copilot-sessions__del:hover {
    background: var(--muted);
    color: var(--foreground);
  }
  .svadmin-copilot-sessions__act.is-active {
    color: var(--primary);
  }
  .svadmin-copilot-sessions__pinned {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    flex-shrink: 0;
    padding: 0 0.25rem;
    border-radius: 999px;
    background: color-mix(in oklch, var(--primary) 14%, transparent);
    color: var(--primary);
    font-size: 0.5625rem;
  }
  .svadmin-copilot-sessions__rename {
    flex: 1;
    min-width: 0;
    height: 1.5rem;
    padding: 0 0.4rem;
    border: 1px solid var(--primary);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.6875rem;
  }
  .svadmin-copilot-sessions__empty { margin: 0; color: var(--muted-foreground); font-size: 0.6875rem; }
</style>
