import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clampDocumentZoom,
  clampUnitCoord,
  computeAlphaTrimBox,
  computeQuadraticStrokeSegments,
  createNormalizedAnnotationShape,
  filterCatalogOptions,
  nextCalloutNumber,
  promptMemoryStorageKey,
  readRememberedPromptValue,
  resolveCatalogEchoLabel,
  resolveCatalogEnterCommitCode,
  summarizeVerifyDiagnostics,
  writeRememberedPromptValue,
} from './industrial-workbench-exports.js';

describe('@svadmin/ui industrial workbench primitives & prompt memory', () => {
  it('persists and restores promptDialog rememberKey values with safe storage fallback', () => {
    const bag = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => bag.get(k) ?? null,
      setItem: (k: string, v: string) => {
        bag.set(k, v);
      },
      removeItem: (k: string) => {
        bag.delete(k);
      },
    };

    expect(readRememberedPromptValue('fa:revoke-evidence', '默认原因', mockStorage)).toBe('默认原因');
    writeRememberedPromptValue('fa:revoke-evidence', '  图像标尺与倍率不匹配  ', mockStorage);
    expect(bag.get(promptMemoryStorageKey('fa:revoke-evidence'))).toBe('图像标尺与倍率不匹配');
    expect(readRememberedPromptValue('fa:revoke-evidence', '默认原因', mockStorage)).toBe('图像标尺与倍率不匹配');

    const brokenStorage = {
      getItem: () => {
        throw new Error('QuotaExceeded');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    };
    expect(readRememberedPromptValue('fa:revoke-evidence', '降级默认值', brokenStorage)).toBe('降级默认值');
    expect(() => writeRememberedPromptValue('fa:revoke-evidence', '新原因', brokenStorage)).not.toThrow();
  });

  it('filters CatalogCombobox options by code, name, keywords and preserves retained archived items', () => {
    const catalog = [
      { code: 'G26-SEM-01', name: '场发射扫描电子显微镜', keywords: ['fesem', 'zeiss'] },
      { code: 'G12-XRAY-02', name: '微焦点 X 射线检测仪', keywords: ['xray'] },
      { code: 'M04-DECAP', name: '化学开封试验', disabled: true },
    ];

    expect(filterCatalogOptions(catalog, 'sem').map((x) => x.code)).toEqual(['G26-SEM-01']);
    expect(filterCatalogOptions(catalog, 'zeiss').map((x) => x.code)).toEqual(['G26-SEM-01']);
    expect(resolveCatalogEchoLabel('G26-SEM-01', catalog)).toBe('G26-SEM-01 · 场发射扫描电子显微镜');
    expect(
      resolveCatalogEchoLabel('LEGACY-99', catalog, { code: 'LEGACY-99', label: 'LEGACY-99 · 已退役金相显微镜' }),
    ).toBe('LEGACY-99 · 已退役金相显微镜');
    expect(resolveCatalogEnterCommitCode(filterCatalogOptions(catalog, 'M04'), 0)).toBeNull();
    expect(resolveCatalogEnterCommitCode(catalog, 2)).toBe('G26-SEM-01');
  });

  it('computes smooth signature quadratic segments and RGBA alpha bounding-box crops', () => {
    const segments = computeQuadraticStrokeSegments([
      { x: 10, y: 10 },
      { x: 20, y: 30 },
      { x: 40, y: 50 },
    ]);
    expect(segments).toHaveLength(2);
    expect(segments[0]?.end).toEqual({ x: 30, y: 40, pressure: 0.5 });

    const width = 20;
    const height = 20;
    const rgba = new Uint8ClampedArray(width * height * 4);
    expect(computeAlphaTrimBox(rgba, width, height, 2)).toBeNull();

    // Mark pixels at (5, 6) and (10, 12)
    rgba[(6 * width + 5) * 4 + 3] = 255;
    rgba[(12 * width + 10) * 4 + 3] = 200;
    const box = computeAlphaTrimBox(rgba, width, height, 2);
    expect(box).toEqual({ x: 3, y: 4, width: 10, height: 11 });
  });

  it('normalizes ImageAnnotator shapes, sequential callout pins, and DocumentVerify diagnostics', () => {
    const callout1 = createNormalizedAnnotationShape({
      id: 'a1',
      kind: 'callout',
      x1: 1.4,
      y1: -0.2,
      x2: 0,
      y2: 0,
      existing: [],
    });
    expect(callout1.x1).toBe(1);
    expect(callout1.y1).toBe(0);
    expect(callout1.calloutNo).toBe(1);
    expect(nextCalloutNumber([callout1])).toBe(2);

    const rect = createNormalizedAnnotationShape({
      id: 'a2',
      kind: 'rect',
      x1: 0.8,
      y1: 0.7,
      x2: 0.2,
      y2: 0.3,
      existing: [callout1],
    });
    expect(rect).toMatchObject({ x1: 0.2, y1: 0.3, x2: 0.8, y2: 0.7 });
    expect(clampUnitCoord(Number.NaN)).toBe(0);
    expect(clampDocumentZoom(450)).toBe(300);
    expect(clampDocumentZoom(10)).toBe(50);

    const summary = summarizeVerifyDiagnostics([
      { id: 'd1', fieldKey: 'batchNo', label: '批次号', message: 'OCR 置信度低', severity: 'warning' },
      { id: 'd2', fieldKey: 'clientName', label: '委托单位', message: '与档案名称不一致', severity: 'blocker' },
    ]);
    expect(summary.blockerCount).toBe(1);
    expect(summary.warningCount).toBe(1);
    expect(summary.primaryBlocker?.fieldKey).toBe('clientName');
  });

  it('enforces zero <style> blocks and <800 lines across all new industrial workbench Svelte components', () => {
    for (const file of [
      'CatalogCombobox.svelte',
      'SignaturePad.svelte',
      'ImageAnnotator.svelte',
      'DocumentVerifyWorkbench.svelte',
    ]) {
      const source = readFileSync(join(import.meta.dirname, 'components', file), 'utf8');
      expect(source).not.toContain('<style');
      expect(source.split('\n').length).toBeLessThan(400);
      expect(source).toContain('data-svadmin-component=');
    }
  });
});
