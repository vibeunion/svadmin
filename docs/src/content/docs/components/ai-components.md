---
title: AI UI Components
description: Pre-built, AI-centric components powered by ChatProvider for 10x faster Copilot integrations.
---

# AI Features

SVAdmin supports multiple high-level AI UI components out-of-the-box. These components utilize the core `ChatProvider` interface to instantly turn your admin dashboard into a smart, conversational copilot application.

AI components remain inside the current tenant, resource, permission, and audit
boundaries. Suggestions and read-only summaries must be visibly distinct from
actions that mutate data. Destructive, billing, permission, and bulk operations
always require explicit user confirmation, and server-side authorization remains
the source of truth.

## Prerequisites

Before using the AI components, pass a `ChatProvider` into the owning `AdminApp` tree:

```bash
bun add @svadmin/ai-elements @svadmin/core typebox @tanstack/svelte-query svelte
```

```svelte
<script lang="ts">
import { AdminApp } from '@svadmin/ui';
import { ChatDialog } from '@svadmin/ai-elements';

const chatProvider = {
  async *sendMessage(messages, options) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
      signal: options?.signal,
    });
    if (!response.ok) throw new Error(`Chat request failed: ${response.status}`);
    if (!response.body) return;

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        if (text) yield text;
      }
      const tail = decoder.decode();
      if (tail) yield tail;
    } finally {
      reader.releaseLock();
    }
  },
};
</script>

<AdminApp {dataProvider} {resources} {chatProvider}>
  {#snippet aiAssistant({ docked, scope, ownerScope })}
    <ChatDialog
      {docked}
      {scope}
      {ownerScope}
      persistKey={`user:${currentUser.id}:assistant`}
    />
  {/snippet}
</AdminApp>
```

`ChatDialog` keeps history in memory by default. A non-empty `persistKey` opts into
`localStorage`; include a stable, non-secret user identity in that key so accounts
sharing the same browser cannot restore each other's conversations. Use
`onPersist` and `onRestore` when the host owns server-side history. A restore
failure blocks subsequent writes for that history scope so an empty fallback
cannot overwrite remote history; handle the failure through `onPersistenceError`.

Import the component styles once in your application stylesheet:

```css
@import '@svadmin/ai-elements/tailwind.css';
```

For Vite SSR, bundle the package's Svelte and ESM dependency boundary:

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  ssr: {
    noExternal: [
      '@tanstack/svelte-query',
      '@xyflow/svelte',
      '@xyflow/system',
      'katex',
      'streamdown-svelte',
    ],
  },
});
```

## Composable message primitives

Use `Conversation`, `Message`, `Response`, `PromptInput`, and `PromptSlotBar` for the main chat flow. Message bodies can compose `Reasoning`, `Tool`, `Sources`, and `InlineCitation` around structured `ChatMessagePart` values. For headless state and host data synchronization, use `createChatSession`, `createDraftBackedConversationStorage`, and `createGenerativeAdminLoop` (or import zero-Svelte primitives from `@svadmin/ai-elements/contracts`).

Additional agent surfaces are grouped by purpose:

- Chat and workflow: `ChainOfThought`, `Checkpoint`, `Confirmation`, `Plan`, `Question`, `Queue`, `Shimmer`, `Suggestion`, and `Task`
- Context and generated output: `Attachments`, `ModelSelector`, `Context`, `Artifact`, `Image`, `OpenIn`, and `WebPreview`
- Developer output: `Agent`, `CodeBlock`, `Commit`, `EnvironmentVariables`, `FileTree`, `JSXPreview`, `PackageInfo`, `Sandbox`, `SchemaDisplay`, `Snippet`, `StackTrace`, `Terminal`, and `TestResults`
- Voice: `AudioPlayer`, `MicSelector`, `Persona`, `SpeechInput`, `Transcription`, and `VoiceSelector`
- Workflow canvas: `Canvas`, `Connection`, `Controls`, `Edge`, `Node`, `Panel`, and `Toolbar`
- Utilities: `CopyButton`, `Loader`, `ContextIcon`, `TokensWithCost`, `ToolStatusBadge`, and `PromptInputSpeechButton`

Generated components are registered through a TypeBox schema. Model-provided
props are decoded before Svelte receives them. Root object schemas are strict by
default, so undeclared fields are rejected without requiring callers to repeat
`additionalProperties: false`:

```svelte
<script lang="ts">
  import { Type } from 'typebox';
  import { ChatDialog, defineGeneratedComponent } from '@svadmin/ai-elements';
  import InventorySummary from './InventorySummary.svelte';

  const componentRegistry = {
    InventorySummary: defineGeneratedComponent({
      component: InventorySummary,
      schema: Type.Object({
        warehouse: Type.String(),
        count: Type.Integer({ minimum: 0 }),
      }),
    }),
  };
