/**
 * 按子路径入口的 Tree-Shaking 产物体积与重依赖隔离预算门禁。
 *
 * 通过真实包导出子路径（`package.json` `exports` + `sideEffects`）模拟最小按需命名导入，
 * 执行浏览器端 ESM 压缩打包与 Gzip 测量，确保：
 * 1. 每个轻量入口的 Gzip 体积严格控制在独立预算上限内（Horizon-11 将 `@svadmin/surface` 与
 *    `@svadmin/ai-elements/contracts` 主预算收敛至原红线的 65% 以下，并新增子路径门禁）；
 * 2. 轻量无头与基础原语入口绝不意外拖入图表、富文本/代码编辑器或重型表格引擎。
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const repoRoot = path.resolve(import.meta.dir, '..');

interface EntrypointBudgetCase {
  readonly id: string;
  readonly source: string;
  readonly maxGzipBytes: number;
  readonly forbiddenSubstrings: readonly string[];
}

const ENTRYPOINT_CASES: readonly EntrypointBudgetCase[] = [
  {
    id: '@svadmin/core/kernel (Zero-DOM micro-kernel + domain-action + sync-stream)',
    source: `
      import {
        defineResource,
        inspectContractFields,
        defineDomainAction,
        executeDomainAction,
        streamList,
        createLocalFirstSyncEngine,
        defineAdminConfig,
      } from '@svadmin/core/kernel';
      export {
        defineResource,
        inspectContractFields,
        defineDomainAction,
        executeDomainAction,
        streamList,
        createLocalFirstSyncEngine,
        defineAdminConfig,
      };
    `,
    // 内核自身代码约 11.7 KB gzip，其余约 22 KB 为 TypeBox 契约校验运行时。
    maxGzipBytes: 38_000,
    forbiddenSubstrings: ['postcss', 'jspdf', 'papaparse', 'fflate', 'graphql', 'indexedDB', 'echarts', 'codemirror', 'mermaid'],
  },
  {
    id: '@svadmin/core/request + request-cache (createRequestClient + invalidateRequestCache)',
    source: `
      import { createRequestClient } from '@svadmin/core/request';
      import { invalidateRequestCache } from '@svadmin/core/request-cache';
      export { createRequestClient, invalidateRequestCache };
    `,
    maxGzipBytes: 12_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack', 'papaparse'],
  },
  {
    id: '@svadmin/surface (parseSurfaceDslResilient + reactive $params + catalog slicing)',
    source: `
      import {
        parseSurfaceDslResilient,
        createSurfaceParamController,
        sliceSurfaceContractForIntent,
      } from '@svadmin/surface';
      export { parseSurfaceDslResilient, createSurfaceParamController, sliceSurfaceContractForIntent };
    `,
    maxGzipBytes: 31_500,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack'],
  },
  {
    id: '@svadmin/surface/lang-core (O(delta) lexer + deduplicated prompt compiler + router)',
    source: `
      import {
        createIncrementalOpenUIDeltaLexer,
        compileDeduplicatedOpenUISystemPrompt,
        routeSurfaceCatalogByIntent,
      } from '@svadmin/surface/lang-core';
      export { createIncrementalOpenUIDeltaLexer, compileDeduplicatedOpenUISystemPrompt, routeSurfaceCatalogByIntent };
    `,
    maxGzipBytes: 18_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack'],
  },
  {
    id: '@svadmin/surface/query (reactive Query pushdown + analytics functions)',
    source: `
      import {
        createReactiveQueryPushdownManager,
        evaluateOpenUIGroupBy,
        evaluateOpenUIPivot,
      } from '@svadmin/surface/query';
      export { createReactiveQueryPushdownManager, evaluateOpenUIGroupBy, evaluateOpenUIPivot };
    `,
    maxGzipBytes: 8_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack'],
  },
  {
    id: '@svadmin/ai-elements/contracts (generativeAdminLoop + promptSlots + markdownStream)',
    source: `
      import {
        createGenerativeAdminLoop,
        deriveResourcePromptSlots,
        completeIncompleteStreamingMarkdown,
      } from '@svadmin/ai-elements/contracts';
      export { createGenerativeAdminLoop, deriveResourcePromptSlots, completeIncompleteStreamingMarkdown };
    `,
    maxGzipBytes: 12_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'katex'],
  },
  {
    id: '@svadmin/ai-elements/streaming-state (reduceStreamedSurfaceTurn + createStreamRequest)',
    source: `
      import {
        reduceStreamedSurfaceTurn,
        createStreamRequest,
      } from '@svadmin/ai-elements/streaming-state';
      export { reduceStreamedSurfaceTurn, createStreamRequest };
    `,
    maxGzipBytes: 6_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'katex', 'dompurify'],
  },
  {
    id: '@svadmin/ai-elements/markdown-engine (incremental heading cache + grapheme typewriter)',
    source: `
      import {
        createIncrementalHeadingMarkdownCache,
        createGraphemeTypewriterController,
      } from '@svadmin/ai-elements/markdown-engine';
      export { createIncrementalHeadingMarkdownCache, createGraphemeTypewriterController };
    `,
    maxGzipBytes: 8_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'katex'],
  },
  {
    id: '@svadmin/ai-elements/thought-chain (DAG groupThoughtChainTopology + createThoughtChain)',
    source: `
      import { createThoughtChain, groupThoughtChainTopology } from '@svadmin/ai-elements/thought-chain';
      export { createThoughtChain, groupThoughtChainTopology };
    `,
    maxGzipBytes: 6_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'katex', 'dompurify'],
  },
  {
    id: '@svadmin/ui headless subpaths (./semantic-anatomy + ./virtual-window)',
    source: `
      import { resolveSemanticAnatomy, mergeSemanticClassNamesConfig } from '@svadmin/ui/semantic-anatomy';
      import { computeVirtualRange, computeVirtualColumns, formatGridRangeAsTsv } from '@svadmin/ui/virtual-window';
      export { resolveSemanticAnatomy, mergeSemanticClassNamesConfig, computeVirtualRange, computeVirtualColumns, formatGridRangeAsTsv };
    `,
    maxGzipBytes: 14_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack', '@tanstack/table-core'],
  },
  {
    id: '@svadmin/ui single-module primitives (split-group-math + treeDataSimpleMode)',
    source: `
      import { normalizeSplitRatios, dragSplitSeparator } from '@svadmin/ui/components/split-group-math.js';
      import { buildTreeFromSimpleMode, collectMatchedTreeAncestorKeys } from '@svadmin/ui/components/tree-utils.js';
      export { normalizeSplitRatios, dragSplitSeparator, buildTreeFromSimpleMode, collectMatchedTreeAncestorKeys };
    `,
    maxGzipBytes: 8_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack', '@tanstack/table-core', 'prosemirror'],
  },
  {
    id: '@svadmin/charts/chart-sync (createChartSyncGroup + buildGappedLinePath)',
    source: `
      import { createChartSyncGroup, getOrCreateChartSyncGroup, buildGappedLinePath } from '@svadmin/charts/chart-sync';
      export { createChartSyncGroup, getOrCreateChartSyncGroup, buildGappedLinePath };
    `,
    maxGzipBytes: 6_000,
    forbiddenSubstrings: ['echarts', 'codemirror', 'mermaid', 'vidstack', 'layerchart'],
  },
  {
    id: '@svadmin/core/pivot (buildPivot + buildPivotExportRequest + snapshotPivotExportTaskResult)',
    source: `
      import { buildPivot, buildPivotExportRequest, snapshotPivotExportTaskResult } from '@svadmin/core/pivot';
      export { buildPivot, buildPivotExportRequest, snapshotPivotExportTaskResult };
    `,
    maxGzipBytes: 34_000,
    forbiddenSubstrings: ['fflate', 'jspdf', 'papaparse', 'graphql', 'postcss', 'lru-cache'],
  },
  {
    id: '@svadmin/core/inferencer-graphql + micro-app (inferFromGraphQL + scopeCss)',
    source: `
      import { inferFromGraphQL } from '@svadmin/core/inferencer-graphql';
      import { scopeCss } from '@svadmin/core/micro-app';
      export { inferFromGraphQL, scopeCss };
    `,
    maxGzipBytes: 16_000,
    forbiddenSubstrings: ['GraphQLError', 'graphql/language', 'SourceLocation', 'postcss', 'jspdf', 'papaparse', 'lru-cache'],
  },
  {
    id: '@svadmin/core/contracts + types (decodeAuthCheck + decodeApprovalRecord + HttpError + isCrudFieldOperator)',
    source: `
      import { decodeAuthCheck, decodeApprovalRecord, HttpError, isCrudFieldOperator } from '@svadmin/core/contracts';
      import type { DataProvider } from '@svadmin/core/types';
      export type { DataProvider };
      export { decodeAuthCheck, decodeApprovalRecord, HttpError, isCrudFieldOperator };
    `,
    maxGzipBytes: 33_000,
    forbiddenSubstrings: ['svelte', '@tanstack', 'fflate', 'idb', 'jspdf', 'lru-cache'],
  },
  {
    id: '@svadmin/core/local-first (createLocalFirstDataProvider + LocalFirstReplicaIndex)',
    source: `
      import { createLocalFirstDataProvider, LocalFirstReplicaIndex } from '@svadmin/core/local-first';
      export { createLocalFirstDataProvider, LocalFirstReplicaIndex };
    `,
    maxGzipBytes: 16_000,
    forbiddenSubstrings: ['svelte', '@tanstack', 'jspdf', 'graphql', 'postcss', 'papaparse', 'fflate'],
  },
];

const cacheBase = path.join(repoRoot, 'node_modules', '.cache');
fs.mkdirSync(cacheBase, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(cacheBase, 'svadmin-entrypoint-budgets-'));

try {
  for (const [idx, item] of ENTRYPOINT_CASES.entries()) {
    const entryFile = path.join(tmpDir, `entry-${idx}.ts`);
    fs.writeFileSync(entryFile, item.source, 'utf8');

    const buildRes = await Bun.build({
      entrypoints: [entryFile],
      target: 'browser',
      format: 'esm',
      minify: true,
      splitting: false,
      external: ['svelte'],
    });

    if (!buildRes.success || buildRes.outputs.length === 0) {
      const logs = buildRes.logs.map((l) => l.message).join('\n');
      throw new Error(`Entrypoint build failed for "${item.id}":\n${logs}`);
    }

    const artifact = buildRes.outputs[0];
    if (!artifact) {
      throw new Error(`Entrypoint build produced no artifact for "${item.id}"`);
    }
    const codeText = await artifact.text();
    const rawBytes = Buffer.byteLength(codeText, 'utf8');
    const gzipBytes = gzipSync(Buffer.from(codeText, 'utf8')).byteLength;

    for (const forbidden of item.forbiddenSubstrings) {
      if (codeText.toLowerCase().includes(forbidden.toLowerCase())) {
        throw new Error(
          `Entrypoint "${item.id}" leaked heavy dependency marker "${forbidden}". Remediation: route shared types/helpers through a lightweight pure-TS module instead of importing heavy encoders or frameworks.`,
        );
      }
    }

    if (gzipBytes > item.maxGzipBytes) {
      throw new Error(
        `Entrypoint "${item.id}" gzip size ${gzipBytes} B exceeds budget ${item.maxGzipBytes} B (raw ${rawBytes} B). Remediation: split heavy logic into an on-demand subpath.`,
      );
    }

    console.info(
      `[bundle:entrypoints] ✔ ${item.id}: ${rawBytes} B raw / ${gzipBytes} B gzip (budget <= ${item.maxGzipBytes} B)`,
    );
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
