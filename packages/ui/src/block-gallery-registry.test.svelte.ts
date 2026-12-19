import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { renderWithI18n as render } from '../test/fixtures/render-with-i18n';
import BlockGalleryShowcase from './components/BlockGalleryShowcase.svelte';
import {
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  exportBlockRegistryJsonSchema,
  sha256Hex,
  type BlockRegistryManifest,
  type MaterialStateSnapshot,
} from './block-gallery-registry.js';

describe('BlockGalleryShowcase <-> @svadmin/create svadmin-block-registry/v1 JSON Schema & --diff integration', () => {
  afterEach(() => {
    cleanup();
  });

  const baseKpiCode = `<script lang="ts">
  export let label = 'GMV';
</script>
<div class="kpi-tile">{label}</div>
`;
  const orderWorkbenchV1 = `<script lang="ts">
  import BaseKpi from '../base-kpi/BaseKpi.svelte';
  const title = 'Order Workbench V1';
</script>
<section>{title}</section>
`;
  const orderWorkbenchV2 = `<script lang="ts">
  import BaseKpi from '../base-kpi/BaseKpi.svelte';
  const title = 'Order Workbench V2 (Streaming Audit)';
</script>
<section data-v="2">{title}</section>
`;

  const sampleManifest: BlockRegistryManifest = {
    $schema: BLOCK_REGISTRY_SCHEMA_ID,
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name: 'enterprise-static-registry',
    generatedAt: '2026-12-19T08:00:00.000Z',
    blocks: [
      {
        name: 'order-workbench',
        version: '2.0.0',
        peerRange: '^0.149.0',
        requires: ['block:base-kpi', '@svadmin/ui', '@svadmin/charts'],
        title: 'Order Audit Workbench',
        titleZh: '订单审计工作台',
        description: 'Live order reconciliation table with KPI header.',
        descriptionZh: '联动顶部核心指标卡的实时订单对账表格。',
        category: 'list',
        registrationHint: 'Mount OrderWorkbench in src/features/orders/index.ts',
        files: [
          {
            path: 'src/features/orders/OrderWorkbench.svelte',
            content: orderWorkbenchV2,
            sha256: sha256Hex(orderWorkbenchV2),
          },
        ],
      },
      {
        name: 'base-kpi',
        version: '1.2.0',
        peerRange: '^0.149.0',
        requires: ['@svadmin/ui'],
        title: 'Shared KPI Tile',
        titleZh: '通用指标磁贴',
        description: 'Reusable KPI tile primitive.',
        descriptionZh: '可复用的核心业务指标磁贴。',
        category: 'dashboard',
        registrationHint: 'Import BaseKpi inside dashboard headers.',
        files: [
          {
            path: 'src/features/base-kpi/BaseKpi.svelte',
            content: baseKpiCode,
            sha256: sha256Hex(baseKpiCode),
          },
        ],
      },
      {
        name: 'approval-flow',
        version: '1.0.0',
        peerRange: '^0.149.0',
        requires: ['@svadmin/ui', '@svadmin/flow'],
        title: 'Approval Workflow Studio',
        titleZh: '审批流编排工作台',
        description: 'Visual approval DAG editor.',
        descriptionZh: '可视化审批节点编排画布。',
        category: 'workflow',
        registrationHint: 'Mount ApprovalFlow in workflow routes.',
        files: [
          {
            path: 'src/features/workflow/ApprovalFlow.svelte',
            content: '<section>Workflow Canvas</section>\n',
            sha256: sha256Hex('<section>Workflow Canvas</section>\n'),
          },
        ],
      },
    ],
  };

  it('renders live materials directly from a static svadmin-block-registry/v1 JSON string, resolves DAG order, and inspects verified source files', async () => {
    const schema = exportBlockRegistryJsonSchema();
    expect(schema['$id']).toBe(BLOCK_REGISTRY_SCHEMA_ID);

    const view = render(BlockGalleryShowcase, {
      manifest: JSON.stringify(sampleManifest),
      locale: 'zh',
    });

    expect(view.getByTestId('block-gallery-schema-badge').textContent).toContain(
      'svadmin-block-registry/v1 · enterprise-static-registry (3)',
    );
    expect(view.container.textContent).toContain('订单审计工作台');
    expect(view.getByTestId('block-gallery-dag-order').textContent).toContain(
      'base-kpi@1.2.0 -> order-workbench@2.0.0',
    );

    // Dynamic workflow category tab appears automatically from manifest
    const workflowTab = view.container.querySelector<HTMLButtonElement>('button[data-block-cat="workflow"]');
    expect(workflowTab).not.toBeNull();
    if (workflowTab) {
      await fireEvent.click(workflowTab);
      expect(view.container.textContent).toContain('审批流编排工作台');
    }

    // Switch back to all and inspect verified source files tab
    const allTab = view.container.querySelector<HTMLButtonElement>('button[data-block-cat="all"]');
    if (allTab) await fireEvent.click(allTab);
    const orderCardBtn = view.container.querySelector<HTMLButtonElement>(
      '[data-block-card="order-workbench"] .svadmin-block-gallery__pick',
    );
    if (orderCardBtn) await fireEvent.click(orderCardBtn);

    const filesTab = view.container.querySelector<HTMLButtonElement>('button[data-stage-tab="files"]');
    expect(filesTab).not.toBeNull();
    if (filesTab) {
      await fireEvent.click(filesTab);
      await tick();
      expect(view.getByTestId('block-gallery-file-sha').textContent).toBe(sha256Hex(orderWorkbenchV2));
      expect(view.getByTestId('block-gallery-file-source').textContent).toContain(
        'Order Workbench V2 (Streaming Audit)',
      );
    }
  });

  it('fetches a remote/static registryUrl with SHA-256 integrity verification and drives interactive 5-state --diff preview', async () => {
    const rawJson = JSON.stringify(sampleManifest);
    const manifestSha = sha256Hex(rawJson);
    const mockFetch: typeof fetch = (async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('/registry/blocks.v1.json');
      return new Response(rawJson, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch;

    const hostLocalFiles: Record<string, string> = {
      'src/features/orders/OrderWorkbench.svelte': orderWorkbenchV1,
    };
    const hostMaterialState: MaterialStateSnapshot = {
      version: 1,
      blocks: {
        'order-workbench': {
          version: '1.0.0',
          files: {
            'src/features/orders/OrderWorkbench.svelte': sha256Hex(orderWorkbenchV1),
          },
        },
      },
    };

    const view = render(BlockGalleryShowcase, {
      registryUrl: '/registry/blocks.v1.json',
      registrySha256: manifestSha,
      fetchImpl: mockFetch,
      localFiles: hostLocalFiles,
      materialState: hostMaterialState,
      defaultStageTab: 'diff',
      locale: 'en',
    });

    await waitFor(() => {
      expect(view.getByTestId('block-gallery-schema-badge').textContent).toContain(
        'enterprise-static-registry (3)',
      );
    });

    // CLI command reflects --block-registry /registry/blocks.v1.json
    expect(view.container.textContent).toContain(
      'bunx @svadmin/create add block order-workbench --block-registry /registry/blocks.v1.json --diff',
    );

    // Host snapshot has V1 unmodified locally while registry has V2 => status is registry-updated
    expect(view.getByTestId('block-diff-status').getAttribute('data-diff-status')).toBe('registry-updated');
    const unified = view.getByTestId('block-diff-unified').textContent ?? '';
    expect(unified).toContain("-  const title = 'Order Workbench V1';");
    expect(unified).toContain("+  const title = 'Order Workbench V2 (Streaming Audit)';");

    // Live edit the local workspace textarea -> diverges from both installed V1 and registry V2 => diverged!
    const editor = view.getByTestId('block-diff-local-editor') as HTMLTextAreaElement;
    await fireEvent.input(editor, {
      target: { value: `${orderWorkbenchV1}\n<!-- Custom local hotfix -->\n` },
    });
    await tick();
    expect(view.getByTestId('block-diff-status').getAttribute('data-diff-status')).toBe('diverged');
    expect(view.getByTestId('block-diff-unified').textContent).toContain('-<!-- Custom local hotfix -->');

    // Switch preset to clean-installed => unchanged with zero diff hunks
    const cleanBtn = view.container.querySelector<HTMLButtonElement>('button[data-diff-preset="clean-installed"]');
    expect(cleanBtn).not.toBeNull();
    if (cleanBtn) {
      await fireEvent.click(cleanBtn);
      await tick();
      expect(view.getByTestId('block-diff-status').getAttribute('data-diff-status')).toBe('unchanged');
      expect(view.getByTestId('block-diff-clean')).not.toBeNull();
    }

    // Switch preset to not-installed => added
    const notInstalledBtn = view.container.querySelector<HTMLButtonElement>(
      'button[data-diff-preset="not-installed"]',
    );
    if (notInstalledBtn) {
      await fireEvent.click(notInstalledBtn);
      await tick();
      expect(view.getByTestId('block-diff-status').getAttribute('data-diff-status')).toBe('added');
    }
  });

  it('validates live pasted JSON manifests via the inline JSON drawer and surfaces schema errors cleanly', async () => {
    const view = render(BlockGalleryShowcase, { locale: 'en' });
    await fireEvent.click(view.getByTestId('block-gallery-json-toggle'));

    const jsonInput = view.getByTestId('block-gallery-json-input') as HTMLTextAreaElement;
    await fireEvent.input(jsonInput, {
      target: { value: JSON.stringify({ $schemaVersion: 'wrong-version', name: 'bad', blocks: [] }) },
    });
    await fireEvent.click(view.getByTestId('block-gallery-json-apply'));
    expect(view.getByTestId('block-gallery-json-error').textContent).toContain(
      'Unsupported block registry schema',
    );

    await fireEvent.input(jsonInput, {
      target: { value: JSON.stringify(sampleManifest, null, 2) },
    });
    await fireEvent.click(view.getByTestId('block-gallery-json-apply'));
    await tick();
    expect(view.getByTestId('block-gallery-schema-badge').textContent).toContain(
      'enterprise-static-registry (3)',
    );
  });
});