</script>

<ChatDialog {componentRegistry} />
```

## AI workspace boundary

SVAdmin uses external AI workspace patterns as an interaction and product-model reference for
enterprise AI workspaces, not as a React dependency or a promise of API or
pixel-level compatibility. The mapped core loop is:

| Interaction model | SVAdmin surface | Status |
| --- | --- | --- |
| Welcome / Suggestion | `ConversationEmptyState`, `Suggestion`, `SmartSuggest` | `stable` |
| Conversation / Message / Bubble | `Conversation`, `Message`, `Response` | `stable` |
| Sender | `PromptInput` compound components | `stable` |
| Streaming / Stop / Retry | `ChatProvider`, `ChatDialog` | `stable` |
| Thought / Tool | `Reasoning`, `ChainOfThought`, `Tool`, `AgentProvider` | `stable` |
| Confirmation | `Confirmation`, `needsApproval`, `executeAdminTool` | `stable` |
| Task / Plan / Queue | `Task`, `Plan`, `Queue`, `Checkpoint` | `experimental` |
| Command tool | `AICommandBar` | `stable` |

The enterprise boundary remains mandatory: tenant, resource, permission,
server-side authorization, redaction, audit, and conversation isolation. Model
output must never be treated as a trusted mutation. The machine-readable
contract is exported as `AI_WORKSPACE_CAPABILITIES`; only `stable` capabilities
are part of the current enterprise AI workspace commitment.

The exported `AI_ELEMENT_PARITY` manifest separately tracks package-surface,
behavioral, and visual verification against its pinned upstream commit. An
exact export name does not by itself imply interaction or pixel parity.
`JSXPreview` uses a restricted TypeBox-validated parser, while
`Tool.getStatusBadge` returns metadata for Svelte rendering rather than a React
element; both are recorded as intentional behavioral differences.

---

## 1. ChatDialog (Floating Copilot)
A floating action button (FAB) that opens a rich chat window similar to Intercom or Microsoft Copilot. It supports:
- **Streaming Markdown** with syntax highlighting
- **Action Buttons** (AI can trigger UI actions)
- **Context Awareness** (automatically extracts current route, resource, and record ID)
- **Persistence** opt-in, user-isolated local history or host-owned callbacks

```svelte
<script>
  import { ChatDialog } from '@svadmin/ai-elements';
</script>

<!-- In-memory only unless persistKey/onPersist/onRestore is supplied. -->
<ChatDialog persistKey={`user:${currentUser.id}:assistant`} />
```

---

## 2. SmartSuggest (AI Autocomplete)
An unobtrusive input field that displays ghost text predicting what the user will type next, based on context and current input.

```svelte
<script>
  import { SmartSuggest } from '@svadmin/ai-elements';
  let title = $state('');
</script>

<SmartSuggest 
  bind:value={title} 
  context="Writing a product title for a blue cotton t-shirt" 
  placeholder="Product Name..." 
/>
```

---

## 3. AICommandBar (Natural Language Query)
Enhances the standard Command Palette (Ctrl+K) with an AI mode. If the user presses `Ctrl+Enter`, their query is sent to the AI instead of searching navigation routes.

```svelte
<script>
  import { AICommandBar } from '@svadmin/ai-elements';
  let open = $state(false);
</script>

<AICommandBar bind:open />
```

---

## 4. CopilotPanel (Context-Aware Assistant)
A right-side slide-out panel that automatically fetches smart insights specifically tailored for the page the admin is viewing.

```svelte
<script>
  import { CopilotPanel } from '@svadmin/ai-elements';
</script>

<!-- Pulls context automatically via getChatContext() -->
<CopilotPanel open={true} />
```

---

## 5. InsightCard (Dashboard Analytics)
A dashboard card widget that takes a raw data string (context) and generates an executive summary summary.

```svelte
<script>
  import { InsightCard } from '@svadmin/ai-elements';
