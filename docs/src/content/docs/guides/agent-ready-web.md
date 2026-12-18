---
title: Agent-Ready Web & WebMCP
description: Automatic /llms.txt and /.well-known/model-context.json discovery, W3C document.modelContext compatibility, cross-iframe read-only postMessage bridging, and confirmation-gated mutations in SVAdmin
---

SVAdmin treats AI browser agents as first-class structured consumers alongside human operators. Instead of forcing agents to guess DOM selectors, click nested filter popovers, or scrape raw table pixels, SVAdmin projects your `ResourceDefinition` contracts into **static/dynamic site discovery endpoints** and **live in-page WebMCP tools** 100% aligned with the W3C / Chrome 150–156 `document.modelContext` specification.

## Three-Tier Agent Architecture

| Tier | Surface | Purpose |
| --- | --- | --- |
| **Tier 1 — Live Page Tools** | `document.modelContext` (W3C WebMCP) & `window.__SVADMIN_AGENT__` | Zero-click table inspection, structured filtering, row selection, safe form draft prefill (`fill`), cross-frame read-only context inspection, and confirmation-gated submission (`submit`). |
| **Tier 2 — Site & Route Discovery** | `/llms.txt` & `/.well-known/model-context.json` | Advertises accessible resources, filterable/searchable fields, URL query filter conventions (`?page=1&pageSize=20&sort=<field>&order=asc\|desc&q=<keyword>&<field>=<value>`), and page tool schemas. |
| **Tier 3 — Semantic DOM Landmarks** | `data-svadmin-component` & `data-svadmin-resource` + A11y tree | Deterministic fallback attributes on `AutoTable` and `AutoForm` roots when operating via accessibility snapshots. |

## Native W3C `document.modelContext` Compatibility

`@svadmin/core/webmcp` matches the W3C WebMCP (`webmcp-types` / `@w3c/webmcp-polyfill` / Chrome 150–156) imperative API contract while preserving SVAdmin's universal `window.__SVADMIN_AGENT__` runtime bridge:

- **Canonical Entrypoint (`EventTarget`)**: Exposes `document.modelContext` only (legacy Chromium pre-150 `navigator.modelContext`, `unregisterTool()`, `provideContext()`, and `clearContext()` are removed). Tool registrations and `AbortSignal` cleanups dispatch standard `"toolchange"` events on `document.modelContext`.
- **`registerTool(tool, { signal, exposedTo }): Promise<void>`**: Unregistration is managed declaratively via `AbortController`. Every origin in `exposedTo` is validated with `isPotentiallyTrustworthyOrigin()` (canonical HTTPS or `localhost` / loopback origins only; wildcards or insecure HTTP origins reject with `SecurityError`).
- **`getTools({ fromOrigins }): Promise<RegisteredTool[]>`**: Returns active tool descriptors with deep-cloned `inputSchema` objects. Cross-origin frame discovery requires a **two-way opt-in handshake**: the provider frame grants the consumer origin in `exposedTo`, and the consumer frame requests the provider origin in `fromOrigins`.
- **`executeTool(tool, inputObject, { signal }): Promise<string>`**: Accepts a `RegisteredTool` descriptor or tool name plus a JSON-serializable plain object, injects a per-call `AbortSignal` into `execute(inputObject, { signal })`, and resolves to the JSON-stringified execution payload.
- **Unified Safety Annotations**: Supports `readOnlyHint`, `consequentialHint` (Chrome 154+ high-stakes human confirmation signal), `untrustedContentHint` (third-party or user-generated text marker), and `debugging` (Chrome 156+ developer-only tool flag). Because `consequentialHint` is advisory in browsers, SVAdmin enforces a protocol-level `userConfirmed` gate on every consequential or mutating tool.

