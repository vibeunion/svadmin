import { describe, expect, test } from 'vitest';
import { exportThemeTokens, parseImportedThemeTokens } from './theme-token-export.js';

describe('theme-token-export DTCG, Figma Variables, Style Dictionary & componentTokens', () => {
  test('exports figma, style-dictionary, and component token overrides and round-trips DTCG', () => {
    const sample = {
      theme: 'light',
      customBrandColor: '#165DFF',
      borderRadiusPx: 6,
      fontSizePx: 14,
      densityPreset: 'compact' as const,
      semanticSuccessColor: '#00B42A',
      componentTokens: {
        buttonRadius: '8px',
        cardPadding: '20px',
        tableRowHeight: '40px',
      },
    };

    const figma = JSON.parse(exportThemeTokens(sample, 'figma')) as {
      schema: string;
      collections: Array<{ variables: Array<{ name: string }> }>;
    };
    expect(figma.schema).toBe('figma.variables/v1');
    expect(figma.collections[0]?.variables.some((v) => v.name === 'button/radius')).toBe(true);

    const sd = JSON.parse(exportThemeTokens(sample, 'style-dictionary')) as {
      component: { button: { radius: { value: string } } };
    };
    expect(sd.component.button.radius.value).toBe('8px');

    const dtcgRaw = exportThemeTokens(sample, 'dtcg');
    const parsed = parseImportedThemeTokens(dtcgRaw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.patch.customBrandColor).toBe('#165DFF');
      expect(parsed.patch.borderRadiusPx).toBe(6);
      expect(parsed.patch.componentTokens?.buttonRadius).toBe('8px');
      expect(parsed.patch.componentTokens?.tableRowHeight).toBe('40px');
    }
  });
});