</script>

<InsightCard 
  title="Weekly Revenue Insights"
  context="Revenue: $14,000. Top Category: Electronics (+12%). Returns: 4%."
/>
```

---

## 6. AnomalyBadge (Data Marker)
Highlights data deviations dynamically. Automatically colors green/red based on differences against your specified baseline.

```svelte
<script>
  import { AnomalyBadge } from '@svadmin/ui';
</script>

<!-- If 1500 deviates by >20% from 800, it renders as an anomaly badge -->
<AnomalyBadge 
  value={1500} 
  baseline={800} 
  threshold={0.2} 
/>
```

---

## 7. VoiceInput (Web Speech API)
A minimal toggle button that uses browser-native `SpeechRecognition` to transcribe voice to text.

```svelte
<script>
  import { VoiceInput } from '@svadmin/ai-elements';
  let speechText = $state('');
</script>

<VoiceInput onresult={(text) => speechText = text} />
```

---

## Response & Incremental Streaming Markdown

The composable response renderer used by `ChatDialog` and `CopilotPanel` integrates `createIncrementalMarkdownProcessor` so long streaming answers remain responsive without relaxing HTML escaping (`skipHtml={true}`):

- **Heading-based section memoization (`incremental={true}`)**: Splits Markdown at `#`–`###` headings outside fenced code blocks into memoized `frozenSections` and an `activeTail`, re-processing only the growing tail on each token chunk.
- **Live incomplete-syntax completion (`completeIncompleteSyntax`)**: While `streaming={true}`, automatically closes open fenced code blocks, inline backticks, `**` bold, `~~` strikethrough, `[label](url` links, and GFM table header separator rows (`| --- | --- |`) so streaming tables do not collapse into raw pipe text mid-header.
- **Currency dollar guard (`protectCurrencyMath={true}`)**: Escapes literal currency figures such as `$19.99 to $49.99`, `$1,200`, or `$50k` outside code spans and `$$...$$` display equations so pairs of dollar amounts in prose never falsely trigger LaTeX math mode.

```svelte
<script lang="ts">
  import { Response } from '@svadmin/ai-elements';

  let partialMarkdown = $state('## Q4 Fulfillment Audit\nUnit price moved from $19.99 to $49.99.\n\n| Warehouse | Stock |\n| Tokyo | 120');
</script>

<Response
  text={partialMarkdown}
  streaming={true}
  incremental={true}
  protectCurrencyMath={true}
/>
```

For headless preprocessing in services, Web Workers, or unit tests, import directly from the zero-Svelte `@svadmin/ai-elements/contracts` subpath:

```ts
import {
  completeIncompleteStreamingMarkdown,
  createIncrementalMarkdownProcessor,
  protectCurrencyDollarAmounts,
  splitIncrementalMarkdownSections,
} from '@svadmin/ai-elements/contracts';

const processor = createIncrementalMarkdownProcessor(128);
const safeMarkdown = processor.process(rawChunk, {
  streaming: true,
  incremental: true,
  protectCurrencyMath: true,
});
```

---

## 8. Structured Prompt Slots (`PromptSlotBar`)

Free-form natural language prompts in admin consoles often hallucinate resource identifiers or enum keys. `deriveResourcePromptSlots` inspects your `ResourceDefinition[]` array to automatically generate structured slots for **Intent**, **Resource**, up to two `select` enum fields (`field:<key>`), and a primary searchable or numeric filter (`query:<key>`). Pair `<PromptSlotBar>` with `compilePromptFromSlots` to emit deterministic `[Label: Value]` prefixes:

```svelte
<script lang="ts">
  import {
    PromptSlotBar,
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '@svadmin/ai-elements';
  import type { ResourceDefinition } from '@svadmin/core';

  let { resources }: { resources: readonly ResourceDefinition[] } = $props();

  const slotPack = $derived(deriveResourcePromptSlots(resources, 'sales_orders'));
  let slotValues = $derived<PromptSlotValues>({ ...slotPack.initialValues });
  let freeText = $state('');

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const compiled = compilePromptFromSlots(slotPack.slots, slotValues, freeText);
    // Example compiled.prompt:
    // [Intent: Filter & Diagnose (filter)] [Resource: Sales Orders (sales_orders)] [Status: Pending (pending)]
    // Check delayed shipments
    sendToAssistant(compiled.prompt, compiled.activeSlots);
  }
</script>

<form onsubmit={handleSubmit}>
  <PromptSlotBar slots={slotPack.slots} bind:values={slotValues} />
  <input
    type="text"
    bind:value={freeText}
    placeholder="Optional details…"
  />
  <button type="submit">Send</button>
</form>
```