```ts
import { getSvadminAgentBridge } from '@svadmin/core/webmcp';

// Ensure document.modelContext and window.__SVADMIN_AGENT__ are installed
const bridge = getSvadminAgentBridge();
const lifecycle = new AbortController();

document.modelContext.addEventListener('toolchange', () => {
  // Re-index active page tools whenever components mount or unmount
});

await document.modelContext.registerTool(
  {
    name: 'case_summary_inspect',
    description: 'Read sanitized metadata for the active case workspace.',
    inputSchema: {
      type: 'object',
      properties: {
        includeTimeline: { type: 'boolean', description: 'Include recent milestone timestamps' },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      consequentialHint: false,
      untrustedContentHint: false,
      debugging: false,
    },
    execute: async (input, { signal }) => {
      signal.throwIfAborted();
      return {
        caseNo: 'CASE-2026-042',
        includeTimeline: Boolean(input.includeTimeline),
      };
    },
  },
  {
    signal: lifecycle.signal,
    exposedTo: [window.location.origin],
  },
);

// Discover same-origin + explicitly authorized cross-origin tools
const tools = await document.modelContext.getTools({
  fromOrigins: [window.location.origin],
});

// Execute a discovered tool with a per-call timeout signal
const rawJson = await document.modelContext.executeTool(
  tools[0]!,
  { includeTimeline: true },
  { signal: AbortSignal.timeout(3_000) },
);
const result = JSON.parse(rawJson);

// Unregister cleanly on component teardown
lifecycle.abort();
void bridge;
void result;
```

## Automatic Site Discovery (`/llms.txt` & `model-context.json`)

### Vite SPA & Build Plugin

Use `svadminAgentDiscoveryVitePlugin` from `@svadmin/sveltekit/server` to serve `/llms.txt` and `/.well-known/model-context.json` during `vite dev` and emit both static files during `vite build`:

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svadminAgentDiscoveryVitePlugin } from '@svadmin/sveltekit/server';
import { resources } from './src/resources';

export default defineConfig({
  plugins: [
    svelte(),
    svadminAgentDiscoveryVitePlugin({
      name: 'Operations Console',
      openapiPath: '/api/openapi.json',
      resources,
    }),
  ],
});
```

### Per-Request Permission Pruning in SvelteKit

For multi-role applications where unauthorized routes and resources must be omitted per actor, mount `createLlmsTxtHandler` and `createModelContextManifestHandler` in [SvelteKit](/providers/sveltekit/) server routes:

```ts
// src/routes/llms.txt/+server.ts
import { createLlmsTxtHandler } from '@svadmin/sveltekit/server';
import { resources } from '$lib/resources';

export const GET = createLlmsTxtHandler(({ locals }) => ({
  name: 'Operations Console',
  resources,
  allowedResources: locals.actor?.allowedResources ?? [],
  canAccessPermission: (perm) => Boolean(locals.actor?.permissions.includes(perm)),
}));
```

## Zero-Config `AutoTable` & `AutoForm` WebMCP Tools

Every mounted `AutoTable` and `AutoForm` in `@svadmin/ui` automatically registers live tools into `document.modelContext` and `window.__SVADMIN_AGENT__` while mounted, and aborts them via `AbortController` on unmount:

- **`AutoTable` tools**:
  - `svadmin_table_<resource>_inspect` (`readOnlyHint: true`): Returns sanitized visible rows, total count, active filters, pagination, and selected IDs.
  - `svadmin_table_<resource>_filter` (`readOnlyHint: true`): Applies keyword search (`q`), exact/enum field filters, and page jumps directly to reactive table state.
  - `svadmin_table_<resource>_select` (`requiresConfirmation: false`): Updates explicit row selection for batch workflows without triggering destructive mutations.
- **`AutoForm` tools**:
  - `svadmin_form_<resource>_inspect` (`readOnlyHint: true`): Returns form mode, editable field descriptors, sanitized draft values, and validation errors.
  - `svadmin_form_<resource>_fill` (`requiresConfirmation: false`): Prefills editable draft fields without submitting to the backend so the user can visually review values.
  - `svadmin_form_<resource>_reset` (`requiresConfirmation: false`): Restores the form back to its clean baseline.
  - `svadmin_form_<resource>_submit` (`requiresConfirmation: true`, `consequentialHint: true`): Commits the mutation. Blocked by the runtime gate unless `{ userConfirmed: true }` is explicitly supplied.

## Custom Workbenches (`useAgentTool`)

For custom Level 3/4 workbenches outside standard CRUD views, register scoped page tools with `useAgentTool` from `@svadmin/core/agent-tool` (accepting either raw `WebMcpToolDefinition` descriptors or TypeBox-validated `defineAdminTool` contracts):

```svelte
<script lang="ts">
  import { Type } from 'typebox';
  import { defineAdminTool } from '@svadmin/core/admin-tool';
  import { useAgentTool } from '@svadmin/core/agent-tool';

  let activeStage = $state<'intake' | 'review'>('intake');

  const switchStageTool = defineAdminTool({
    name: 'workbench_switch_stage',
    description: 'Switch the active review workbench stage',
    parameters: Type.Object({
      stage: Type.Union([Type.Literal('intake'), Type.Literal('review')]),
    }),
    readOnly: true,
    execute: async ({ stage }) => {
      activeStage = stage;
      return { success: true, data: { activeStage } };
    },
  });

  useAgentTool(switchStageTool, { resource: 'reviews', component: 'ReviewWorkbench' });
