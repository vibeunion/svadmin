<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type {
    ChatSlashCommandItem,
    ChatUsageTelemetry,
    ThoughtChainNode,
  } from '@svadmin/ai-elements';

  type ChatDialogProps = {
    docked?: boolean;
    scope?: string;
    ownerScope?: string;
  };

  let { docked, scope, ownerScope }: ChatDialogProps = $props();

  type LoadedCopilotBundle = {
    readonly ChatDialog: typeof import('@svadmin/ai-elements/components/ChatDialog.svelte').default;
    readonly slashCommands: readonly ChatSlashCommandItem[];
    readonly subscribe: typeof import('../providers/copilotOpenAiSse').subscribeGlobalCopilotState;
  };

  let dialogModulePromise = $state<Promise<LoadedCopilotBundle> | undefined>(undefined);
  let thoughtChainItems = $state<readonly ThoughtChainNode[]>([]);
  let usageTelemetry = $state<ChatUsageTelemetry | undefined>(undefined);

  $effect(() => {
    let unsubscribe: (() => void) | undefined;
    const promise =
      dialogModulePromise ??
      Promise.all([
        import('@svadmin/ai-elements/components/ChatDialog.svelte'),
        import('../providers/copilotOpenAiSse'),
      ]).then(([dialogMod, copilotMod]) => ({
        ChatDialog: dialogMod.default,
        slashCommands: copilotMod.COPILOT_SLASH_COMMANDS,
        subscribe: copilotMod.subscribeGlobalCopilotState,
      }));
    dialogModulePromise = promise;

    void promise.then((loaded) => {
      unsubscribe = loaded.subscribe((snapshot) => {
        thoughtChainItems = snapshot.thoughtNodes;
        usageTelemetry = snapshot.usageTelemetry;
      });
    });

    return () => {
      unsubscribe?.();
    };
  });
</script>

{#if dialogModulePromise}
  {#await dialogModulePromise}
    <div class="flex h-12 items-center justify-center p-4" role="status" aria-live="polite">
      <span class="text-xs text-muted-foreground">Loading assistant…</span>
    </div>
  {:then { ChatDialog, slashCommands }}
    <ChatDialog
      {...definedOptions({ docked })}
      {...definedOptions({ scope })}
      {...definedOptions({ ownerScope })}
      {...definedOptions({ usageTelemetry })}
      {slashCommands}
      {thoughtChainItems}
    />
  {:catch}
    <div class="flex h-12 items-center justify-center p-4" role="alert">
      <span class="text-xs text-destructive">Unable to load assistant.</span>
    </div>
  {/await}
{/if}