`<CopilotPanel>` enables this slot bar out of the box (`enablePromptSlots={true}`) and re-scopes the default resource slot automatically as the admin navigates routes.

---

## 9. Headless Multi-Conversation State Machine (`createChatSession`)

`createChatSession` provides a Svelte 5 Runes controller for conversational workspaces—mirroring the ergonomics of [`useRequest`](/hooks/data/) on the data side:

- **Multi-thread management**: Exposes reactive `conversations`, `activeConversationId`, `messages`, and `status` (`'idle' | 'streaming' | 'awaiting_approval' | 'error'`), with `createConversation`, `switchConversation`, `renameConversation`, `deleteConversation`, and automatic first-prompt title derivation.
- **Epoch cancellation & stream retry**: Cancels in-flight streams via `AbortController` when switching threads or sending a new prompt, retries transient stream drops with exponential backoff (`maxStreamRetries`, `retryBaseDelayMs`), and supports `retryLast()`.
- **Auth-scoped IndexedDB persistence**: `createDraftBackedConversationStorage(draftStore, identity)` bridges [`@svadmin/core/browser-storage`](/guides/browser-storage/) (`ScopedDraftStore`) so conversation threads stay isolated per authenticated tenant and user.

```ts
import {
  createChatSession,
  createDraftBackedConversationStorage,
} from '@svadmin/ai-elements';
import { createScopedDraftStore, defineDraftContract } from '@svadmin/core/browser-storage';
import { Type } from 'typebox';

const chatDraftContract = defineDraftContract({
  id: 'copilot-threads',
  version: 1,
  ttlMs: 7 * 24 * 60 * 60 * 1000,
  schema: Type.Object({
    threads: Type.Array(Type.Any()),
  }),
});

const draftStore = createScopedDraftStore({ contract: chatDraftContract });

const session = createChatSession({
  provider: () => chatProvider,
  context: () => ({ currentResource: 'products', currentView: 'list' }),
  storage: createDraftBackedConversationStorage(draftStore, () => ({
    userId: currentUser.id,
    tenantId: currentUser.tenantId,
    scopeKey: 'admin-copilot',
  })),
  maxStreamRetries: 2,
});

await session.hydrate();
await session.send('Summarize low-stock SKUs');
```

---

## 10. Generative Admin Live Loop (`createGenerativeAdminLoop`)

When an AI copilot or [Reactive Surface](/guides/reactive-surface/) proposes a controlled write (`create`, `update`, or `delete`), `createGenerativeAdminLoop` bridges authorization, human approval, audit logging, and live host view invalidation in one step:

1. **Allowlist & RBAC preflight**: Rejects resources outside `allowedResources` and runs `AccessControlProvider.can` before touching `DataProvider`.
2. **Mandatory human confirmation**: Gates mutations through `confirmMutation` (`delete` operations always require explicit approval and fail closed if `confirmMutation` is omitted).
3. **Cross-stack cache invalidation**: Once a confirmed mutation succeeds and emits an audit entry to `AuditLogProvider`, the loop automatically calls `invalidateRequestCache` from `@svadmin/core/request-cache` (evicting and silently revalidating matching `useRequest` SWR keys), invalidates `[resource]` and `['svadmin', resource]` on an optional TanStack `queryClient`, and fires `onResourceRefreshed` so open `<AutoTable>`, detail pages, and `SurfaceRenderer` instances refresh immediately.