</script>
```

## Cross-Iframe Read-Only `postMessage` WebMCP Bridge

Enterprise workbenches frequently embed cross-origin collaboration drawers or companion micro-frontends inside an `<iframe>`. Because native browser cross-frame WebMCP (`allow="tools"`) is still behind Origin Trials in several browsers, combine `exposedTo` / `fromOrigins` with a strictly read-only `postMessage` proxy bridge:

1. **Exact Origin & Window Verification**: Never pass `'*'` to `postMessage`. Validate `isPotentiallyTrustworthyOrigin(event.origin)` against an explicit origin allowlist and verify `event.source === iframeEl.contentWindow` on the host.
2. **Dual-Ended Read-Only Enforcement**: Permit only tools satisfying `readOnlyHint === true && !consequentialHint && !destructiveHint && !requiresConfirmation` on **both** the guest responder and the host proxy registrar. Mutating tools (such as sending chat messages or deleting records) must never cross the frame boundary.
3. **Active-Record Isolation & Token Redaction**: Scope guest reads strictly to the host's active record ID (returning empty lists when viewing unrelated rooms or private DMs), mark user-generated text tools with `untrustedContentHint: true`, redact bearer/session tokens, and revoke all proxied tools immediately via `AbortController.abort()` on logout, auth prompts, or drawer teardown.

### Guest `<iframe>` Read-Only Responder

```ts
import {
  getSvadminAgentBridge,
  isPotentiallyTrustworthyOrigin,
  type WebMcpToolDescriptor,
} from '@svadmin/core/webmcp';

const TOKEN_PATTERN = /(?:eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}|Bearer\s+[A-Za-z0-9._~+/-]{12,})/g;

function sanitizeUntrustedText(text: string, maxChars = 320): string {
  const clean = text.replace(TOKEN_PATTERN, '[REDACTED_TOKEN]').trim();
  return clean.length > maxChars ? `${clean.slice(0, maxChars)}…` : clean;
}

function isStrictReadOnly(tool: WebMcpToolDescriptor): boolean {
  const a = tool.annotations;
  return a.readOnlyHint === true && !a.consequentialHint && !a.destructiveHint && !a.requiresConfirmation;
}

