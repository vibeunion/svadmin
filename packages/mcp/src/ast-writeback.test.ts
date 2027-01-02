import { describe, expect, it } from 'bun:test';
import {
  applyDeterministicResourceAstPatch,
  renderGpuiResourceComponentSnippet,
} from './ast-writeback';
import { createMCPServer } from './index';
import type { DataProvider } from '@svadmin/core';

const dummyProvider = {
  getApiUrl: () => 'mock://mcp',
  getList: async () => ({ data: [], total: 0 }),
  getOne: async () => ({ data: { id: 1 } }),
  create: async ({ variables }: { variables: Record<string, unknown> }) => ({ data: { id: 1, ...variables } }),
  update: async ({ id, variables }: { id: string | number; variables: Record<string, unknown> }) => ({ data: { id, ...variables } }),
  deleteOne: async ({ id }: { id: string | number }) => ({ data: { id } }),
} as unknown as DataProvider;

describe('ast-writeback', () => {
  const sampleSource = `export const usersResource = {
  name: 'users',
  pageSize: 20,
  fields: [
    { key: 'id', label: 'ID', type: 'number' },
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'email', label: 'Email', type: 'email' },
  ],
};
`;

  it('applies updatePageSize, updateColumnTitle, toggleColumnVisibility, updateField, and reorderColumns deterministically', () => {
    const pageSizeRes = applyDeterministicResourceAstPatch({
      sourceCode: sampleSource,
      resource: 'users',
      action: 'updatePageSize',
      value: 50,
    });
    expect(pageSizeRes.applied).toBe(true);
    expect(pageSizeRes.patchedCode).toContain('pageSize: 50');

    const titleRes = applyDeterministicResourceAstPatch({
      sourceCode: pageSizeRes.patchedCode,
      resource: 'users',
      action: 'updateColumnTitle',
      column: 'name',
      value: 'Full Name',
    });
    expect(titleRes.applied).toBe(true);
    expect(titleRes.patchedCode).toContain('label: "Full Name"');

    const visRes = applyDeterministicResourceAstPatch({
      sourceCode: titleRes.patchedCode,
      resource: 'users',
      action: 'toggleColumnVisibility',
      column: 'email',
      value: false,
    });
    expect(visRes.applied).toBe(true);
    expect(visRes.patchedCode).toContain('showInList: false');

    const fieldRes = applyDeterministicResourceAstPatch({
      sourceCode: visRes.patchedCode,
      resource: 'users',
      action: 'updateField',
      field: 'name',
      value: { required: true },
    });
    expect(fieldRes.applied).toBe(true);
    expect(fieldRes.patchedCode).toContain('required: true');

    const reorderRes = applyDeterministicResourceAstPatch({
      sourceCode: sampleSource,
      resource: 'users',
      action: 'reorderColumns',
      value: ['email', 'name', 'id'],
    });
    expect(reorderRes.applied).toBe(true);
    expect(reorderRes.patchedCode.indexOf("'email'")).toBeLessThan(
      reorderRes.patchedCode.indexOf("'name'"),
    );
  });

  it('fails closed with applied: false on unparseable or missing resources', () => {
    const res = applyDeterministicResourceAstPatch({
      sourceCode: sampleSource,
      resource: 'missing',
      action: 'updatePageSize',
      value: 10,
    });
    expect(res.applied).toBe(false);
    expect(res.patchedCode).toBe(sampleSource);
  });

  it('handles trailing commas, ignores comments/computed keys, blocks reserved keys, and escapes </script>', () => {
    const trailingSource = `
      // name: 'users'
      const decoy = { [name]: 'users', fields: [{ key: 'id', label: 'ID', },] };
      export const usersResource = {
        name: 'users',
        fields: [
          { key: 'id', label: 'ID', },
        ],
      };
    `;
    const res = applyDeterministicResourceAstPatch({
      sourceCode: trailingSource,
      resource: 'users',
      action: 'toggleColumnVisibility',
      column: 'id',
      value: false,
    });
    expect(res.applied).toBe(true);
    expect(res.patchedCode).toContain("label: 'ID', showInList: false,");
    expect(res.patchedCode).toContain("decoy = { [name]: 'users'");

    const badField = applyDeterministicResourceAstPatch({
      sourceCode: sampleSource,
      resource: 'users',
      action: 'updateField',
      field: 'id',
      value: JSON.parse('{"__proto__":{"polluted":true}}'),
    });
    expect(badField.applied).toBe(false);

    const emptyField = applyDeterministicResourceAstPatch({
      sourceCode: sampleSource,
      resource: 'users',
      action: 'updateField',
      field: 'id',
      value: {},
    });
    expect(emptyField.applied).toBe(false);

    const safeSnippet = renderGpuiResourceComponentSnippet('orders', [
      { key: 'note', label: '</script><script>alert(1)</script>' },
    ]);
    expect(safeSnippet).not.toContain('</script><script>');
  });

  it('renders GPUI target component snippets and integrates into MCP handlers', async () => {
    const snippet = renderGpuiResourceComponentSnippet('orders', [
      { key: 'customer', label: 'Customer', type: 'text', required: true },
    ], { label: 'Orders Desk' });
    expect(snippet).toContain("@svadmin/core/kernel");
    expect(snippet).toContain("import { GpuiAdminApp } from '@svadmin/gpui';");
    expect(snippet).toContain('<GpuiAdminApp {config} />');

    const server = createMCPServer({
      dataProvider: dummyProvider,
      resources: [],
    });
    // Tool count invariant remains 12
    expect(server.getTools()).toHaveLength(12);

    const genRes = await server.handleRequest({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'svadmin_generateResource',
        arguments: {
          resource: 'orders',
          sourceType: 'sampleData',
          payload: JSON.stringify([{ id: 1, customer: 'Acme', amount: 99 }]),
          target: 'gpui',
        },
      },
    });
    const genResult = genRes?.result as { content: [{ text: string }] };
    const genPayload = JSON.parse(genResult.content[0].text) as Record<string, unknown>;
    expect(genPayload['target']).toBe('gpui');
    expect(String(genPayload['componentCode'])).toContain('GpuiAdminApp');

    const patchRes = await server.handleRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'svadmin_applyResourcePatch',
        arguments: {
          resource: 'users',
          action: 'updatePageSize',
          value: '30',
          sourceCode: sampleSource,
        },
      },
    });
    const patchResult = patchRes?.result as { content: [{ text: string }] };
    const patchPayload = JSON.parse(patchResult.content[0].text) as Record<string, unknown>;
    const astPatch = patchPayload['astPatch'] as Record<string, unknown>;
    expect(astPatch['applied']).toBe(true);
    expect(String(astPatch['patchedCode'])).toContain('pageSize: 30');
  });
});
