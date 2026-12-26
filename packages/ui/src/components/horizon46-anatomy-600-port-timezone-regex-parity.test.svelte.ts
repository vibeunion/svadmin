import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_IANA_TIMEZONE_PRESETS,
  DEFAULT_PORT_RANGE_PRESETS,
  DEFAULT_REGEX_PATTERN_PRESETS,
  PortRangeInput,
  ProFormOtp,
  ProFormPin,
  ProFormPortRange,
  ProFormRegex,
  ProFormTagInput,
  ProFormTags,
  ProFormTimezone,
  ProFormTransfer,
  RegexPatternInput,
  TimezoneInput,
  analyzeRegexPatternSafety,
  parsePortRangeSpec,
  validateIanaTimezone,
} from '../index.js';
import {
  PortRangeInput as ProPortRangeInput,
  ProFormOtp as ProSubpathFormOtp,
  ProFormPin as ProSubpathFormPin,
  ProFormPortRange as ProSubpathFormPortRange,
  ProFormRegex as ProSubpathFormRegex,
  ProFormTagInput as ProSubpathFormTagInput,
  ProFormTags as ProSubpathFormTags,
  ProFormTimezone as ProSubpathFormTimezone,
  ProFormTransfer as ProSubpathFormTransfer,
  RegexPatternInput as ProRegexPatternInput,
  TimezoneInput as ProTimezoneInput,
} from '../pro/index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