export function mountGuestReadOnlyBridge(config: {
  allowedHostOrigins: readonly string[];
  getActiveRecordId: () => string | null;
  getRoomRecordId: () => string | null;
  getMessages: () => ReadonlyArray<{ id: string; sender: string; body: string; ts: number }>;
}) {
  const bridge = getSvadminAgentBridge();
  const controller = new AbortController();
  const trustedHosts = config.allowedHostOrigins.filter(isPotentiallyTrustworthyOrigin);

  bridge.registerTool(
    {
      name: 'collab_recent_messages_read',
      description: 'Read recent sanitized messages scoped to the active host record.',
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'number', description: 'Maximum messages to return (1 to 30)', minimum: 1, maximum: 30 },
        },
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
        consequentialHint: false,
        untrustedContentHint: true,
        destructiveHint: false,
        idempotentHint: true,
        requiresConfirmation: false,
      },
      execute: (input) => {
        const activeId = config.getActiveRecordId();
        if (!activeId || config.getRoomRecordId() !== activeId) {
          return { recordId: activeId, ready: false, messages: [] };
        }
        const limit = Math.min(30, Math.max(1, Number(input.limit ?? 15)));
        return {
          recordId: activeId,
          ready: true,
          untrustedContent: true,
          messages: config.getMessages().slice(-limit).map((m) => ({
            id: m.id,
            sender: sanitizeUntrustedText(m.sender, 80),
            body: sanitizeUntrustedText(m.body, 320),
            ts: m.ts,
          })),
        };
      },
    },
    { signal: controller.signal, exposedTo: trustedHosts },
  );

  const onMessage = async (event: MessageEvent) => {
    if (!trustedHosts.includes(event.origin) || typeof event.data !== 'object' || !event.data) return;
    const msg = event.data as Record<string, unknown>;

    if (msg.type === 'svadmin:webmcp-discover') {
      const tools = bridge.listTools().filter(isStrictReadOnly);
      window.parent.postMessage(
        { type: 'svadmin:webmcp-tools', requestId: msg.requestId ?? null, tools },
        event.origin,
      );
      return;
    }

    if (msg.type === 'svadmin:webmcp-call' && typeof msg.requestId === 'string' && typeof msg.tool === 'string') {
      const descriptor = bridge.getTool(msg.tool);
      if (!descriptor || !isStrictReadOnly(descriptor)) {
        window.parent.postMessage(
          {
            type: 'svadmin:webmcp-result',
            requestId: msg.requestId,
            tool: msg.tool,
            ok: false,
            error: 'Cross-frame bridge permits strictly read-only tools.',
          },
          event.origin,
        );
        return;
      }
      const res = await bridge.callTool(msg.tool, (msg.args as Record<string, unknown>) ?? {});
      window.parent.postMessage(
        {
          type: 'svadmin:webmcp-result',
          requestId: msg.requestId,
          tool: msg.tool,
          ok: res.ok,
          data: res.data,
          error: res.error,
        },
        event.origin,
      );
    }
  };

  window.addEventListener('message', onMessage);
  return () => {
    controller.abort();
    window.removeEventListener('message', onMessage);
  };
}
```

### Host Workbench Read-Only Proxy Controller

```ts
import {
  getSvadminAgentBridge,
  isPotentiallyTrustworthyOrigin,
  type WebMcpToolDescriptor,
} from '@svadmin/core/webmcp';

