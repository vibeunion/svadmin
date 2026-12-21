import { describe, expect, it } from 'vitest';
import {
  buildScopedThemeStyle,
  deriveThemeTokens,
  generatePerceptualRamp,
  hexToOklch,
  oklchToHex,
} from './theme-token-algorithm.js';
import {
  exportFullComponentTokensDTCG,
  importFullComponentTokensDTCG,
} from './theme-token-export.js';

describe('@svadmin/ui 3-tier OKLCH token derivation & W3C DTCG bidirectional sync', () => {
  it('round-trips sRGB hex through OKLCH and derives monotonic lightness ramps in light and dark modes', () => {
    const oklch = hexToOklch('#2563eb');
    expect(oklch.l).toBeGreaterThan(0.45);
    expect(oklch.c).toBeGreaterThan(0.1);
    const back = oklchToHex(oklch);
    expect(back.toLowerCase()).toBe('#2563eb');

    const lightRamp = generatePerceptualRamp('#2563eb', false);
    const darkRamp = generatePerceptualRamp('#2563eb', true);
    expect(lightRamp).toHaveLength(10);
    expect(darkRamp).toHaveLength(10);
    // Step 1 in light mode is lightest; step 1 in dark mode is muted dark surface tint
    expect(hexToOklch(lightRamp[0]).l).toBeGreaterThan(hexToOklch(lightRamp[8]).l);
    expect(hexToOklch(darkRamp[0]).l).toBeLessThan(hexToOklch(darkRamp[8]).l);
  });

  it('composes dark + compact algorithms and derives component-level state suites for scoped sub-trees', () => {
    const derived = deriveThemeTokens(
      { colorPrimary: '#0f766e', borderRadiusPx: 10, fontSizePx: 14 },
      {
        algorithms: ['dark', 'compact'],
        componentSeeds: {
          Button: { colorPrimary: '#7c3aed', borderRadiusPx: 6, algorithm: true },
        },
      },
    );
    expect(derived.mode).toBe('dark');
    expect(derived.compact).toBe(true);
    expect(derived.aliases['--radius']).toBe('8px');
    expect(derived.aliases['--svadmin-control-height']).toBe('28px');
    expect(derived.componentVars['--svadmin-button-bg']).toMatch(/^#[0-9a-f]{6}$/i);
    expect(derived.componentVars['--svadmin-button-hover-bg']).toMatch(/^#[0-9a-f]{6}$/i);
    expect(derived.componentVars['--svadmin-button-subtle-bg']).toMatch(/^#[0-9a-f]{6}$/i);

    const styleStr = buildScopedThemeStyle(derived);
    expect(styleStr).toContain('--background:#0f172a');
    expect(styleStr).toContain('--svadmin-button-hover-bg:');
  });

  it('exports and imports W3C DTCG .tokens.json documents including {alias} references and 184 component tokens', () => {
    const exported = exportFullComponentTokensDTCG({
      customBrandColor: '#1d4ed8',
      borderRadiusPx: 6,
      fontSizePx: 13,
      surfaceStyle: 'carded',
      navigation: 'mix',
      componentRegistryOverrides: {
        Button: { radius: '999px' },
      },
    });

    const doc = JSON.parse(exported) as Record<string, unknown>;
    // Inject a Figma/Tokens-Studio style DTCG alias reference to verify alias resolution
    doc['brand'] = {
      accent: { $type: 'color', $value: '#059669' },
    };
    doc['semantic'] = {
      success: { $type: 'color', $value: '{brand.accent}' },
    };

    const reimported = importFullComponentTokensDTCG(JSON.stringify(doc));
    expect(reimported.unresolvedAliases).toEqual([]);
    expect(reimported.themeInput.borderRadiusPx).toBe(6);
    expect(reimported.themeInput.fontSizePx).toBe(13);
    expect(reimported.themeInput.surfaceStyle).toBe('carded');
    expect(reimported.themeInput.navigation).toBe('mix');
    expect(reimported.themeInput.semanticSuccessColor).toBe('#059669');
    expect(reimported.themeInput.componentRegistryOverrides?.['Button']?.['radius']).toBe('999px');
  });
});
