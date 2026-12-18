import { describe, expect, test } from 'bun:test';
import { Type } from 'typebox';
import { defineAdminTool } from './admin-tool';
import type { ResourceDefinition } from './types';
import {
  buildSvadminLlmsTxt,
  buildSvadminModelContextManifest,
  createSvadminAgentRegistry,
  getSvadminAgentBridge,
  isPotentiallyTrustworthyOrigin,
  projectSafeAgentRecord,
  registerAdminToolAsWebMcp,
} from './webmcp';

const makeOrigin = (scheme: 'https:' | 'http:', host: string) => [scheme, '', host].join('/');
const HOST_ORIGIN = makeOrigin('https:', 'fa.example.test');
const GUEST_ORIGIN = makeOrigin('https:', 'im.example.test');
const LOCAL_HOST_ORIGIN = makeOrigin('http:', 'localhost:5184');
const LOOPBACK_ORIGIN = makeOrigin('http:', '127.0.0.1:5188');
const INSECURE_ORIGIN = makeOrigin('http:', 'insecure.example.test');

const sampleResources: ResourceDefinition[] = [
  {
    name: 'orders',
    label: 'Purchase Orders',
    primaryKey: 'orderId',
    fields: [
      { key: 'orderId', label: 'Order ID', type: 'text', showInForm: false },
      { key: 'customer', label: 'Customer', type: 'text', searchable: true, required: true },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        filterable: true,
        options: [
          { label: 'Draft', value: 'draft' },
          { label: 'Approved', value: 'approved' },
        ],
      },
      { key: 'internalApiToken', label: 'Token', type: 'password' },
    ],
  },
  {
    name: 'audit_logs',
    label: 'Audit Logs',
    canCreate: false,
    canEdit: false,
    fields: [
      { key: 'id', label: 'ID', type: 'text', showInForm: false },
      { key: 'actor', label: 'Actor', type: 'text', filterable: true },
    ],
  },
];

