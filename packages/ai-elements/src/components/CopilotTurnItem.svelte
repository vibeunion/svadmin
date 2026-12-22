<script lang="ts">
  import { Check, Copy, LoaderCircle, Pencil, RotateCcw, ThumbsDown, ThumbsUp, Volume2, VolumeX, X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import type { ThoughtStepClockMap } from '../copilot-rich-ux.js';
  import type { ThoughtToolRendererRegistry } from '../copilot-tool-cards.js';
  import { speakWithWebSpeech, stopWebSpeech } from '../inline-prompt-slots.js';
  import type { LiveOpenUIFenceSnapshot } from '../live-openui-fence.js';
  import type { ArtifactLifecycleStatusPill } from '../openui-tool-stream-state.js';
  import type { ThoughtChainNode } from '../thought-chain.js';
  import Bubble from './Bubble.svelte';
  import MessageBranch from './MessageBranch.svelte';
  import Response from './Response.svelte';
  import ThoughtChain from './ThoughtChain.svelte';

  export type CopilotFeedbackRating = 'like' | 'dislike' | 'default';

  export interface CopilotTurnAttachment {
    readonly id: string;
    readonly name: string;
    readonly mimeType: string;
    readonly sizeBytes: number;
    readonly contentPreview?: string;
    readonly imageDataUrl?: string;
  }

  export interface CopilotTurnBranchVersion {
    readonly branchId: string;
    readonly requestId: string;
    readonly prompt: string;
    text: string;
    displayMarkdown?: string;
    openUIProgram?: string | null;
    artifactStatusPill?: ArtifactLifecycleStatusPill;
    thoughtNodes?: readonly ThoughtChainNode[];
    thoughtClocks?: ThoughtStepClockMap;
    status: 'queued' | 'streaming' | 'complete' | 'error' | 'cancelled';
    feedback?: CopilotFeedbackRating;
  }

  export interface CopilotBranchedTurn {
    readonly id: string;
    readonly attachments: readonly CopilotTurnAttachment[];
    activeBranchIndex: number;
    branches: CopilotTurnBranchVersion[];
  }

  type Props = {
    turn: CopilotBranchedTurn;
    toolRenderers?: ThoughtToolRendererRegistry;
    enableStructuredToolCards?: boolean;
    liveSurfaceSnippet?: Snippet<[LiveOpenUIFenceSnapshot]>;
    onCancelQueued?: (requestId: string) => void;
    onPromoteQueued?: (requestId: string) => void;
    onEditSubmit?: (turnId: string, editedPrompt: string) => void;
    onRegenerate?: (turnId: string) => void;
    onBranchSelect?: (turnId: string, branchIndex: number) => void;
    onFeedbackChange?: (turnId: string, rating: CopilotFeedbackRating) => void;
    /** Optional external inline-edit enable flag (defaults to whether onEditSubmit is provided). */
    editable?: boolean;
    /** Optional sibling branch count for Bubble-style < 1 / N > switching. */
    siblingCount?: number;
    currentSibling?: number;
    onSwitchBranch?: (nextIndex: number) => void;
    streamingAnimation?: 'none' | 'fade' | 'gradient';
  };

  let {
    turn,
    toolRenderers,
    enableStructuredToolCards = true,
    liveSurfaceSnippet,
    onCancelQueued,
    onPromoteQueued,
    onEditSubmit,
    onRegenerate,
    onBranchSelect,
    onFeedbackChange,
    editable,
    siblingCount,
    currentSibling = 0,
    onSwitchBranch,
    streamingAnimation = 'none',
  }: Props = $props();

  const canEditTurn = $derived(editable ?? Boolean(onEditSubmit));

  let editing = $state(false);
  let editDraft = $state('');
  let copied = $state(false);
  let speaking = $state(false);

  const activeBranch = $derived(
    turn.branches[Math.max(0, Math.min(turn.activeBranchIndex, Math.max(0, turn.branches.length - 1)))],
  );
  const effectiveMarkdown = $derived(activeBranch?.displayMarkdown ?? activeBranch?.text ?? '');

  function beginEdit(): void {
    if (!activeBranch) return;
    editDraft = activeBranch.prompt;
    editing = true;
  }

  function cancelEdit(): void {
    editing = false;
    editDraft = '';
  }

  function confirmEdit(): void {
    const nextPrompt = editDraft.trim();
    if (!nextPrompt) return;
    editing = false;
    onEditSubmit?.(turn.id, nextPrompt);
  }

  function toggleFeedback(target: 'like' | 'dislike'): void {
    if (!activeBranch) return;
    const nextRating: CopilotFeedbackRating = activeBranch.feedback === target ? 'default' : target;
    onFeedbackChange?.(turn.id, nextRating);
  }

  async function copyAnswer(): Promise<void> {
    if (!effectiveMarkdown) return;
    try {
      await globalThis.navigator?.clipboard?.writeText(effectiveMarkdown);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 1400);
    } catch {
      copied = false;
    }
  }

  function toggleAudioReadout(): void {
    if (!effectiveMarkdown) return;
    if (speaking) {
      stopWebSpeech();
      speaking = false;
      return;
    }
    const started = speakWithWebSpeech(effectiveMarkdown, {
      onEnd: () => {
        speaking = false;
      },
    });
    speaking = started;
  }
