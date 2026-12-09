<script lang="ts">
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, Search, ShieldCheck, ShieldAlert, Trash2 } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import { Badge } from '../ui/badge/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';
  import { getDevtoolsMessages } from './devtools-i18n.js';

  interface AccessHistoryItem {
    readonly id: number;
    readonly resource: string;
    readonly action: string;
    readonly recordId: string;
    readonly can: boolean;
    readonly reason?: string;
    readonly at: string;
  }

  interface Props {
    resources?: ReadonlyArray<{ name: string }>;
  }

  let { resources = [] }: Props = $props();
  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const msg = $derived(getDevtoolsMessages(i18n.locale));

  const QUICK_ACTIONS = ['list', 'show', 'create', 'edit', 'delete'] as const;
  const ROLE_PRESETS = ['admin', 'editor', 'viewer'] as const;

  let resource = $state('');
  let action = $state('list');
  let recordId = $state('');
  let historyFilter = $state('');
  let simulatedOverride = $state<'inherit' | 'allow' | 'deny'>('inherit');
  let simulatedRoles = $state<string[]>([]);
  let customRoleInput = $state('');
  let checking = $state(false);
  let lastResult = $state<{ can: boolean; reason?: string } | null>(null);
  let history = $state<AccessHistoryItem[]>([]);
  let copiedId = $state<string | null>(null);
  let seq = 0;

  const selectedResource = $derived(resource || resources[0]?.name || 'posts');
  const filteredHistory = $derived.by(() => {
    const q = historyFilter.trim().toLowerCase();
    if (!q) return history;
    return history.filter((item) =>
      `${item.resource} ${item.action} ${item.recordId} ${item.can ? 'allowed' : 'denied'} ${item.reason ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  });

  async function copySnippet(text: string, id: string): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      copiedId = id;
      setTimeout(() => {
        if (copiedId === id) copiedId = null;
      }, 1500);
    } catch {
      copiedId = null;
    }
  }

  function buildCheckSnippet(): string {
    const paramsPart = recordId.trim() ? `, params: { id: ${JSON.stringify(recordId.trim())} }` : '';
    return `await accessControlProvider.can({ resource: ${JSON.stringify(selectedResource)}, action: ${JSON.stringify(action || 'list')}${paramsPart} });`;
  }

  function toggleSimulatedRole(role: string): void {
    simulatedRoles = simulatedRoles.includes(role)
      ? simulatedRoles.filter((item) => item !== role)
      : [...simulatedRoles, role];
  }

  function addCustomRole(): void {
    const trimmed = customRoleInput.trim();
    if (!trimmed) return;
    if (!simulatedRoles.includes(trimmed)) {
      simulatedRoles = [...simulatedRoles, trimmed];
    }
    customRoleInput = '';
  }

  async function runAccessCheck(): Promise<void> {
    checking = true;
    const targetResource = selectedResource;
    const targetAction = action || 'list';
    const targetRecordId = recordId.trim();
    const rolesSummary = simulatedRoles.length > 0 ? ` [${simulatedRoles.join(', ')}]` : '';
    try {
      if (simulatedOverride === 'allow') {
        lastResult = {
          can: true,
          reason: `Simulated override: allow${rolesSummary}`,
        };
      } else if (simulatedOverride === 'deny') {
        lastResult = {
          can: false,
          reason: `Simulated override: deny${rolesSummary}`,
        };
      } else {
        const provider = adminContext.accessControlProvider;
        if (!provider) {
          lastResult = {
            can: true,
            reason: `No AccessControlProvider configured (default allow).${rolesSummary}`,
          };
        } else {
          const res = await provider.can({
            resource: targetResource,
            action: targetAction,
            ...(targetRecordId || simulatedRoles.length > 0
              ? {
                  params: {
                    ...(targetRecordId ? { id: targetRecordId } : {}),
                    ...(simulatedRoles.length > 0 ? { simulatedRoles: [...simulatedRoles] } : {}),
                  },
                }
              : {}),
          });
          lastResult = {
            can: Boolean(res.can),
            ...(res.reason !== undefined ? { reason: `${res.reason}${rolesSummary}` } : simulatedRoles.length > 0 ? { reason: `Roles${rolesSummary}` } : {}),
          };
        }
      }
    } catch (err) {
      lastResult = {
        can: false,
        reason: err instanceof Error ? err.message : 'Access check error',
      };
    } finally {
      if (lastResult) {
        seq += 1;
        history = [
          {
            id: seq,
            resource: targetResource,
            action: targetAction,
            recordId: targetRecordId,
            can: lastResult.can,
            ...(lastResult.reason !== undefined ? { reason: lastResult.reason } : {}),
            at: new Date().toLocaleTimeString(),
          },
          ...history,
        ].slice(0, 12);
      }
      checking = false;
    }
  }
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-3" data-testid="devtools-access-panel">
    <div class="flex items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {msg.accessTitle}
      </h4>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        class="h-6 px-2 text-[0.6875rem]"
        data-testid="devtools-access-copy"
        onclick={() => copySnippet(buildCheckSnippet(), 'snippet')}
      >
        {#if copiedId === 'snippet'}
          <Check class="me-1 h-3 w-3 text-success" />
          <span>{msg.copied}</span>
        {:else}
          <Copy class="me-1 h-3 w-3" />
          <span>{msg.copyCall}</span>
        {/if}
      </Button>
    </div>

    {#if resources.length > 0}
      <div class="flex flex-wrap gap-1" role="group" aria-label={msg.resources}>
        {#each resources.slice(0, 8) as item (item.name)}
          <button
            type="button"
            class="rounded border px-1.5 py-0.5 text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {selectedResource === item.name ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
            onclick={() => { resource = item.name; }}
          >
            {item.name}
          </button>
        {/each}
      </div>
    {/if}

    <div class="grid gap-2 sm:grid-cols-3">
      <Input bind:value={resource} placeholder={selectedResource} class="h-8 text-xs" aria-label="Resource" />
      <Input bind:value={action} placeholder="list | create | edit | delete" class="h-8 text-xs" aria-label="Action" />
      <Input bind:value={recordId} placeholder="Record ID (optional)" class="h-8 text-xs" aria-label="Record ID" />
    </div>

    <div class="flex flex-wrap items-center gap-1" role="group" aria-label={msg.accessTitle}>
      {#each QUICK_ACTIONS as preset (preset)}
        <button
          type="button"
          class="rounded border px-1.5 py-0.5 font-mono text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {action === preset ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:bg-muted/50'}"
          onclick={() => { action = preset; }}
        >
          {preset}
        </button>
      {/each}
    </div>

    <div class="rounded-md border bg-muted/20 p-2 space-y-1.5" data-testid="devtools-access-simulator">
      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <span class="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">Role & Override Simulator</span>
        <div class="flex items-center gap-1" role="group" aria-label="Override mode">
          {#each ['inherit', 'allow', 'deny'] as mode (mode)}
            <button
              type="button"
              data-testid={`devtools-access-override-${mode}`}
              class="rounded border px-1.5 py-0.5 font-mono text-[0.625rem] transition-colors {simulatedOverride === mode ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
              onclick={() => { simulatedOverride = mode as 'inherit' | 'allow' | 'deny'; }}
            >
              {mode}
            </button>
          {/each}
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1">
        {#each ROLE_PRESETS as role (role)}
          <button
            type="button"
            data-testid={`devtools-access-role-${role}`}
            class="rounded border px-1.5 py-0.5 text-[0.625rem] transition-colors {simulatedRoles.includes(role) ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
            onclick={() => toggleSimulatedRole(role)}
          >
            {role}
          </button>
        {/each}
        <Input
          bind:value={customRoleInput}
          placeholder="custom role..."
          class="h-6 w-28 text-[0.6875rem]"
          aria-label="Custom role"
          onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomRole(); } }}
        />
        <Button type="button" size="sm" variant="ghost" class="h-6 px-1.5 text-[0.625rem]" onclick={addCustomRole}>+Add</Button>
        {#if simulatedOverride !== 'inherit' || simulatedRoles.length > 0}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            class="h-6 px-1.5 text-[0.625rem]"
            data-testid="devtools-access-simulator-reset"
            onclick={() => { simulatedOverride = 'inherit'; simulatedRoles = []; customRoleInput = ''; }}
          >
            Reset
          </Button>
        {/if}
      </div>
    </div>

    <div class="flex items-center justify-between gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={checking}
        data-testid="devtools-access-run"
        onclick={runAccessCheck}
      >
        {checking ? msg.checking : msg.evaluateCan}
      </Button>
      {#if lastResult}
        <Badge variant={lastResult.can ? 'secondary' : 'destructive'} data-testid="devtools-access-result">
          {#if lastResult.can}
            <ShieldCheck class="me-1 h-3 w-3" />
          {:else}
            <ShieldAlert class="me-1 h-3 w-3" />
          {/if}
          {lastResult.can ? msg.allowed : msg.denied}
        </Badge>
      {/if}
    </div>

    {#if lastResult?.reason}
      <p class="rounded-md border bg-muted/20 px-2.5 py-2 text-[0.6875rem] text-muted-foreground" role="status">
        {lastResult.reason}
      </p>
    {/if}

    {#if history.length > 0}
      <div class="space-y-2 border-t pt-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="relative flex-1">
            <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              bind:value={historyFilter}
              placeholder={msg.filterHistory}
              class="h-7 ps-7 text-[0.6875rem]"
              aria-label={msg.filterHistory}
              data-testid="devtools-access-filter"
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            class="h-7 px-2 text-[0.6875rem]"
            aria-label={msg.clearHistory}
            onclick={() => { history = []; historyFilter = ''; }}
          >
            <Trash2 class="h-3 w-3" />
          </Button>
        </div>

        <div class="space-y-1">
          {#each filteredHistory as entry (entry.id)}
            <div class="flex items-center justify-between gap-2 rounded border px-2 py-1 text-[0.6875rem]" data-testid="devtools-access-history-row">
              <div class="min-w-0 truncate font-mono text-foreground">
                {entry.resource}.{entry.action}{entry.recordId ? `#${entry.recordId}` : ''}
              </div>
              <div class="flex shrink-0 items-center gap-1.5">
                <Badge variant={entry.can ? 'secondary' : 'destructive'} class="text-[0.625rem]">
                  {entry.can ? 'ALLOW' : 'DENY'}
                </Badge>
                <span class="text-muted-foreground">{entry.at}</span>
              </div>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <span class="sr-only" aria-live="polite">
      {copiedId ? msg.copied : ''}
    </span>
  </div>
</ScrollArea>