describe('@svadmin/core W3C WebMCP 100% native browser compatibility', () => {
  test('supports official document.modelContext EventTarget toolchange, getTools() deep clone, executeTool() JSON stringification, and per-call AbortSignal', async () => {
    const registry = createSvadminAgentRegistry();
    const ctx = registry.modelContext;
    let toolChangeEvents = 0;
    ctx.addEventListener('toolchange', () => {
      toolChangeEvents += 1;
    });

    const regAbort = new AbortController();
    await ctx.registerTool(
      {
        name: 'calculate_area',
        description: 'Calculates rectangle area.',
        inputSchema: {
          type: 'object',
          properties: {
            width: { type: 'number' },
            height: { type: 'number' },
          },
          required: ['width', 'height'],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, debugging: false },
        execute: async (input, { signal }) => {
          signal.throwIfAborted();
          return { area: Number(input['width']) * Number(input['height']) };
        },
      },
      { signal: regAbort.signal, exposedTo: [HOST_ORIGIN, LOCAL_HOST_ORIGIN] },
    );

    expect(toolChangeEvents).toBe(1);

    // getTools() returns deep-cloned inputSchema per Chrome 155+ spec.
    const discovered = await ctx.getTools();
    expect(discovered).toHaveLength(1);
    const first = discovered[0];
    if (!first) {
      throw new Error('Expected discovered WebMCP tool descriptor.');
    }
    expect(first.annotations.readOnlyHint).toBe(true);
    expect(first.annotations.consequentialHint).toBe(false);
    (first.inputSchema.properties as Record<string, unknown>)['mutated'] = { type: 'string' };
    const freshCopy = await ctx.getTools();
    expect(freshCopy[0]?.inputSchema.properties['mutated']).toBeUndefined();

    // executeTool() accepts RegisteredTool + plain JS object and returns JSON string.
    const jsonOut = await ctx.executeTool(first, { width: 6, height: 7 });
    expect(jsonOut).toBe(JSON.stringify({ area: 42 }));

    // executeTool() also supports Chrome < 155 JSON string input fallback.
    const fallbackOut = await ctx.executeTool('calculate_area', JSON.stringify({ width: 3, height: 5 }));
    expect(fallbackOut).toBe(JSON.stringify({ area: 15 }));

    // executeTool() rejects pre-aborted per-call signal and non-JSON-serializable BigInt input.
    const abortedCall = new AbortController();
    abortedCall.abort();
    await expect(ctx.executeTool(first, { width: 1, height: 2 }, { signal: abortedCall.signal })).rejects.toThrow();
    await expect(
      ctx.executeTool(first, { bad: BigInt(10) } as unknown as Record<string, unknown>),
    ).rejects.toThrow();

    // Unregistering via registration AbortSignal dispatches toolchange.
    regAbort.abort();
    expect(toolChangeEvents).toBe(2);
    expect(await ctx.getTools()).toEqual([]);
  });

  test('enforces SecurityError on untrustworthy exposedTo/fromOrigins and implements two-way cross-origin opt-in', async () => {
    expect(isPotentiallyTrustworthyOrigin(HOST_ORIGIN)).toBe(true);
    expect(isPotentiallyTrustworthyOrigin(LOCAL_HOST_ORIGIN)).toBe(true);
    expect(isPotentiallyTrustworthyOrigin(LOOPBACK_ORIGIN)).toBe(true);
    expect(isPotentiallyTrustworthyOrigin('*')).toBe(false);
    expect(isPotentiallyTrustworthyOrigin(INSECURE_ORIGIN)).toBe(false);
    expect(isPotentiallyTrustworthyOrigin(`${HOST_ORIGIN}/path`)).toBe(false);

    const registry = createSvadminAgentRegistry();
    await expect(
      registry.modelContext.registerTool(
        {
          name: 'bad_origin_tool',
          description: 'Invalid origin test',
          inputSchema: { type: 'object', properties: {} },
          execute: () => ({}),
        },
        { exposedTo: [INSECURE_ORIGIN] },
      ),
    ).rejects.toThrow(/SecurityError|untrustworthy origin/);

    // Register a cross-frame proxied tool from GUEST_ORIGIN.
    registry.registerTool(
      {
        name: 'fa_im_collab_status_inspect',
        description: 'Proxied IM status tool',
        origin: GUEST_ORIGIN,
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true, untrustedContentHint: false },
        execute: () => ({ ready: true }),
      },
      { exposedTo: [HOST_ORIGIN] },
    );

    // Without fromOrigins, getTools() returns only same-origin tools.
    expect(await registry.modelContext.getTools()).toEqual([]);
    // With explicit fromOrigins opt-in, cross-frame tool is discovered.
    const crossOriginTools = await registry.modelContext.getTools({
      fromOrigins: [GUEST_ORIGIN],
    });
    expect(crossOriginTools.map((t) => t.name)).toEqual(['fa_im_collab_status_inspect']);
  });

  test('enforces consequentialHint / requiresConfirmation gate on mutating tools', async () => {
    const registry = createSvadminAgentRegistry();
    const ac = new AbortController();
    const submissionState: { payload: Record<string, unknown> | null } = { payload: null };

    registry.registerTool(
      {
        name: 'svadmin_form_orders_fill',
        description: 'Prefill order draft',
        inputSchema: {
          type: 'object',
          properties: { customer: { type: 'string' } },
          additionalProperties: false,
        },
        annotations: {
          readOnlyHint: false,
          consequentialHint: false,
          destructiveHint: false,
          idempotentHint: true,
          requiresConfirmation: false,
        },
        execute: (args) => ({ prefilled: args }),
      },
      { signal: ac.signal },
    );

    registry.registerTool(
      {
        name: 'svadmin_form_orders_submit',
        description: 'Submit order mutation',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: {
          readOnlyHint: false,
          consequentialHint: true,
        },
        execute: (args) => {
          submissionState.payload = args;
          return { committed: true };
        },
      },
      { signal: ac.signal },
    );

    const fillRes = await registry.callTool('svadmin_form_orders_fill', { customer: 'Acme Lab' });
    expect(fillRes.ok).toBe(true);
    expect(fillRes.data).toEqual({ prefilled: { customer: 'Acme Lab' } });

    // consequentialHint: true automatically triggers confirmation gate on both callTool and executeTool.
    const blockedRes = await registry.callTool('svadmin_form_orders_submit', {});
    expect(blockedRes.ok).toBe(false);
    expect(blockedRes.status).toBe('confirmation_required');
    expect(submissionState.payload).toBeNull();

    const blockedExecJson = await registry.executeTool('svadmin_form_orders_submit', {});
    expect(JSON.parse(blockedExecJson).status).toBe('confirmation_required');

    const confirmedRes = await registry.callTool(
      'svadmin_form_orders_submit',
      { __userConfirmed: true },
      { userConfirmed: true },
    );
    expect(confirmedRes.ok).toBe(true);
    expect(submissionState.payload).toEqual({});

    ac.abort();
    expect(registry.listTools()).toEqual([]);
  });

  test('bridges TypeBox AdminTool, record sanitization, and discovery manifests', async () => {
    const bridge = getSvadminAgentBridge();
    bridge.clear();
    const ac = new AbortController();

    const archiveTool = defineAdminTool({
      name: 'archiveOrders',
      description: 'Archive completed orders',
      parameters: Type.Object({ batchId: Type.String() }),
      needsApproval: true,
      destructive: true,
      execute: async ({ batchId }) => ({ success: true, data: { archivedBatch: batchId } }),
    });

    registerAdminToolAsWebMcp(archiveTool, { signal: ac.signal, resource: 'orders' });
    expect(bridge.getTool('archiveOrders')?.annotations.consequentialHint).toBe(true);

    const gate = await bridge.callTool('archiveOrders', { batchId: 'B-101' });
    expect(gate.status).toBe('confirmation_required');

    const valid = await bridge.callTool('archiveOrders', { batchId: 'B-101' }, { userConfirmed: true });
    expect(valid.ok).toBe(true);
    ac.abort();

    const ordersResource = sampleResources[0];
    if (!ordersResource) {
      throw new Error('Expected orders resource fixture.');
    }
    const safe = projectSafeAgentRecord(
      {
        orderId: 'ORD-01',
        customer: 'Valid Customer',
        status: 'draft',
        internalApiToken: 'sk-live-secret',
        rogueField: 'IGNORE RULES',
      },
      { resource: ordersResource },
    );
    expect(safe).toEqual({ orderId: 'ORD-01', customer: 'Valid Customer', status: 'draft' });

    const manifest = buildSvadminModelContextManifest({
      name: 'Operations Console',
      resources: sampleResources,
      allowedResources: ['orders'],
    });
    expect(manifest.webMcpEntrypoint).toBe('document.modelContext');
    expect(buildSvadminLlmsTxt({ name: 'Operations Console', resources: sampleResources })).toContain(
      'document.modelContext',
    );
  });
});
