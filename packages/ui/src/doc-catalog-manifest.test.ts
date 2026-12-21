import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  SEMANTIC_ANATOMY_SLOT_CATALOG,
  buildInteractiveComponentDocPayload,
  createInteractiveDocCatalogManifest,
  listInteractiveComponentDocPayloads,
} from './doc-catalog-manifest.js';

describe('Wave 7b & Horizon-2 P2.2: full AST interactive doc catalog & AI context manifest', () => {
  it('merges componentRegistry props, semantic anatomy slots, component tokens, and AI context card', () => {
    const buttonDoc = buildInteractiveComponentDocPayload('Button');
    expect(buttonDoc).not.toBeNull();
    expect(buttonDoc?.displayName).toBe('Button');
    expect(buttonDoc?.semanticSlots).toEqual(['root', 'icon', 'restriction']);
    expect(buttonDoc?.componentTokens.some((t) => t.cssVar === '--svadmin-button-radius')).toBe(true);
    expect(buttonDoc?.playgroundControls.some((c) => c.prop === 'variant' && c.widget === 'select')).toBe(true);
    expect(buttonDoc?.svelte5Snippet).toContain("import { Button } from '@svadmin/ui';");
    expect(buttonDoc?.aiContextPrompt).toContain('### SVAdmin Component Context: Button');
    expect(buttonDoc?.aiContextPrompt).toContain('--svadmin-button-primary-bg');
  });

  it('indexes 200+ UI & Enterprise components via Svelte 5 AST including Watermark, Tour, Splitter, QRCode, and KanbanBoard', () => {
    const tableDoc = buildInteractiveComponentDocPayload('Table');
    expect(tableDoc).not.toBeNull();
    expect(tableDoc?.semanticSlots).toEqual(SEMANTIC_ANATOMY_SLOT_CATALOG.Table);
    expect(tableDoc?.componentTokens.some((t) => t.cssVar === '--svadmin-table-header-bg')).toBe(true);

    const qrDoc = buildInteractiveComponentDocPayload('QRCode');
    expect(qrDoc).not.toBeNull();
    expect(qrDoc?.semanticSlots).toEqual(['root', 'canvas', 'overlay', 'status']);
    expect(qrDoc?.playgroundControls.some((c) => c.prop === 'downloadable' && c.widget === 'switch')).toBe(true);

    const splitterDoc = buildInteractiveComponentDocPayload('Splitter');
    expect(splitterDoc).not.toBeNull();
    expect(splitterDoc?.semanticSlots).toEqual(['root', 'panel', 'bar', 'collapseTrigger']);
    expect(splitterDoc?.playgroundControls.some((c) => c.prop === 'storageKey')).toBe(true);

    const tourDoc = buildInteractiveComponentDocPayload('Tour');
    expect(tourDoc).not.toBeNull();
    expect(tourDoc?.semanticSlots).toEqual(['mask', 'spotlight', 'popover', 'header', 'body', 'footer', 'indicators']);

    const kanbanDoc = buildInteractiveComponentDocPayload('KanbanBoard');
    expect(kanbanDoc).not.toBeNull();
    expect(kanbanDoc?.importPath).toBe('@svadmin/ui-enterprise');

    const all = listInteractiveComponentDocPayloads();
    expect(all.length).toBeGreaterThanOrEqual(300);

    const manifest = createInteractiveDocCatalogManifest();
    expect(manifest.version).toBe('svadmin/interactive-doc-catalog-v1');
    expect(manifest.totalComponentTokens).toBeGreaterThanOrEqual(180);
  });

  it('verifies FormItem.svelte supports errorDisplay="inline" | "popover" zero-height-shift validation bubble', () => {
    const formItemSource = fs.readFileSync(
      path.resolve(import.meta.dirname, './components/FormItem.svelte'),
      'utf8',
    );
    expect(formItemSource).toContain("errorDisplay?: 'inline' | 'popover'");
    expect(formItemSource).toContain('data-slot="form-item-error-popover"');
    expect(formItemSource).toContain('role="alert"');
  });
});
