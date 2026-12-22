import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SEMANTIC_ANATOMY_SLOT_CATALOG,
  auditBlockPeerDependencies,
  buildBrowserThemePackageFiles,
  computeFiveStatePreviewMatrix,
  computeResponsiveVisibleTagCount,
  parseRemoteBlockRegistryManifest,
  satisfiesSimpleSemverRange,
  supportsInterestInvoker,
  supportsNativeBaseSelect,
} from '../v6-exports.js';
import ConfigProvider from './ConfigProvider.svelte';
import FloatButton from './FloatButton.svelte';
import SegmentedControl from './SegmentedControl.svelte';
import Switch from './ui/switch/switch.svelte';
import TagsInput from './TagsInput.svelte';
import ThemeDesignLabPanel from './ThemeDesignLabPanel.svelte';

const mounted: Array<{ instance: Record<string, unknown>; host: HTMLElement }> = [];

function mountComp<T extends Record<string, unknown>>(
  Comp: unknown,
  props: Record<string, unknown>,
): { instance: T; host: HTMLElement } {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const instance = mount(Comp as Parameters<typeof mount>[0], { target: host, props }) as T;
  mounted.push({ instance, host });
  flushSync();
  return { instance, host };
}

afterEach(() => {
  while (mounted.length > 0) {
    const item = mounted.pop();
    if (item) {
      unmount(item.instance);
      item.host.remove();
    }
  }
});

