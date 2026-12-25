# `@svadmin/ai-elements`

Zero-`<style>` pure-Tailwind CSS v4 composable AI Copilot, streaming Markdown/KaTeX/Mermaid response renderer, and enterprise HITL governance/RAG/telemetry/handoff card suite (`480/480` zero-`<style>` `.svelte` components) for Svelte 5 and `svadmin`.

## Install & Tailwind CSS v4 Entry

```bash
bun add @svadmin/ai-elements @svadmin/core typebox @tanstack/svelte-query svelte
```

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/ai-elements/tailwind.css";
```

## Key Capabilities

- **Conversational Shells**: `CopilotPanel`, `ChatDialog`, `AICommandBar`, `Conversation`, `Message`, `Response` (incremental streaming Markdown + `extractStreamingFenceSkeletons`), `PromptInput`, `PromptSlotBar`, `SmartSuggest`, and `VoiceInput`.
- **Enterprise HITL, RAG, Telemetry & Multi-Agent Cards**:
  - `ToolCallCard`, `ThoughtToolResultCard`, `ToolApprovalBatchCard` (risk-tiered batch HITL approval)
  - `ExecutionPlanCard`, `SubagentTaskCard`, `AgentHandoffCard` (A2A / MCP Sampling / Swarm context handoff with compression & secret redaction audit)
  - `KnowledgeIngestionCard`, `RetrievalProvenanceCard`, `CitationVerificationCard` (claim-level hallucination & grounding audit)
  - `StructuredOutputValidatorCard`, `GuardrailPolicyCard`, `McpServerStatusCard`
  - `BrowserComputerUseCard` (GUI/Web Agent trajectory + operator HITL takeover), `AgentSandboxExecutionCard`
  - `ModelRoutingCard`, `ModelComparisonCard`, `ContextBudgetBar`, `ContextCacheMetricsCard`, `VoiceSessionTelemetryCard`, `MemoryContextCard`, `PromptVariableFormCard`
- **Headless Contracts & Streaming Helpers**: `@svadmin/ai-elements/contracts`, `./openai-sse`, `./streaming-state`, `./thought-chain`, `./markdown-engine`, and `defineGeneratedComponent` (strict TypeBox prop validation).

License: MIT
