/**
 * Typed Domain UI Card Registry & Auto-Classifier for Copilot / ThoughtChain Tool Results (`@svadmin/ai-elements`).
 */

import type { Component } from 'svelte';
import type { ThoughtChainNode } from './thought-chain.js';

export interface ThoughtToolRendererProps {
  readonly toolName: string;
  readonly node: ThoughtChainNode;
  readonly input: unknown;
  readonly output: unknown;
  readonly locale?: 'en' | 'zh';
}

export type ThoughtToolRendererRegistry = Readonly<
  Record<string, Component<ThoughtToolRendererProps>>
>;

export type StructuredToolCardShape =
  | {
      readonly kind: 'table';
      readonly columns: readonly string[];
      readonly rows: readonly Readonly<Record<string, unknown>>[];
      readonly totalCount: number;
    }
  | {
      readonly kind: 'file';
      readonly fileName: string;
      readonly mimeType?: string;
      readonly sizeBytes?: number;
      readonly summary?: string;
    }
  | {
      readonly kind: 'metrics';
      readonly entries: readonly { readonly key: string; readonly value: string }[];
    }
  | { readonly kind: 'raw' };

export function extractToolNameFromThoughtNode(node: ThoughtChainNode): string {
  const titleMatch = /^Tool\s*·\s*(.+)$/u.exec(node.title.trim());
  if (titleMatch?.[1]) return titleMatch[1].trim();
  if (node.key.startsWith('tool:')) return node.key.slice(5).trim();
  return node.key;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function formatCellPrimitive(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

/**
 * Inspects a tool output payload and classifies whether it can be rendered as a
 * structured mini-table, file artifact card, or key-value metric summary card.
 */
export function classifyStructuredToolOutput(output: unknown): StructuredToolCardShape {
  if (!output) return { kind: 'raw' };

  const candidateRows = Array.isArray(output)
    ? output
    : isPlainRecord(output) && Array.isArray(output['rows'])
      ? (output['rows'] as unknown[])
      : isPlainRecord(output) && Array.isArray(output['items'])
        ? (output['items'] as unknown[])
        : null;

  if (candidateRows && candidateRows.length > 0 && candidateRows.every(isPlainRecord)) {
    const firstRow = candidateRows[0];
    const cols = firstRow ? Object.keys(firstRow).slice(0, 6) : [];
    if (cols.length > 0) {
      const totalCount =
        isPlainRecord(output) && typeof output['total'] === 'number'
          ? output['total']
          : candidateRows.length;
      return {
        kind: 'table',
        columns: cols,
        rows: candidateRows.slice(0, 8),
        totalCount,
      };
    }
  }

  if (isPlainRecord(output)) {
    const fileName =
      typeof output['fileName'] === 'string'
        ? output['fileName']
        : typeof output['filename'] === 'string'
          ? output['filename']
          : null;
    if (fileName) {
      return {
        kind: 'file',
        fileName,
        ...(typeof output['mimeType'] === 'string' ? { mimeType: output['mimeType'] } : {}),
        ...(typeof output['sizeBytes'] === 'number' ? { sizeBytes: output['sizeBytes'] } : {}),
        ...(typeof output['summary'] === 'string' ? { summary: output['summary'] } : {}),
      };
    }

    const keys = Object.keys(output);
    if (
      keys.length > 0 &&
      keys.length <= 8 &&
      keys.every((k) => {
        const val = output[k];
        return val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean';
      })
    ) {
      return {
        kind: 'metrics',
        entries: keys.map((k) => ({ key: k, value: formatCellPrimitive(output[k]) })),
      };
    }
  }

  return { kind: 'raw' };
}