</script>

{#if activeBranch}
  <article
    class="svadmin-copilot-turn"
    data-testid="copilot-turn"
    data-copilot-turn-id={turn.id}
    data-copilot-turn-status={activeBranch.status}
  >
    <div class="svadmin-copilot-user-bubble">
      {#if editing}
        <div class="svadmin-copilot-edit-box" data-testid="copilot-edit-box">
          <input
            type="text"
            class="svadmin-copilot-edit-input"
            aria-label="Edit message prompt"
            bind:value={editDraft}
            onkeydown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                confirmEdit();
              } else if (e.key === 'Escape') {
                cancelEdit();
              }
            }}
          />
          <div class="svadmin-copilot-edit-actions">
            <button type="button" class="svadmin-copilot-mini-btn" aria-label="Confirm edit" onclick={confirmEdit}>
              <Check size={11} aria-hidden="true" />
            </button>
            <button type="button" class="svadmin-copilot-mini-btn" aria-label="Cancel edit" onclick={cancelEdit}>
              <X size={11} aria-hidden="true" />
            </button>
          </div>
        </div>
      {:else}
        <div class="svadmin-copilot-user-head">
          <span>{activeBranch.prompt}</span>
          {#if canEditTurn && onEditSubmit && activeBranch.status !== 'streaming'}
            <button
              type="button"
              class="svadmin-copilot-mini-btn"
              aria-label="Edit message and branch"
              data-testid="copilot-edit-turn"
              onclick={beginEdit}
            >
              <Pencil size={11} aria-hidden="true" />
            </button>
          {/if}
        </div>
      {/if}
      {#if turn.attachments.length > 0}
        <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
          {#each turn.attachments as att (att.id)}
            {#if att.imageDataUrl}
              <img
                src={att.imageDataUrl}
                alt={att.name}
                class="svadmin-copilot-att-thumb"
                data-testid="copilot-turn-image-preview"
              />
            {:else}
              <span class="rounded bg-background/70 px-1.5 py-0.5 font-mono text-[10px]">{att.name}</span>
            {/if}
          {/each}
        </div>
      {/if}
    </div>

    {#if turn.branches.length > 1}
      <div class="svadmin-copilot-branch-bar" data-testid="copilot-branch-switcher">
        <MessageBranch
          currentBranch={turn.activeBranchIndex}
          total={turn.branches.length}
          onBranchChange={(idx) => onBranchSelect?.(turn.id, idx)}
        />
      </div>
    {:else if (siblingCount ?? 0) > 1 && onSwitchBranch}
      <div class="svadmin-copilot-branch-bar" data-testid="copilot-branch-switcher">
        <Bubble
          from="user"
          variant="borderless"
          text=""
          siblingCount={siblingCount ?? 0}
          currentSibling={currentSibling}
          {onSwitchBranch}
        />
      </div>
    {/if}

    {#if activeBranch.thoughtNodes && activeBranch.thoughtNodes.length > 0}
      <ThoughtChain
        items={activeBranch.thoughtNodes}
        size="sm"
        locale="en"
        title="Agent Execution Trace"
        {...(toolRenderers ? { toolRenderers } : {})}
        enableStructuredCards={enableStructuredToolCards}
      />
    {/if}

    {#if activeBranch.status === 'queued'}
      <div class="svadmin-copilot-queued-row" data-testid="copilot-queued-turn">
        <span class="text-xs text-muted-foreground">Queued next in stream…</span>
        <div class="svadmin-copilot-actions">
          {#if onPromoteQueued}
            <button
              type="button"
              class="svadmin-copilot-mini-btn px-2"
              data-testid="copilot-promote-queued"
              onclick={() => onPromoteQueued(activeBranch.requestId)}
            >
              Send Now
            </button>
          {/if}
          <button
            type="button"
            class="svadmin-copilot-mini-btn px-2"
            data-testid="copilot-cancel-queued"
            onclick={() => onCancelQueued?.(activeBranch.requestId)}
          >
            Cancel
          </button>
        </div>
      </div>
    {:else if activeBranch.status === 'streaming' && !effectiveMarkdown && (!activeBranch.thoughtNodes || activeBranch.thoughtNodes.length === 0)}
      <p class="svadmin-ai__muted flex items-center gap-2 py-2 text-xs">
        <LoaderCircle class="size-3.5 animate-spin" aria-hidden="true" />
        Analyzing…
      </p>
    {:else if effectiveMarkdown}
      {#if activeBranch.artifactStatusPill}
        <div class="flex items-center justify-end"><span class="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground" data-testid="copilot-artifact-status-pill" data-status-pill={activeBranch.artifactStatusPill}>{activeBranch.artifactStatusPill}</span></div>
      {/if}
      <div class="rounded border border-primary/10 bg-primary/5 p-3 text-sm">
        <Response
          text={effectiveMarkdown}
          streaming={activeBranch.status === 'streaming'}
          {streamingAnimation}
          {...(liveSurfaceSnippet ? { liveSurfaceSnippet } : {})}
        />
      </div>
      {#if activeBranch.status === 'complete' || activeBranch.status === 'error'}
        <div class="svadmin-copilot-actions" role="toolbar" aria-label="Message actions" data-testid="copilot-turn-actions">
          <button
            type="button"
            class="svadmin-copilot-mini-btn"
            aria-label="Helpful response"
            aria-pressed={activeBranch.feedback === 'like'}
            data-testid="copilot-feedback-like"
            onclick={() => toggleFeedback('like')}
          >
            <ThumbsUp size={11} aria-hidden="true" />
          </button>
          <button
            type="button"
            class="svadmin-copilot-mini-btn"
            aria-label="Unhelpful response"
            aria-pressed={activeBranch.feedback === 'dislike'}
            data-testid="copilot-feedback-dislike"
            onclick={() => toggleFeedback('dislike')}
          >
            <ThumbsDown size={11} aria-hidden="true" />
          </button>
          <button
            type="button"
            class="svadmin-copilot-mini-btn"
            aria-label={speaking ? 'Stop reading aloud' : 'Read response aloud'}
            aria-pressed={speaking}
            data-testid="copilot-action-audio"
            onclick={toggleAudioReadout}
          >
            {#if speaking}
              <VolumeX size={11} aria-hidden="true" />
            {:else}
              <Volume2 size={11} aria-hidden="true" />
            {/if}
          </button>
          <button
            type="button"
            class="svadmin-copilot-mini-btn"
            aria-label="Copy response"
            data-testid="copilot-action-copy"
            onclick={() => void copyAnswer()}
          >
            {#if copied}
              <Check size={11} aria-hidden="true" />
            {:else}
              <Copy size={11} aria-hidden="true" />
            {/if}
          </button>
          {#if onRegenerate}
            <button
              type="button"
              class="svadmin-copilot-mini-btn"
              aria-label="Regenerate response"
              data-testid="copilot-action-regenerate"
              onclick={() => onRegenerate(turn.id)}
            >
              <RotateCcw size={11} aria-hidden="true" />
            </button>
          {/if}
        </div>
      {/if}
    {/if}
  </article>
{/if}

<style>
  .svadmin-copilot-turn { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-copilot-user-bubble { align-self: flex-end; max-width: 92%; padding: 0.375rem 0.625rem; border-radius: 0.5rem; background: var(--muted); color: var(--foreground); font-size: 0.75rem; }
  .svadmin-copilot-user-head { display: flex; align-items: flex-start; gap: 0.375rem; justify-content: space-between; }
  .svadmin-copilot-edit-box { display: flex; align-items: center; gap: 0.25rem; }
  .svadmin-copilot-edit-input { flex: 1; min-width: 8rem; height: 1.625rem; padding: 0 0.375rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.75rem; }
  .svadmin-copilot-edit-actions { display: flex; gap: 0.1875rem; }
  .svadmin-copilot-att-thumb { width: 2.5rem; height: 2.5rem; object-fit: cover; border-radius: 0.25rem; border: 1px solid var(--border); }
  .svadmin-copilot-branch-bar { align-self: flex-end; display: flex; align-items: center; }
  .svadmin-copilot-branch-bar :global(.svadmin-ai-message-branch) { display: inline-flex; width: auto; align-items: center; gap: 0.25rem; }
  .svadmin-copilot-queued-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.375rem 0.5rem; border: 1px dashed var(--border); border-radius: 0.375rem; }
  .svadmin-copilot-actions { display: flex; align-items: center; gap: 0.25rem; }
  .svadmin-copilot-mini-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 1.375rem; height: 1.375rem; padding: 0 0.25rem; border: 1px solid transparent; border-radius: 0.25rem; background: transparent; color: var(--muted-foreground); font-size: 0.6875rem; cursor: pointer; }
  .svadmin-copilot-mini-btn:hover, .svadmin-copilot-mini-btn[aria-pressed='true'] { border-color: var(--border); background: var(--muted); color: var(--primary); }
</style>