function walkSvelteFiles(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walkSvelteFiles(full, acc);
    } else if (name.endsWith('.svelte')) {
      acc.push(full);
    }
  }
  return acc;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-46 Wave 1: 100% (7/7) @svadmin/ui Anatomy Stylesheets <= 600L, Zero-#hex/rgb() Preservation & Enterprise Port/Timezone/Regex ProForm Parity', () => {
  it('converges ALL 7/7 @svadmin/ui anatomy stylesheets <= 600L with 0 #hex and 0 rgb(), retires migrated BEM rules, and preserves 0 non-lite <style> blocks', () => {
    const prodRoots = [
      ...readdirSync(resolve(REPO_ROOT, 'packages'))
        .filter((pkg) => pkg !== 'lite' && !pkg.endsWith('-lite'))
        .map((pkg) => resolve(REPO_ROOT, 'packages', pkg, 'src'))
        .filter((srcDir) => {
          try {
            return statSync(srcDir).isDirectory();
          } catch {
            return false;
          }
        }),
      resolve(REPO_ROOT, 'example/src'),
      resolve(REPO_ROOT, 'docs/src'),
    ];

    const filesWithStyle: string[] = [];
    for (const root of prodRoots) {
      for (const sveltePath of walkSvelteFiles(root)) {
        const src = readFileSync(sveltePath, 'utf8');
        if (/<style\b/u.test(src)) {
          filesWithStyle.push(sveltePath.slice(REPO_ROOT.length + 1));
        }
      }
    }
    expect(filesWithStyle).toEqual([]);

    const anatomyStylesheets = [
      'packages/ui/src/styles/anatomy/shell-and-panels.css',
      'packages/ui/src/styles/anatomy/activity-and-auth.css',
      'packages/ui/src/styles/anatomy/inputs-and-dialogs.css',
      'packages/ui/src/styles/anatomy/actions-and-badges.css',
      'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      'packages/ui/src/styles/anatomy/content-and-metrics.css',
      'packages/ui/src/styles/anatomy/selection-and-menus.css',
    ];

    for (const rel of anatomyStylesheets) {
      const css = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(css.split('\n').length, `${rel} <= 600L`).toBeLessThanOrEqual(600);
      expect(css, `${rel} zero #hex and rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }

    const selectionCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('.svadmin-card-header');
    expect(selectionCss).not.toContain('.svadmin-dropdown-checkbox-item');
    expect(selectionCss).not.toContain('.svadmin-switch--with-text');
    expect(selectionCss).not.toContain('.svadmin-navigation-trigger');
    expect(selectionCss).not.toContain('.tree-select-display');
    expect(selectionCss).not.toContain('.svadmin-select--inline');

    const contentCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('.svadmin-tooltip-arrow');

    const pickersCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/pickers-and-navigation.css'),
      'utf8',
    );
    expect(pickersCss).not.toContain('.svadmin-tabs-list--scroll');
    expect(pickersCss).not.toContain('.svadmin-scroll-area-horizontal');

    const aiCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiCss.split('\n').length).toBeLessThanOrEqual(230);
    expect(aiCss).not.toContain('.svadmin-ai-panel.svelte-flow__panel');
    expect(aiCss).not.toContain('.svadmin-ai-toolbar.svelte-flow__node-toolbar');
    expect(aiCss).not.toContain('.svadmin-ai-edge-animated {');
    expect(aiCss).not.toContain('.svadmin-ai-edge-temporary {');

    for (const rel of [
      'packages/ui/src/components/PortRangeInput.svelte',
      'packages/ui/src/components/TimezoneInput.svelte',
      'packages/ui/src/components/RegexPatternInput.svelte',
      'packages/ui/src/components/pro-form/ProFormPortRange.svelte',
      'packages/ui/src/components/pro-form/ProFormTimezone.svelte',
      'packages/ui/src/components/pro-form/ProFormRegex.svelte',
      'packages/ui/src/components/ui/card/card-header.svelte',
      'packages/ui/src/components/ui/dropdown-menu/dropdown-menu-checkbox-item.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-trigger.svelte',
      'packages/ui/src/components/ui/switch/switch.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src, `${rel} zero <style>`).not.toContain('<style');
      }
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero bare --color-*`).not.toContain('var(--color-');
    }
  });

  it('exports PortRangeInput, TimezoneInput, RegexPatternInput, ProFormPortRange, ProFormTimezone, ProFormRegex & root/pro ProFormOtp/Pin/Tags/TagInput/Transfer parity', async () => {
    expect(PortRangeInput).toBe(ProPortRangeInput);
    expect(TimezoneInput).toBe(ProTimezoneInput);
    expect(RegexPatternInput).toBe(ProRegexPatternInput);
    expect(ProFormPortRange).toBe(ProSubpathFormPortRange);
    expect(ProFormTimezone).toBe(ProSubpathFormTimezone);
    expect(ProFormRegex).toBe(ProSubpathFormRegex);
    expect(ProFormOtp).toBe(ProSubpathFormOtp);
    expect(ProFormPin).toBe(ProFormOtp);
    expect(ProSubpathFormPin).toBe(ProFormOtp);
    expect(ProFormTags).toBe(ProSubpathFormTags);
    expect(ProFormTagInput).toBe(ProFormTags);
    expect(ProSubpathFormTagInput).toBe(ProFormTags);
    expect(ProFormTransfer).toBe(ProSubpathFormTransfer);

    expect(parsePortRangeSpec('443')).toEqual({
      valid: true,
      startPort: 443,
      endPort: 443,
      spanCount: 1,
      tier: 'well-known',
      normalized: '443',
    });
    expect(parsePortRangeSpec('8080-8089')).toMatchObject({
      valid: true,
      spanCount: 10,
      tier: 'registered',
      normalized: '8080-8089',
    });
    expect(parsePortRangeSpec('443', { disallowPrivileged: true }).valid).toBe(false);
    expect(parsePortRangeSpec('9000-8000').valid).toBe(false);

    expect(validateIanaTimezone('Asia/Singapore')).toMatchObject({
      valid: true,
      regionGroup: 'Asia',
    });
    expect(validateIanaTimezone('UTC')).toMatchObject({
      valid: true,
      utcOffsetLabel: 'UTC+0',
      regionGroup: 'UTC',
    });
    expect(validateIanaTimezone('Mars/Olympus_Mons').valid).toBe(false);

    expect(
      analyzeRegexPatternSafety('^/v[1-9]/tenants/[a-z0-9-]+$', '', '/v2/tenants/core-ops'),
    ).toEqual({
      valid: true,
      safety: 'safe-linear',
      normalizedFlags: '',
      sampleMatches: true,
    });
    expect(analyzeRegexPatternSafety('^(a+)+$')).toMatchObject({
      valid: false,
      safety: 'redos-nested-quantifier',
    });
    expect(analyzeRegexPatternSafety('[unclosed')).toMatchObject({
      valid: false,
      safety: 'invalid-syntax',
    });

    const onPortChange = vi.fn();
    const portView = render(PortRangeInput, {
      props: {
        value: '8080-8090',
        protocol: 'TCP',
        onchange: onPortChange,
      },
    });
    expect(portView.getByTestId('svadmin-port-validity-badge').textContent).toContain('TCP 11 PORTS');
    expect(portView.getByTestId('svadmin-port-tier-badge').textContent).toContain('registered');
    const portPreset = DEFAULT_PORT_RANGE_PRESETS[1];
    if (!portPreset) throw new Error('Expected port preset');
    await fireEvent.click(portView.getByTestId(`svadmin-port-preset-${portPreset.label}`));
    expect(onPortChange).toHaveBeenCalledWith(
      portPreset.spec,
      portPreset.protocol,
      expect.objectContaining({ valid: true, startPort: 5432 }),
    );
    portView.unmount();

    const onTzChange = vi.fn();
    const tzView = render(TimezoneInput, {
      props: {
        value: 'Asia/Singapore',
        onchange: onTzChange,
      },
    });
    expect(tzView.getByTestId('svadmin-timezone-validity-badge').textContent).toContain('IANA VALID');
    const tzPreset = DEFAULT_IANA_TIMEZONE_PRESETS[0];
    if (!tzPreset) throw new Error('Expected timezone preset');
    await fireEvent.click(tzView.getByTestId(`svadmin-timezone-preset-${tzPreset.label}`));
    expect(onTzChange).toHaveBeenCalledWith(
      'UTC',
      expect.objectContaining({ valid: true, utcOffsetLabel: 'UTC+0' }),
    );
    tzView.unmount();

    const onRegexChange = vi.fn();
    const rxView = render(RegexPatternInput, {
      props: {
        value: '^/v[1-9]/tenants/[a-z0-9-]+$',
        onchange: onRegexChange,
      },
    });
    expect(rxView.getByTestId('svadmin-regex-safety-badge').textContent).toContain('REDOS-SAFE');
    const rxPreset = DEFAULT_REGEX_PATTERN_PRESETS[1];
    if (!rxPreset) throw new Error('Expected regex preset');
    await fireEvent.click(rxView.getByTestId(`svadmin-regex-preset-${rxPreset.label}`));
    expect(onRegexChange).toHaveBeenCalledWith(
      rxPreset.pattern,
      rxPreset.flags,
      expect.objectContaining({ valid: true, safety: 'safe-linear' }),
    );
    rxView.unmount();

    const proPortView = render(ProFormPortRange, {
      props: { name: 'ingressPorts', label: 'Ingress Port Range', value: '443' },
    });
    expect(proPortView.getByText('Ingress Port Range')).toBeTruthy();
    proPortView.unmount();

    const proTzView = render(ProFormTimezone, {
      props: { name: 'slaTimezone', label: 'Tenant SLA Timezone', value: 'UTC' },
    });
    expect(proTzView.getByText('Tenant SLA Timezone')).toBeTruthy();
    proTzView.unmount();

    const proRxView = render(ProFormRegex, {
      props: { name: 'routePattern', label: 'Gateway Route Regex', value: '^/v1/health$' },
    });
    expect(proRxView.getByText('Gateway Route Regex')).toBeTruthy();
    proRxView.unmount();
  });
});