```svelte
<script lang="ts">
  import {
    CopilotPanel,
    createChatSession,
    createGenerativeAdminLoop,
  } from '@svadmin/ai-elements';
  import { useQueryClient } from '@tanstack/svelte-query';

  const queryClient = useQueryClient();

  const chatSession = createChatSession({
    provider: chatProvider,
  });

  const adminLoop = createGenerativeAdminLoop({
    dataProvider,
    allowedResources: ['products', 'sales_orders'],
    accessControlProvider,
    auditLogProvider,
    queryClient,
    confirmMutation: ({ operation, origin }) =>
      chatSession.requestApproval({ operation, origin }),
    onResourceRefreshed({ resource, kind, invalidatedCacheKeys }) {
      console.info(`[LiveLoop] ${kind} on ${resource} invalidated:`, invalidatedCacheKeys);
      surfaceRenderer?.refresh();
    },
  });

  async function proposeRestock(productId: string, nextStock: number): Promise<void> {
    const outcome = await adminLoop.execute(
      {
        kind: 'update',
        resource: 'products',
        id: productId,
        variables: { stock: nextStock },
      },
      {
        threadId: chatSession.activeConversationId,
        userId: currentUser.id,
        tenantId: currentUser.tenantId,
      },
    );
    chatSession.recordActionOutcome(outcome, `Restock #${productId}`);
  }
</script>

<CopilotPanel
  open={true}
  pendingApprovals={chatSession.pendingApprovals}
  onResolveApproval={(id, approved) => chatSession.resolveApproval(id, approved)}
/>
```

## ChatDialog Multi-Thread, Inline Surface Canvas & Agent Task Orchestrator

`<ChatDialog>` accepts an optional `session` (`createChatSession`) for multi-conversation thread tabs, `promptSlots` for structured `<PromptSlotBar>` chips above the composer, and a `surfaceCanvas` snippet that progressively renders fenced ```` ```surface-dsl ```` blocks inline inside assistant replies.

For multi-step agent runs, `createAgentTaskOrchestrator` (now promoted to `'stable'` under `task-progress` in `AI_WORKSPACE_CAPABILITIES`) connects AG-UI `STEP_STARTED`, `STEP_FINISHED`, `STATE_SNAPSHOT`, and `STATE_DELTA` frames with plan approval, step retry, and 1-click `Checkpoint` rollback:

```ts
import { createAgentTaskOrchestrator } from '@svadmin/ai-elements';

const orchestrator = createAgentTaskOrchestrator({
  initialPlan: {
    title: 'Tenant Schema Upgrade',
    requireApproval: true,
    steps: [{ id: 's1', title: 'Validate diff' }, { id: 's2', title: 'Apply migration' }],
  },
  getMessages: () => session.messages,
});
orchestrator.approvePlan();
const cp = orchestrator.createCheckpoint('Before migration', 's1');
// Roll back messages + stateSnapshot at any time:
orchestrator.restoreCheckpoint(cp.id);
```

## Rich Sender (`/` Slash Commands, `@` Entity Mentions, Paste/Drop Attachments) & Edit-before-Approve HITL

`<ChatDialog>` natively supports `/` slash command menus (`slashCommands`), `@` live business entity mentions (`mentionItems` or async `onSearchMentions`), clipboard paste and drag-and-drop multimodal attachments, **Edit-before-Approve HITL** parameter editing via `<ChatActionApprovalCard>`, and a compact `usageTelemetry` readout bar (Token usage & TTFT latency):

```svelte
<script lang="ts">
  import { ChatDialog, type ChatSlashCommandItem, type ChatMentionEntityItem } from '@svadmin/ai-elements';

  const slashCommands: ChatSlashCommandItem[] = [
    { id: 'audit', command: 'audit', label: 'Run Inventory Audit', template: '/audit inspect SKU anomalies ' },
  ];
  const mentionItems: ChatMentionEntityItem[] = [
    { id: 'SKU-101', label: 'East Hub #101', resource: 'warehouses' },
  ];
</script>

<ChatDialog
  {slashCommands}
  {mentionItems}
  allowEditableApproval={true}
  usageTelemetry={{ promptTokens: 420, completionTokens: 185, ttftMs: 210, model: 'enterprise-v4' }}
  onApproveAction={(toolCallId, approved, editedArgs) => {
    // Operators can fine-tune scalar or JSON arguments inline before approving
    console.info('Approval resolved:', toolCallId, approved, editedArgs);
  }}
/>
```

## OpenAI-Compatible SSE Stream Adapter & `<ThoughtChain>` Multi-Step Timeline

Use `createOpenAiAgentProvider` (or `parseOpenAiSseStream` / `openAiChunksToAgentEvents` from `@svadmin/ai-elements/openai-sse`) to connect standard `/v1/chat/completions` `text/event-stream` gateways with zero external SDK overhead—supporting `delta.content`, `delta.reasoning_content`, multi-index `delta.tool_calls` JSON reassembly, TTFT & `usage` telemetry, `AbortSignal`, and pre-first-token `429 / 502 / 503 / 504` exponential backoff retries.