describe('Horizon-3 P1 & P2 — DesignLab 5-State Matrix, 86 Semantic Slots, Responsive Tags, & Private Block Registry', () => {
  it('renders DesignLab 5-state pseudo-state preview, 5-tier elevation strip, and exports browser @svadmin-themes/* bundles', () => {
    const matrix = computeFiveStatePreviewMatrix('#165dff', true);
    expect(matrix.states.map((s) => s.state)).toEqual([
      'default',
      'hover',
      'active',
      'focus-visible',
      'disabled',
    ]);
    expect(matrix.elevations.map((e) => e.tier)).toEqual(['bg-1', 'bg-2', 'bg-3', 'bg-4', 'bg-5']);

    const bundle = buildBrowserThemePackageFiles(
      {
        customBrandColor: '#0f766e',
        borderRadiusPx: 6,
        fontSizePx: 14,
      },
      { slug: 'ocean-ops', version: '1.2.0' },
    );
    expect(bundle.packageName).toBe('@svadmin-themes/ocean-ops');
    expect(Object.keys(bundle.files)).toEqual([
      'package.json',
      'theme.css',
      'tokens.dtcg.json',
      'figma-variables.json',
      'index.js',
      'index.d.ts',
      'README.md',
    ]);
    expect(bundle.files['theme.css']).toContain(':root {');
    expect(bundle.files['theme.css']).toContain('.dark, [data-theme="dark"] {');

    const { host } = mountComp(ThemeDesignLabPanel, {
      brandColor: '#0f766e',
      darkMode: false,
      borderRadiusPx: 6,
    });
    expect(host.querySelectorAll('[data-pseudo-state]').length).toBe(5);
    expect(host.querySelectorAll('[data-elevation-tier]').length).toBe(5);

    const packBtn = host.querySelector<HTMLButtonElement>('[data-testid="theme-pkg-browser-export"]');
    expect(packBtn).not.toBeNull();
    packBtn?.click();
    flushSync();
    const status = host.querySelector('[data-testid="designlab-pipeline-status"]');
    expect(status?.getAttribute('data-pipeline-status')).toBe('exported');
  });

  it('expands semantic anatomy registry to 86 components and applies function-form classNames/styles across newly wired components', () => {
    const registeredComponents = Object.keys(SEMANTIC_ANATOMY_SLOT_CATALOG);
    expect(registeredComponents.length).toBeGreaterThanOrEqual(86);
    expect(SEMANTIC_ANATOMY_SLOT_CATALOG['Switch']).toEqual(['root', 'thumb', 'text']);
    expect(SEMANTIC_ANATOMY_SLOT_CATALOG['SegmentedControl']).toEqual(['root', 'thumb', 'item', 'icon', 'label']);
    expect(SEMANTIC_ANATOMY_SLOT_CATALOG['TagsInput']).toEqual(['root', 'tag', 'tagRemove', 'overflow', 'input']);
    expect(SEMANTIC_ANATOMY_SLOT_CATALOG['Masonry']).toEqual(['root', 'column', 'item']);
    expect(SEMANTIC_ANATOMY_SLOT_CATALOG['FloatButton']).toEqual(['anchor', 'root', 'icon', 'text', 'badge']);
    expect(SEMANTIC_ANATOMY_SLOT_CATALOG['CopilotPanel']).toEqual(['root', 'header', 'contextBar', 'thread', 'composer']);

    const { host: swHost } = mountComp(Switch, {
      checked: true,
      checkedText: 'ON',
      classNames: ({ props }: { readonly props: Readonly<Record<string, unknown>> }) => ({
        root: props['checked'] ? 'sw-root-on' : 'sw-root-off',
        thumb: 'sw-thumb-custom',
      }),
    });
    expect(swHost.querySelector('[data-slot="switch"]')?.classList.contains('sw-root-on')).toBe(true);
    expect(swHost.querySelector('[data-slot="switch-thumb"]')?.classList.contains('sw-thumb-custom')).toBe(true);

    const { host: segHost } = mountComp(SegmentedControl, {
      options: ['Day', 'Week'],
      value: 'Day',
      classNames: { root: 'seg-root-custom', item: 'seg-item-custom' },
    });
    expect(segHost.querySelector('[data-slot="segmented-control-root"]')?.classList.contains('seg-root-custom')).toBe(true);
    expect(segHost.querySelector('[data-slot="segmented-control-item"]')?.classList.contains('seg-item-custom')).toBe(true);

    const { host: fbHost } = mountComp(FloatButton, {
      label: 'Help',
      badge: 3,
      classNames: { root: 'fb-root-custom', badge: 'fb-badge-custom' },
    });
    expect(fbHost.querySelector('[data-slot="float-button-root"]')?.classList.contains('fb-root-custom')).toBe(true);
    expect(fbHost.querySelector('[data-slot="float-button-badge"]')?.classList.contains('fb-badge-custom')).toBe(true);
    void ConfigProvider;
  });

  it('folds TagsInput dynamically under maxTagCount="responsive" based on container inline width', () => {
    const tags = ['production', 'emea-cluster', 'pci-dss', 'high-availability', 'canary-v3'];
    const narrowCalc = computeResponsiveVisibleTagCount(240, tags);
    const wideCalc = computeResponsiveVisibleTagCount(720, tags);
    expect(narrowCalc.visibleCount).toBeLessThan(wideCalc.visibleCount);
    expect(narrowCalc.overflowCount).toBeGreaterThan(0);
    expect(wideCalc.overflowCount).toBe(0);

    const { host } = mountComp(TagsInput, {
      value: tags,
      maxTagCount: 'responsive',
      responsiveContainerWidthPx: 230,
      classNames: { overflow: 'custom-overflow-pill' },
    });

    const overflowBadge = host.querySelector('[data-slot="tags-input-overflow"]');
    expect(overflowBadge).not.toBeNull();
    expect(overflowBadge?.classList.contains('custom-overflow-pill')).toBe(true);
    expect(overflowBadge?.textContent).toMatch(/^\+\d+$/u);
  });

  it('validates remote private block registry manifests, Semver ranges, peer dependencies, and Open UI feature gates', () => {
    expect(satisfiesSimpleSemverRange('0.150.2', '>=0.140.0 <0.160.0')).toBe(true);
    expect(satisfiesSimpleSemverRange('0.150.2', '^0.150.0')).toBe(true);
    expect(satisfiesSimpleSemverRange('0.149.0', '^0.150.0')).toBe(false);

    const manifest = parseRemoteBlockRegistryManifest({
      schemaVersion: 'svadmin/block-registry-v1',
      registryName: 'FinOps Private Blocks',
      blocks: [
        {
          id: 'reconciliation-cockpit',
          title: 'Settlement Reconciliation Cockpit',
          version: '1.4.0',
          category: 'dashboard',
          peerDependencies: {
            '@svadmin/ui': '>=0.148.0 <0.160.0',
            svelte: '^5.50.0',
          },
          files: [
            { path: 'src/routes/reconcile/+page.svelte', content: '<h1>Reconcile</h1>' },
          ],
        },
      ],
    });
    expect(manifest.blocks.length).toBe(1);

    const auditPass = auditBlockPeerDependencies(manifest.blocks[0]?.peerDependencies, {
      '@svadmin/ui': '0.150.2',
      svelte: '5.59.1',
    });
    expect(auditPass.compatible).toBe(true);

    const auditFail = auditBlockPeerDependencies(manifest.blocks[0]?.peerDependencies, {
      '@svadmin/ui': '0.120.0',
      svelte: '5.59.1',
    });
    expect(auditFail.compatible).toBe(false);
    expect(auditFail.missingOrMismatched[0]?.packageName).toBe('@svadmin/ui');

    // Path traversal in remote block file is rejected
    expect(() =>
      parseRemoteBlockRegistryManifest({
        schemaVersion: 'svadmin/block-registry-v1',
        registryName: 'Malicious',
        blocks: [
          {
            id: 'bad',
            title: 'Bad',
            files: [{ path: '../../etc/passwd', content: 'x' }],
          },
        ],
      }),
    ).toThrow(/Unsafe relative path/u);

    expect(typeof supportsNativeBaseSelect()).toBe('boolean');
    expect(typeof supportsInterestInvoker()).toBe('boolean');
  });
});