export function mountHostIframeWebMcpProxy(options: {
  getIframeWindow: () => Window | null;
  expectedGuestOrigin: string;
  timeoutMs?: number;
}) {
  if (!isPotentiallyTrustworthyOrigin(options.expectedGuestOrigin)) {
    throw new Error('Expected guest origin must be a canonical HTTPS or localhost origin.');
  }
  const bridge = getSvadminAgentBridge();
  const timeoutMs = options.timeoutMs ?? 3_500;
  let proxyController: AbortController | null = null;
  let seq = 0;
  const pending = new Map<string, { tool: string; resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  const revokeAll = (reason = 'Embedded drawer closed') => {
    proxyController?.abort();
    proxyController = null;
    for (const [id, entry] of pending.entries()) {
      pending.delete(id);
      entry.reject(new Error(reason));
    }
  };

  const onMessage = (event: MessageEvent) => {
    const frameWin = options.getIframeWindow();
    if (!frameWin || event.origin !== options.expectedGuestOrigin || event.source !== frameWin) return;
    if (!event.data || typeof event.data !== 'object') return;
    const msg = event.data as Record<string, unknown>;

    if (msg.type === 'svadmin:webmcp-tools' && Array.isArray(msg.tools)) {
      proxyController?.abort();
      proxyController = new AbortController();

      for (const raw of msg.tools as WebMcpToolDescriptor[]) {
        const a = raw?.annotations;
        // Defense-in-depth host gate: never register mutating or confirmation-gated guest tools
        if (!a || a.readOnlyHint !== true || a.consequentialHint || a.destructiveHint || a.requiresConfirmation) {
          continue;
        }
        bridge.registerTool(
          {
            name: `collab_${raw.name}`,
            origin: options.expectedGuestOrigin,
            description: `[Embedded Read-Only] ${raw.description}`,
            inputSchema: raw.inputSchema,
            annotations: {
              readOnlyHint: true,
              consequentialHint: false,
              untrustedContentHint: Boolean(a.untrustedContentHint),
              destructiveHint: false,
              idempotentHint: true,
              requiresConfirmation: false,
            },
            execute: (args, { signal }) =>
              new Promise((resolve, reject) => {
                const target = options.getIframeWindow();
                if (!target) {
                  reject(new Error('Embedded frame is unavailable.'));
                  return;
                }
                const requestId = `rpc-${Date.now()}-${++seq}`;
                const timer = setTimeout(() => {
                  pending.delete(requestId);
                  reject(new Error(`Cross-frame tool '${raw.name}' timed out after ${timeoutMs}ms.`));
                }, timeoutMs);
                signal.addEventListener(
                  'abort',
                  () => {
                    clearTimeout(timer);
                    pending.delete(requestId);
                    reject(new Error(`Cross-frame tool '${raw.name}' aborted.`));
                  },
                  { once: true },
                );
                pending.set(requestId, {
                  tool: raw.name,
                  resolve: (val) => {
                    clearTimeout(timer);
                    resolve(val);
                  },
                  reject: (err) => {
                    clearTimeout(timer);
                    reject(err);
                  },
                });
                target.postMessage(
                  { type: 'svadmin:webmcp-call', requestId, tool: raw.name, args },
                  options.expectedGuestOrigin,
                );
              }),
          },
          { signal: proxyController.signal },
        );
      }
      return;
    }

    if (msg.type === 'svadmin:webmcp-result' && typeof msg.requestId === 'string') {
      const hit = pending.get(msg.requestId);
      if (!hit || hit.tool !== msg.tool) return;
      pending.delete(msg.requestId);
      if (msg.ok === true) hit.resolve(msg.data);
      else hit.reject(new Error(typeof msg.error === 'string' ? msg.error : 'Guest tool execution failed.'));
    }
  };

  window.addEventListener('message', onMessage);
  return {
    requestDiscovery() {
      options.getIframeWindow()?.postMessage(
        { type: 'svadmin:webmcp-discover', requestId: `disc-${++seq}` },
        options.expectedGuestOrigin,
      );
    },
    revokeAll,
    destroy() {
      revokeAll('Host proxy destroyed');
      window.removeEventListener('message', onMessage);
    },
  };
}
```

Once proxied with `origin: expectedGuestOrigin`, host-side agents discover embedded tools via the standard W3C two-way opt-in call `await document.modelContext.getTools({ fromOrigins: [expectedGuestOrigin] })` and invoke them with `await document.modelContext.executeTool(...)`.

## Prompt-Injection & Confirmation Guardrails

1. **Field-Whitelist Record Projection (`projectSafeAgentRecord`)**: Raw database payloads returned by `inspect` tools pass through `projectSafeAgentRecord` (`@svadmin/core/webmcp`), stripping undeclared properties, prototype keys, `password` fields, and keys matching credential patterns (`token`, `secret`, `password`, `apiKey`), while bounding long free-text strings.
2. **Protocol-Level Confirmation Gate**: Any tool annotated with `requiresConfirmation: true`, `consequentialHint: true`, or `destructiveHint: true` returns `{ ok: false, status: 'confirmation_required' }` when called without `context.userConfirmed === true`, enforcing human-in-the-loop approval before state commits.
3. **Semantic Control Governance (`scanAgentReadiness`)**: Enable `checkAgentSemantics: true` in `@svadmin/mcp`'s `scanVibeGovernance` (or call `scanAgentReadiness`) in CI to catch non-semantic clickable `<div>` / `<span>` elements that hide actions from browser accessibility trees.
