<script lang="ts">
  import type { ChatAttachment } from '../contracts.js';
  import type { PromptSlotSchema, PromptSlotValues } from '../prompt-slots.js';
  import {
    applyChatTriggerSelection,
    detectChatInputTrigger,
    filterMentionEntities,
    filterSlashCommands,
    formatMentionChipToken,
    type ChatMentionEntityItem,
    type ChatSlashCommandItem,
    type ChatUsageTelemetry,
  } from '../chat-input-triggers.js';
  import ChatRichTriggerMenu from './ChatRichTriggerMenu.svelte';
  import PromptSlotBar from './PromptSlotBar.svelte';
  import PromptInput from './prompt-input/PromptInput.svelte';

  export interface ChatDialogComposerProps {
    value: string;
    attachments: ChatAttachment[];
    readonly disabled?: boolean;
    readonly loading?: boolean;
    readonly promptSlots?: readonly PromptSlotSchema[];
    readonly promptSlotValues?: PromptSlotValues;
    readonly onPromptSlotChange?: (values: PromptSlotValues) => void;
    readonly slashCommands?: readonly ChatSlashCommandItem[];
    readonly mentionItems?: readonly ChatMentionEntityItem[];
    readonly onSearchMentions?: (
      query: string,
    ) => readonly ChatMentionEntityItem[] | Promise<readonly ChatMentionEntityItem[]>;
    readonly usageTelemetry?: ChatUsageTelemetry;
    readonly onsubmit?: (detail: { value: string; attachments: ChatAttachment[] }) => void;
    readonly onstop?: () => void;
  }

  let {
    value = $bindable(''),
    attachments = $bindable<ChatAttachment[]>([]),
    disabled = false,
    loading = false,
    promptSlots = [],
    promptSlotValues = {},
    onPromptSlotChange,
    slashCommands = [],
    mentionItems = [],
    onSearchMentions,
    usageTelemetry,
    onsubmit,
    onstop,
  }: ChatDialogComposerProps = $props();

  const activeTrigger = $derived.by(() => {
    const detected = detectChatInputTrigger(value);
    if (!detected) return null;
    if (detected.kind === 'slash' && slashCommands.length === 0) return null;
    if (detected.kind === 'mention' && mentionItems.length === 0 && !onSearchMentions) return null;
    return detected;
  });

  let remoteMentions = $state<readonly ChatMentionEntityItem[]>([]);
  let mentionLoading = $state(false);
  let searchSeq = 0;

  $effect(() => {
    const trig = activeTrigger;
    const searcher = onSearchMentions;
    if (!trig || trig.kind !== 'mention' || !searcher) {
      remoteMentions = [];
      mentionLoading = false;
      return;
    }
    const currentSeq = ++searchSeq;
    mentionLoading = true;
    void Promise.resolve(searcher(trig.query))
      .then((items) => {
        if (currentSeq !== searchSeq) return;
        remoteMentions = items;
      })
      .catch(() => {
        if (currentSeq !== searchSeq) return;
        remoteMentions = [];
      })
      .finally(() => {
        if (currentSeq === searchSeq) mentionLoading = false;
      });
  });

  const matchedSlashItems = $derived(
    activeTrigger?.kind === 'slash' ? filterSlashCommands(slashCommands, activeTrigger.query) : [],
  );

  const matchedMentionItems = $derived.by(() => {
    if (activeTrigger?.kind !== 'mention') return [];
    const base = onSearchMentions ? remoteMentions : filterMentionEntities(mentionItems, activeTrigger.query);
    return base.slice(0, 12);
  });

  function selectSlash(item: ChatSlashCommandItem): void {
    if (!activeTrigger) return;
    const replacement = item.template ?? `/${item.command} `;
    value = applyChatTriggerSelection(value, activeTrigger, replacement).text;
  }

  function selectMention(item: ChatMentionEntityItem): void {
    if (!activeTrigger) return;
    value = applyChatTriggerSelection(value, activeTrigger, formatMentionChipToken(item)).text;
  }

  const resolvedTotalTokens = $derived(
    usageTelemetry?.totalTokens
      ?? ((usageTelemetry?.promptTokens ?? 0) + (usageTelemetry?.completionTokens ?? 0) || undefined),
  );
</script>

<footer class="shrink-0 border-t border-border/70 bg-card p-3">
  {#if promptSlots.length > 0}
    <PromptSlotBar
      slots={promptSlots}
      values={promptSlotValues}
      {disabled}
      onchange={(nextVals) => onPromptSlotChange?.(nextVals)}
    />
  {/if}

  {#if activeTrigger}
    <ChatRichTriggerMenu
      trigger={activeTrigger}
      slashItems={matchedSlashItems}
      mentionItems={matchedMentionItems}
      loading={mentionLoading}
      onSelectSlash={selectSlash}
      onSelectMention={selectMention}
    />
  {/if}

  <PromptInput
    bind:value
    bind:attachments
    {disabled}
    {loading}
    placeholder="Type a message…"
    ariaLabel="Message AI assistant"
    onsubmit={(detail) => onsubmit?.({ value: detail.value, attachments: detail.attachments })}
    onstop={() => onstop?.()}
  />

  {#if usageTelemetry && (resolvedTotalTokens !== undefined || usageTelemetry.ttftMs !== undefined || usageTelemetry.totalMs !== undefined)}
    <div
      class="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground"
      data-testid="chat-usage-telemetry"
    >
      <div class="flex flex-wrap items-center gap-2">
        {#if usageTelemetry.model}
          <span class="font-medium text-foreground">{usageTelemetry.model}</span>
        {/if}
        {#if resolvedTotalTokens !== undefined}
          <span data-telemetry-tokens={resolvedTotalTokens}>
            {resolvedTotalTokens} tokens
            {#if usageTelemetry.promptTokens !== undefined && usageTelemetry.completionTokens !== undefined}
              ({usageTelemetry.promptTokens} in / {usageTelemetry.completionTokens} out)
            {/if}
          </span>
        {/if}
      </div>
      <div class="flex items-center gap-2">
        {#if usageTelemetry.ttftMs !== undefined}
          <span data-telemetry-ttft={usageTelemetry.ttftMs}>TTFT {usageTelemetry.ttftMs}ms</span>
        {/if}
        {#if usageTelemetry.totalMs !== undefined}
          <span data-telemetry-total-ms={usageTelemetry.totalMs}>{usageTelemetry.totalMs}ms</span>
        {/if}
      </div>
    </div>
  {/if}
</footer>
