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
  class="svadmin-copilot-sessions max-h-56 overflow-y-auto border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-3 py-2 text-xs"
  aria-label={copy.title}
  data-testid="copilot-conversations-drawer"
  onkeydown={handleDrawerKeydown}
>
  <div class="svadmin-copilot-sessions__bar mb-2 flex items-center gap-1.5">
    <input
      type="search"
      class="svadmin-copilot-sessions__search h-[26px] min-w-0 flex-1 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-[11px] text-foreground outline-none transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] focus:border-[var(--ring)] focus:bg-card"
      placeholder={copy.searchPlaceholder}
      aria-label={copy.searchLabel}
      data-testid="copilot-conversations-search"
      bind:value={searchQuery}
    />
    <button
      type="button"
      class="svadmin-copilot-sessions__mode inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 text-[11px] text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
      data-testid="copilot-conversations-groupby"
      onclick={() => {
        activeGroupMode = activeGroupMode === 'date' ? 'resource' : 'date';
      }}
    >
      {activeGroupMode === 'date' ? copy.groupByDate : copy.groupByResource}
    </button>
    <button
      type="button"
      class="svadmin-copilot-sessions__new inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-[2px] border border-primary bg-card px-2 text-[11px] font-medium text-primary transition-colors hover:bg-primary/10"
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
    <p class="svadmin-copilot-sessions__empty m-0 text-[11px] text-muted-foreground">{copy.empty}</p>
  {:else}
    <div class="svadmin-copilot-sessions__groups flex flex-col gap-1.5">
      {#each groups as group (group.key)}
        {@const isCollapsed = Boolean(collapsedGroups[group.key])}
        <div
          class="svadmin-copilot-sessions__group"
          data-group-key={group.key}
          data-collapsed={isCollapsed ? 'true' : undefined}
        >
          <button
            type="button"
            class="svadmin-copilot-sessions__group-toggle flex w-full cursor-pointer items-center gap-1 border-0 bg-transparent py-0.5 text-start text-muted-foreground hover:text-foreground"
            aria-expanded={!isCollapsed}
            data-testid="copilot-group-toggle-{group.key}"
            onclick={() => toggleGroupCollapsed(group.key)}
          >
            {#if isCollapsed}
              <ChevronRight size={11} aria-hidden="true" />
            {:else}
              <ChevronDown size={11} aria-hidden="true" />
            {/if}
            <span class="svadmin-copilot-sessions__group-title text-[10px] font-semibold uppercase text-muted-foreground">{group.label}</span>
            <span class="svadmin-copilot-sessions__group-badge ms-auto text-[10px] opacity-75">{group.sessions.length}</span>
          </button>
          {#if !isCollapsed}
            <ul class="m-0 grid list-none gap-0.5 p-0">
              {#each group.sessions as item (item.id)}
                {@const rank = shortcutRankById.get(item.id)}
                <li
                  class="svadmin-copilot-sessions__row flex items-center gap-1 rounded-[2px] border border-transparent bg-card data-[active=true]:border-primary"
                  data-active={item.id === activeSessionId ? 'true' : undefined}
                  data-pinned={item.pinned ? 'true' : undefined}
                >
                  {#if renamingId === item.id}
                    <input
                      type="text"
                      class="svadmin-copilot-sessions__rename h-6 min-w-0 flex-1 rounded-[2px] border border-[var(--ring)] bg-card px-1.5 text-[11px] text-foreground outline-none"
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
                      class="svadmin-copilot-sessions__pick flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-1.5 border-0 bg-transparent px-2 py-1 text-start text-[11px] text-foreground"
                      data-testid="copilot-session-item-{item.id}"
                      onclick={() => onSelectSession(item.id)}
                    >
                      <span class="truncate">{item.title}</span>
                      {#if item.pinned}
                        <span class="svadmin-copilot-sessions__pinned inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/14 px-1 text-[9px] font-medium text-primary" data-testid="copilot-session-pinned-badge-{item.id}">
                          <Pin size={9} aria-hidden="true" />
                          {copy.pinned}
                        </span>
                      {/if}
                      <span class="svadmin-copilot-sessions__meta inline-flex shrink-0 items-center gap-1">
                        {#if rank !== undefined}
                          <kbd class="svadmin-copilot-sessions__kbd rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1 font-mono text-[9px] text-muted-foreground" data-shortcut-rank={rank}>⌥{rank}</kbd>
                        {/if}
                        <span class="svadmin-copilot-sessions__count font-mono text-[10px] tabular-nums text-muted-foreground">{item.turns.length}</span>
                      </span>
                    </button>
                  {/if}
                  <span class="svadmin-copilot-sessions__actions inline-flex shrink-0 items-center gap-0.5 pe-1">
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act inline-flex cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-1 py-0.5 transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground {item.pinned ? 'is-active text-primary' : 'text-muted-foreground'}"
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
                      class="svadmin-copilot-sessions__act inline-flex cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-1 py-0.5 text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
                      aria-label="{copy.rename}: {item.title}"
                      title={copy.rename}
                      data-testid="copilot-session-rename-{item.id}"
                      onclick={() => startRename(item)}
                    >
                      <Pencil size={11} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act inline-flex cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-1 py-0.5 text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
                      aria-label="{copy.exportMarkdown}: {item.title}"
                      title={copy.exportMarkdown}
                      data-testid="copilot-session-export-{item.id}"
                      onclick={() => handleExport(item, 'markdown')}
                    >
                      <Download size={11} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="svadmin-copilot-sessions__act inline-flex cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-1 py-0.5 text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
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
                        class="svadmin-copilot-sessions__del inline-flex cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-1 py-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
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
