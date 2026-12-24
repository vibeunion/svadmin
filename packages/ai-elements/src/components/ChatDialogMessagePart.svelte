<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ChatDialogSurfaceCanvasContext } from './chat-dialog-persistence.js';
  import type { ResolvedGeneratedComponent } from './chat-dialog-stream.js';
  import type { ChatMessage, ChatMessagePart } from '../contracts.js';
  import { splitInlineSurfaceDslSegments } from '../inline-surface-dsl.js';
  import { safeResourceUrl } from '../utils.js';
  import ChatActionApprovalCard from './ChatActionApprovalCard.svelte';
  import Reasoning from './Reasoning.svelte';
  import Response from './Response.svelte';
  import Sources from './Sources.svelte';
  import Tool from './Tool.svelte';

  type Props = {
    message: ChatMessage;
    part: ChatMessagePart;
    partIndex: number;
    surfaceCanvas?: Snippet<[ChatDialogSurfaceCanvasContext]>;
    onMergeInlineSurface?: ((payload: { readonly dsl: string; readonly messageId: string }) => void) | undefined;
    approvalErrors: ReadonlyMap<string, string>;
    pendingApprovalEntries: ReadonlyMap<string, unknown>;
    allowApprovalEdit: boolean;
    respondToApproval: (
      approvalId: string,
      partId: string | undefined,
      decision: 'approved' | 'rejected',
      editedArgs?: Record<string, unknown>,
    ) => Promise<void>;
    resolveGeneratedComponent: (
      name: string,
      props: Record<string, unknown>,
    ) => ResolvedGeneratedComponent | { error: 'unavailable' | 'invalid' };
  };

  let {
    message,
    part,
    partIndex,
    surfaceCanvas,
    onMergeInlineSurface,
    approvalErrors,
    pendingApprovalEntries,
    allowApprovalEdit,
    respondToApproval,
    resolveGeneratedComponent,
  }: Props = $props();
</script>

{#if part.type === 'text'}
  {@const partStreaming = message.status === 'streaming' && partIndex === message.parts.length - 1}
  {#if surfaceCanvas && message.role === 'assistant' && part.text.includes('```surface-dsl')}
    {#each splitInlineSurfaceDslSegments(part.text) as segment, segIdx (`${message.id}-${partIndex}-seg-${segIdx}`)}
      {#if segment.kind === 'markdown'}
        <Response text={segment.text} streaming={partStreaming && segIdx === splitInlineSurfaceDslSegments(part.text).length - 1} />
      {:else}
        <div class="my-2 rounded-md border border-border/70 p-2" data-testid="chat-inline-surface-canvas" data-surface-complete={segment.complete ? 'true' : 'false'}>
          {@render surfaceCanvas({ dsl: segment.dsl, complete: segment.complete, streaming: partStreaming && !segment.complete })}
          {#if segment.complete && onMergeInlineSurface}
            <div class="mt-2 flex justify-end border-t border-border/60 pt-1.5">
              <button type="button" class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-border bg-transparent text-foreground hover:bg-muted text-xs" data-testid="chat-inline-surface-merge-btn" onclick={() => onMergeInlineSurface({ dsl: segment.dsl, messageId: message.id })}>Merge to Active Canvas</button>
            </div>
          {/if}
        </div>
      {/if}
    {/each}
  {:else}
    <Response text={part.text} streaming={partStreaming} />
  {/if}
{:else if part.type === 'reasoning'}
  <Reasoning
    text={part.text}
    streaming={message.status === 'streaming' && part.streaming !== false}
    open={message.status === 'streaming' && part.streaming !== false}
  />
{:else if part.type === 'tool-call'}
  <Tool {part} />
{:else if part.type === 'tool-result'}
  <Tool
    name={part.tool}
    output={part.output ?? part.error}
    state={part.error ? 'output-error' : 'output-available'}
    open={Boolean(part.error)}
  />
{:else if part.type === 'source'}
  <Sources sources={[part.source]} />
{:else if part.type === 'image'}
  {@const imageUrl = safeResourceUrl(part.src)}
  {#if imageUrl}
    <img
      src={imageUrl}
      alt={part.alt ?? 'Generated image'}
      class="max-h-80 max-w-full rounded border border-border object-contain"
      width={part.width}
      height={part.height}
      loading="lazy"
    />
  {:else}
    <span class="text-muted-foreground text-xs">Image unavailable</span>
  {/if}
{:else if part.type === 'file'}
  {@const fileUrl = safeResourceUrl(part.file.url)}
  {#if fileUrl}
    <a
      href={fileUrl}
      class="inline-flex min-h-8 items-center text-primary underline underline-offset-4"
      download={part.file.name}
      rel="external"
    >
      {part.file.name}
    </a>
  {:else}
    <span class="inline-flex min-h-8 items-center text-sm">{part.file.name}</span>
  {/if}
{:else if part.type === 'approval'}
  {#if part.approved === undefined}
    {@const approvalError = approvalErrors.get(part.approvalId)}
    {@const approvalPending = pendingApprovalEntries.has(part.approvalId)}
    <ChatActionApprovalCard
      approvalId={part.approvalId}
      tool={part.tool}
      description={part.description}
      input={part.input}
      editable={allowApprovalEdit}
      pending={approvalPending}
      {...(approvalError !== undefined ? { error: approvalError } : {})}
      onApprove={(editedInput) => void respondToApproval(part.approvalId, part.id, 'approved', editedInput)}
      onReject={() => void respondToApproval(part.approvalId, part.id, 'rejected')}
    />
  {:else}
    <Tool
      name={part.tool}
      input={part.input}
      state={part.approved ? 'approval-responded' : 'output-denied'}
      output={part.approved ? 'Approved' : 'Rejected'}
      open={true}
    />
  {/if}
{:else if part.type === 'component'}
  {@const generated = resolveGeneratedComponent(part.name, part.props)}
  {#if 'error' in generated && generated.error === 'unavailable'}
    <div class="rounded border border-border bg-muted p-3 text-xs" role="status">
      Component unavailable: {part.name}
    </div>
  {:else if 'error' in generated}
    <div class="rounded border border-border bg-muted p-3 text-xs" role="status">
      Component invalid: {part.name}
    </div>
  {:else}
    <svelte:boundary>
      <generated.component {...generated.props} />
      {#snippet failed()}
        <div class="rounded border border-border bg-muted p-3 text-xs" role="status">
          Component failed: {part.name}
        </div>
      {/snippet}
    </svelte:boundary>
  {/if}
{/if}
