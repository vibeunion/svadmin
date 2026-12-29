import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  SVADMIN_WRITEBACK_MARKER,
  analyzeWritebackSemanticDiff,
  applyWritebackPatch,
} from './writeback';

describe('analyzeWritebackSemanticDiff', () => {
  test('detects formatting-only edits via lexical token diff', () => {
    const before = 'const schema = inferFromJSONSchema({ fields: [] });';
    const after = 'const schema = inferFromJSONSchema({\n  fields: [] // comment\n});';
    const review = analyzeWritebackSemanticDiff(before, after, 'orders.ts');
    expect(review.formattingOnly).toBe(true);
    expect(review.addedTokens).toBe(0);
    expect(review.removedTokens).toBe(0);
    expect(review.mermaidDiagram).toStartWith('flowchart LR');
  });

  test('classifies schema, slot/grounding, escape hatch tiers, and unmanaged fetch violations', () => {
    const slotReview = analyzeWritebackSemanticDiff(
      '<AutoTable resource="orders" />',
      '<AutoTable resource="orders" data-svadmin-component="AutoTable" data-svadmin-field="status" />',
      'OrdersPage.svelte',
    );
    expect(slotReview.formattingOnly).toBe(false);
    expect(slotReview.highestTier).toBe('level-2-slot');
    expect(slotReview.slotAndGroundingChanges).toContain('data-svadmin-component');
    expect(slotReview.unmanagedFetchDetected).toBe(false);

    const escapeReview = analyzeWritebackSemanticDiff(
      'const table = null;',
      '// @vibe-escape: custom virtualized matrix\nconst table = useTable(resource);\nfetch("/api/raw");',
      'Matrix.svelte',
    );
    expect(escapeReview.highestTier).toBe('level-3-headless');
    expect(escapeReview.escapeAnnotationsAdded).toEqual([
      { reason: 'custom virtualized matrix', validReason: true },
    ]);
    expect(escapeReview.unmanagedFetchDetected).toBe(true);
    expect(escapeReview.mermaidDiagram).toContain('BLOCK: unmanaged fetch/axios');
  });

  test('attaches semanticReview on applyWritebackPatch dryRun and applied results', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-wb-semantic-'));
    try {
      const targetFile = path.join(tmpDir, 'Orders.svelte');
      fs.writeFileSync(targetFile, '<AutoForm resource="orders" />\n', 'utf8');

      const dryResult = applyWritebackPatch(tmpDir, {
        marker: SVADMIN_WRITEBACK_MARKER,
        file: 'Orders.svelte',
        target: '<AutoForm resource="orders" />',
        replacement: '<AutoForm resource="orders" data-svadmin-resource="orders" />',
        dryRun: true,
      });
      expect(dryResult.applied).toBe(false);
      expect(dryResult.semanticReview?.highestTier).toBe('level-2-slot');
      expect(dryResult.semanticReview?.slotAndGroundingChanges).toContain('data-svadmin-resource');

      const appliedResult = applyWritebackPatch(tmpDir, {
        marker: SVADMIN_WRITEBACK_MARKER,
        file: 'Orders.svelte',
        target: '<AutoForm resource="orders" />',
        replacement: '<AutoForm resource="orders" data-svadmin-resource="orders" />',
        dryRun: false,
      });
      expect(appliedResult.applied).toBe(true);
      expect(appliedResult.semanticReview?.formattingOnly).toBe(false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
