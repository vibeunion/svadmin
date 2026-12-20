import { describe, expect, test } from 'bun:test';
import {
  deriveDensityGeometryTokens,
  deriveTintedNeutralScale,
  exportAlgorithmicThemeDtcgJson,
  exportAlgorithmicThemeTailwindV4Css,
  parseDtcgAlgorithmicSeed,
  synthesizeAlgorithmicTheme,
} from './color-algorithm';

describe('@svadmin/core/color-algorithm OKLCH perceptual theme engine', () => {
  test('synthesizes 10-step brand & tinted neutral scales and auto-remediates extreme seed colors to pass WCAG AA (>= 4.5:1)', () => {
    // 传入极亮明黄色种子色（原本白色前景在亮黄上对比度仅 ~1.2:1），必须自动自愈满足 >= 4.5:1
    const theme = synthesizeAlgorithmicTheme({
      name: 'solar-amber',
      seedColor: '#FFD60A',
      neutralTint: 0.016,
      radiusPx: 8,
      density: 'compact',
    });

    expect(theme.primaryScale).toHaveLength(10);
    expect(theme.neutralLightScale).toHaveLength(10);
    expect(theme.neutralDarkScale).toHaveLength(10);
    expect(theme.allPairsPassAA).toBe(true);
    for (const pair of theme.contrastReport) {
      expect(pair.ratio).toBeGreaterThanOrEqual(4.5);
    }
    expect(theme.geometryVariables['--svadmin-control-height']).toBe('31px');
    expect(theme.geometryVariables['--radius']).toBe('0.5rem');
  });

  test('round-trips W3C DTCG .tokens.json and exports Tailwind v4 @theme CSS', () => {
    const theme = synthesizeAlgorithmicTheme({
      name: 'oceanic-cobalt',
      seedColor: '#165DFF',
      neutralTint: 0.014,
      radiusPx: 10,
      density: 'comfortable',
    });

    const css = exportAlgorithmicThemeTailwindV4Css(theme);
    expect(css).toContain(':root {');
    expect(css).toContain('.dark, [data-color-scheme="dark"] {');
    expect(css).toContain('@theme inline {');
    expect(css).toContain('--color-primary: var(--primary);');

    const dtcgJson = exportAlgorithmicThemeDtcgJson(theme, {
      neutralTint: 0.014,
      density: 'comfortable',
    });
    const parsedDtcg = JSON.parse(dtcgJson) as { color: { seed: { $type: string; $value: string } } };
    expect(parsedDtcg.color.seed.$type).toBe('color');
    expect(parsedDtcg.color.seed.$value).toBe('#165DFF');

    const restoredSeed = parseDtcgAlgorithmicSeed(dtcgJson);
    expect(restoredSeed.name).toBe('oceanic-cobalt');
    expect(restoredSeed.seedColor).toBe('#165DFF');
    expect(restoredSeed.neutralTint).toBe(0.014);
    expect(restoredSeed.density).toBe('comfortable');
    expect(restoredSeed.radiusPx).toBe(10);

    const neutral = deriveTintedNeutralScale('#165DFF', 'dark', 0.015);
    expect(neutral[0]?.value).toMatch(/^oklch\(/u);
    const geom = deriveDensityGeometryTokens({ density: 'default', radiusPx: 6, fontSizePx: 14 });
    expect(geom['--svadmin-control-height']).toBe('36px');
  });
});
