import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CidrInput,
  DEFAULT_CIDR_PRESETS,
  DEFAULT_DURATION_PRESETS,
  DURATION_UNIT_MULTIPLIERS,
  DurationInput,
  NativeCustomizableSelect,
  ProFormCidr,
  ProFormColor,
  ProFormColorPicker,
  ProFormDuration,
  ProFormSemver,
  SemverInput,
  bumpSemverTag,
  formatDurationCanonical,
  parseCidrBlock,
  parseDurationToMs,
  parseSemverTag,
} from '../index.js';
import {
  CidrInput as ProCidrInput,
  DurationInput as ProDurationInput,
  ProFormCidr as ProSubpathFormCidr,
  ProFormColor as ProSubpathFormColor,
  ProFormDuration as ProSubpathFormDuration,
  ProFormSemver as ProSubpathFormSemver,
  SemverInput as ProSemverInput,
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

describe('Horizon-44 Wave 1: 100% Monorepo Non-Lite Production Zero-<style> Closure, 8/8 @svadmin/ui Stylesheets <= 800L & Enterprise ProForm Infrastructure Parity', () => {
  it('achieves 0 remaining <style> blocks across ALL non-lite production .svelte files in packages/*/src, example/src, and docs/src, and converges ALL 8/8 @svadmin/ui stylesheets <= 800L', () => {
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
    let auditedCount = 0;
    for (const root of prodRoots) {
      for (const sveltePath of walkSvelteFiles(root)) {
        auditedCount += 1;
        const src = readFileSync(sveltePath, 'utf8');
        if (/<style\b/u.test(src)) {
          filesWithStyle.push(sveltePath.slice(REPO_ROOT.length + 1));
        }
      }
    }
    expect(auditedCount).toBeGreaterThan(700);
    expect(filesWithStyle).toEqual([]);

    const uiStylesheets = [
      'packages/ui/src/styles/component-tokens.css',
      'packages/ui/src/styles/anatomy/actions-and-badges.css',
      'packages/ui/src/styles/anatomy/content-and-metrics.css',
      'packages/ui/src/styles/anatomy/activity-and-auth.css',
      'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      'packages/ui/src/styles/anatomy/shell-and-panels.css',
      'packages/ui/src/styles/anatomy/selection-and-menus.css',
      'packages/ui/src/styles/anatomy/inputs-and-dialogs.css',
    ];

    for (const rel of uiStylesheets) {
      const css = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(css.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
    }

    const pickersCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/pickers-and-navigation.css'),
      'utf8',
    );
    expect(pickersCss).not.toContain('var(--color-');
    expect(pickersCss).not.toMatch(HEX_OR_RGB_RE);
    expect(pickersCss).not.toContain('.svadmin-color-picker__saturation');
    expect(pickersCss).not.toContain('.svadmin-file-upload__dropzone');
    expect(pickersCss).not.toContain('.svadmin-space-compact');

    const actionsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/actions-and-badges.css'),
      'utf8',
    );
    expect(actionsCss).not.toContain('var(--color-');
    expect(actionsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(actionsCss).not.toContain('.svadmin-button-group');

    const selectionCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('@supports (appearance: base-select)');
    const nativeSelectSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/NativeCustomizableSelect.svelte'),
      'utf8',
    );
    expect(nativeSelectSrc).toContain('supports-[appearance:base-select]:[appearance:base-select]');
    expect(nativeSelectSrc).toContain('supports-[appearance:base-select]:[&::picker(select)]:[appearance:base-select]');

    for (const rel of [
      'packages/ui/src/components/NativeCustomizableSelect.svelte',
      'packages/ui/src/components/SpaceCompact.svelte',
      'packages/ui/src/components/ColorPicker.svelte',
      'packages/ui/src/components/FileUpload.svelte',
      'packages/ui/src/components/ui/avatar/avatar-variants.ts',
      'packages/ui/src/components/CidrInput.svelte',
      'packages/ui/src/components/DurationInput.svelte',
      'packages/ui/src/components/SemverInput.svelte',
      'packages/ui/src/components/pro-form/ProFormCidr.svelte',
      'packages/ui/src/components/pro-form/ProFormDuration.svelte',
      'packages/ui/src/components/pro-form/ProFormSemver.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero bare --color-*`).not.toContain('var(--color-');
    }
  });

  it('exports CidrInput, DurationInput, SemverInput, ProFormCidr, ProFormDuration, ProFormSemver & ProFormColor alias with interactive parity', async () => {
    expect(CidrInput).toBe(ProCidrInput);
    expect(DurationInput).toBe(ProDurationInput);
    expect(SemverInput).toBe(ProSemverInput);
    expect(ProFormCidr).toBe(ProSubpathFormCidr);
    expect(ProFormDuration).toBe(ProSubpathFormDuration);
    expect(ProFormSemver).toBe(ProSubpathFormSemver);
    expect(ProFormColor).toBe(ProFormColorPicker);
    expect(ProSubpathFormColor).toBe(ProFormColorPicker);

    expect(parseCidrBlock('10.0.1.0/24')).toEqual({
      valid: true,
      version: 'ipv4',
      address: '10.0.1.0',
      prefixLength: 24,
      hostCapacityLabel: '254 usable hosts',
      scope: 'private-rfc1918',
      normalized: '10.0.1.0/24',
    });
    expect(parseCidrBlock('fd00:10:20::/64').scope).toBe('ula-ipv6');
    expect(parseCidrBlock('999.0.0.1/24').valid).toBe(false);

    expect(DURATION_UNIT_MULTIPLIERS.m).toBe(60_000);
    expect(parseDurationToMs('1h 30m')).toBe(5_400_000);
    expect(formatDurationCanonical(90_500)).toBe('1m 30s 500ms');

    expect(parseSemverTag('v2.4.1-rc.2+sha.9a1b')).toEqual({
      valid: true,
      major: 2,
      minor: 4,
      patch: 1,
      prerelease: 'rc.2',
      buildMetadata: 'sha.9a1b',
      normalized: '2.4.1-rc.2+sha.9a1b',
      channel: 'prerelease',
    });
    expect(bumpSemverTag('v1.4.2', 'minor')).toBe('v1.5.0');
    expect(parseSemverTag('01.2.3').valid).toBe(false);

    const selectView = render(NativeCustomizableSelect, {
      props: {
        ariaLabel: 'Gateway region',
        value: 'ap',
        options: [
          { value: 'ap', label: 'APAC Tokyo', badge: 'Primary' },
          { value: 'eu', label: 'EU Frankfurt', description: 'Failover standby' },
        ],
      },
    });
    expect(selectView.container.querySelector('.svadmin-base-select')).toBeTruthy();
    selectView.unmount();

    const onCidrChange = vi.fn();
    const cidrView = render(CidrInput, {
      props: {
        value: '10.0.1.0/24',
        onchange: onCidrChange,
      },
    });
    expect(cidrView.getByTestId('svadmin-cidr-validity-badge').textContent).toContain('IPV4 VALID');
    expect(cidrView.getByTestId('svadmin-cidr-scope-badge').textContent).toContain('private-rfc1918');
    const cidrPreset = DEFAULT_CIDR_PRESETS[2];
    if (!cidrPreset) throw new Error('Expected CIDR preset');
    await fireEvent.click(cidrView.getByTestId(`svadmin-cidr-preset-${cidrPreset.label}`));
    expect(onCidrChange).toHaveBeenCalledWith(
      cidrPreset.cidr,
      expect.objectContaining({ valid: true }),
    );
    cidrView.unmount();

    const onDurationChange = vi.fn();
    const durView = render(DurationInput, {
      props: {
        value: 30_000,
        defaultUnit: 's',
        onchange: onDurationChange,
      },
    });
    expect(durView.getByTestId('svadmin-duration-canonical').textContent).toContain('30s');
    const durPreset = DEFAULT_DURATION_PRESETS[2];
    if (!durPreset) throw new Error('Expected duration preset');
    await fireEvent.click(durView.getByTestId(`svadmin-duration-preset-${durPreset.label}`));
    expect(onDurationChange).toHaveBeenCalledWith(durPreset.milliseconds, '5m');
    durView.unmount();

    const onSemverChange = vi.fn();
    const semverView = render(SemverInput, {
      props: {
        value: '1.2.3',
        onchange: onSemverChange,
      },
    });
    expect(semverView.getByTestId('svadmin-semver-validity-badge').textContent).toContain('SEMVER 2.0');
    await fireEvent.click(semverView.getByTestId('svadmin-semver-bump-minor'));
    expect(onSemverChange).toHaveBeenCalledWith(
      '1.3.0',
      expect.objectContaining({ valid: true, minor: 3 }),
    );
    semverView.unmount();

    const proCidrView = render(ProFormCidr, {
      props: {
        name: 'allowedVpcBlock',
        label: 'Allowed VPC CIDR',
        value: '10.10.0.0/16',
      },
    });
    expect(proCidrView.getByText('Allowed VPC CIDR')).toBeTruthy();
    proCidrView.unmount();

    const proDurView = render(ProFormDuration, {
      props: {
        name: 'upstreamTimeoutMs',
        label: 'Upstream Request Timeout',
        value: 15_000,
      },
    });
    expect(proDurView.getByText('Upstream Request Timeout')).toBeTruthy();
    proDurView.unmount();

    const proSemverView = render(ProFormSemver, {
      props: {
        name: 'releaseTag',
        label: 'Release SemVer Tag',
        value: '2.0.0',
      },
    });
    expect(proSemverView.getByText('Release SemVer Tag')).toBeTruthy();
    proSemverView.unmount();
  });
});