Pair with `createThoughtChainTracker` (`@svadmin/ai-elements/thought-chain`) and `<ThoughtChain>` (or `<ChatDialog thoughtChainItems>`) to turn AG-UI `STEP_STARTED` / `STEP_FINISHED` and `AgentEvent` streams into timed, collapsible execution timelines:

```svelte
<script lang="ts">
  import {
    ThoughtChain,
    createOpenAiAgentProvider,
    createThoughtChainTracker,
  } from '@svadmin/ai-elements';

  const tracker = createThoughtChainTracker();
  const provider = createOpenAiAgentProvider({
    endpoint: '/api/llm/v1/chat/completions',
    model: 'reasoning-pro',
    maxRetries: 2,
    onUsage: (telemetry) => console.info('SSE usage:', telemetry),
  });

  async function runAudit(): Promise<void> {
    for await (const ev of provider.chat([
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Audit APAC ledger partitions' }] },
    ])) {
      tracker.observeAgentEvent(ev);
    }
  }
</script>

<ThoughtChain items={tracker.getNodes()} title="Agent Execution Trace" locale="en" />
```

---

## Enterprise Governance, RAG, Telemetry & Multi-Agent Handoff Cards

All `480/480` `.svelte` components in `@svadmin/ai-elements` ship zero `<style>` blocks on pure Tailwind CSS v4 semantic utilities (`@svadmin/ai-elements/tailwind.css`). Mount these specialized operational cards inside `CopilotPanel`, `ChatDialog`, or standalone audit views:

| Card Component | Operational Scenario & Key Capabilities |
| --- | --- |
| `ToolCallCard` & `ThoughtToolResultCard` | Structured single-tool execution lifecycle, arguments/result JSON inspector, latency badge, and retry hooks |
| `ToolApprovalBatchCard` | Multi-tool HITL batch gate with `low \| medium \| high` risk pills, `Select Safe Only`, audit note, `onConfirmBatch`, and `onRejectAll` |
| `ExecutionPlanCard` & `SubagentTaskCard` | Multi-step agent DAG / checklist progress tracker and parallel subagent execution monitor |
| `AgentHandoffCard` | A2A / MCP Sampling / Swarm delegation card with context token compression meter, secret redaction count, hop filters, `onApproveHandoff`, and `onInterceptHandoff` |
| `KnowledgeIngestionCard` & `RetrievalProvenanceCard` | RAG document OCR/AST parsing, chunk deduplication, embedding/vector-index sync pipeline (`onRetryDocument`, `onReindexAll`), and chunk provenance attribution |
| `CitationVerificationCard` | Claim-level hallucination audit (`supported \| partial \| contradicted \| unverified`), grounding score `%`, and expandable source quote diff |
| `StructuredOutputValidatorCard` | Constrained-decoding & TypeBox / JSON Schema / OpenUI AST validator with field-path error/repaired diagnostics and `onAutoRepair` |
| `BrowserComputerUseCard` | GUI/Web Agent (`playwright-cdp \| cloud-browser \| desktop-vm \| webmcp-dom`) trajectory inspector with `(x, y)` click markers and instant HITL `onTakeOver` / `onResumeAgent` |
| `AgentSandboxExecutionCard` | Isolated code/command sandbox execution log, exit status, resource limits, and artifact download inspector |
| `ModelRoutingCard` & `ModelComparisonCard` | Multi-model router/fallback inspector (`latency-first \| cost-first \| quality-tier \| canary-hedge`) and side-by-side output evaluator |
| `ContextBudgetBar` & `ContextCacheMetricsCard` | Token window utilization bar and KV/prompt-prefix cache hit/write/saved-USD/TTFT telemetry |
| `VoiceSessionTelemetryCard` | Real-time WebRTC / WebSocket-PCM / SIP full-duplex voice telemetry (RTT, jitter, packet loss, TTFA, VAD barge-in, mute/end controls) |
| `McpServerStatusCard` & `GuardrailPolicyCard` | Connected MCP server health/tool inventory and input/output safety guardrail policy verdict card |
| `MemoryContextCard` & `PromptVariableFormCard` | Scoped long-term memory inspector and typed `{{variable}}` prompt template form runner |
