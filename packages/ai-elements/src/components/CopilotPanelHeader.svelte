<script lang="ts">
  import { History, Plus, Sparkles, Trash2, X } from '@lucide/svelte';

  type Props = {
    queuedCount: number;
    persistSessions: boolean;
    sessionsDrawerOpen: boolean;
    hasTurns: boolean;
    headerClass?: string | undefined;
    headerStyle?: string | undefined;
    onCreateSession: () => void;
    onToggleSessions: () => void;
    onClear: () => void;
    onClose: () => void;
  };

  let {
    queuedCount,
    persistSessions,
    sessionsDrawerOpen,
    hasTurns,
    headerClass = '',
    headerStyle = '',
    onCreateSession,
    onToggleSessions,
    onClear,
    onClose,
  }: Props = $props();
</script>

<header class={headerClass} style={headerStyle} data-slot="copilot-panel-header">
  <div class="flex items-center gap-2">
    <h2 class="flex items-center gap-2 font-semibold"><Sparkles class="size-4 text-primary" aria-hidden="true" />Copilot</h2>
    {#if queuedCount > 0}
      <span class="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary" data-testid="copilot-queue-badge">+{queuedCount} queued</span>
    {/if}
  </div>
  <div class="flex items-center gap-1">
    {#if persistSessions}
      <button type="button" class="inline-flex size-7 min-h-7 cursor-pointer items-center justify-center rounded-md border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label="New conversation" title="New conversation (Alt+N)" data-testid="copilot-header-new-session" onclick={onCreateSession}><Plus size={13} strokeWidth={1.75} aria-hidden="true" /></button>
      <button type="button" class="inline-flex size-7 min-h-7 cursor-pointer items-center justify-center rounded-md border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label="Toggle conversations" aria-expanded={sessionsDrawerOpen} title="Conversations (Cmd/Ctrl+K)" data-testid="copilot-header-sessions-toggle" onclick={onToggleSessions}><History size={13} strokeWidth={1.75} aria-hidden="true" /></button>
    {/if}
    {#if hasTurns}
      <button type="button" class="inline-flex size-7 min-h-7 cursor-pointer items-center justify-center rounded-md border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label="Clear conversation" title="Clear conversation" onclick={onClear}><Trash2 size={13} strokeWidth={1.75} aria-hidden="true" /></button>
    {/if}
    <button type="button" class="inline-flex size-7 min-h-7 cursor-pointer items-center justify-center rounded-md border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label="Close copilot" title="Close copilot" onclick={onClose}><X size={14} strokeWidth={1.75} aria-hidden="true" /></button>
  </div>
</header>
