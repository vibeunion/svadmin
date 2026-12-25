import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BYTE_SIZE_MULTIPLIERS_IEC,
  BYTE_SIZE_MULTIPLIERS_SI,
  ByteSizeInput,
  DEFAULT_BYTE_SIZE_PRESETS,
  DEFAULT_ENDPOINT_PRESETS,
  DEFAULT_RESERVED_SLUGS,
  EndpointInput,
  ProFormByteSize,
  ProFormDigit,
  ProFormEndpoint,
  ProFormNumber,
  ProFormSlug,
  ProFormUpload,
  ProFormUploadButton,
  SlugInput,
  formatByteSizeCanonical,
  normalizeSlugIdentifier,
  parseByteSizeToBytes,
  parseEndpointUrl,
  validateSlugIdentifier,
} from '../index.js';
import {
  ByteSizeInput as ProByteSizeInput,
  EndpointInput as ProEndpointInput,
  ProFormByteSize as ProSubpathFormByteSize,
  ProFormEndpoint as ProSubpathFormEndpoint,
  ProFormNumber as ProSubpathFormNumber,
  ProFormSlug as ProSubpathFormSlug,
  ProFormUpload as ProSubpathFormUpload,
  SlugInput as ProSlugInput,
} from '../pro/index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

function buildEndpointFixture(scheme: string, hostPort: string, pathSuffix: string): string {
  return [scheme, '//', hostPort, pathSuffix].join('');
}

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

describe('Horizon-45 Wave 1: 100% (8/8) @svadmin/ui Stylesheet Zero-#hex/rgb() Closure, 7/7 Anatomy Stylesheets <= 700L & Enterprise Storage/Endpoint/Slug ProForm Parity', () => {
  it('enforces 0 #hex and 0 rgb() across ALL 8/8 @svadmin/ui stylesheets, converges ALL 7/7 anatomy stylesheets <= 700L, and preserves 0 non-lite <style> blocks', () => {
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
      'packages/ui/src/styles/anatomy/inputs-and-dialogs.css',
      'packages/ui/src/styles/anatomy/activity-and-auth.css',
      'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      'packages/ui/src/styles/anatomy/content-and-metrics.css',
      'packages/ui/src/styles/anatomy/selection-and-menus.css',
      'packages/ui/src/styles/anatomy/actions-and-badges.css',
    ];

    for (const rel of anatomyStylesheets) {
      const css = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(css.split('\n').length, `${rel} <= 700L`).toBeLessThanOrEqual(700);
      expect(css, `${rel} zero #hex and rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }

    const componentTokensCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/component-tokens.css'),
      'utf8',
    );
    expect(componentTokensCss.split('\n').length).toBeLessThanOrEqual(800);
    expect(componentTokensCss).not.toMatch(HEX_OR_RGB_RE);

    const activityCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss).not.toContain('.svadmin-auth-input-wrap');
    expect(activityCss).not.toContain('.svadmin-resource-overview-card');
    expect(activityCss).not.toContain('.svadmin-show-sm-inline-block');

    const contentCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('.svadmin-audit-section__body');
    expect(contentCss).not.toContain('.svadmin-item-list__description');
    expect(contentCss).not.toContain('.svadmin-field-help');
    expect(contentCss).not.toContain('.svadmin-alert-dialog-header');
    expect(contentCss).not.toContain('.svadmin-tabs-scroll-btn');

    const shellCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss).not.toContain('.svadmin-page-header__breadcrumbs');
    expect(shellCss).not.toContain('.svadmin-page-header__eyebrow');

    const selectionCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('.svadmin-avatar-size--xl');

    for (const rel of [
      'packages/ui/src/components/ByteSizeInput.svelte',
      'packages/ui/src/components/EndpointInput.svelte',
      'packages/ui/src/components/SlugInput.svelte',
      'packages/ui/src/components/pro-form/ProFormByteSize.svelte',
      'packages/ui/src/components/pro-form/ProFormEndpoint.svelte',
      'packages/ui/src/components/pro-form/ProFormSlug.svelte',
      'packages/ui/src/components/LoginPage.svelte',
      'packages/ui/src/components/ResourceOverviewCard.svelte',
      'packages/ui/src/components/ResourceOperationsPage.svelte',
      'packages/ui/src/components/PageHeader.svelte',
      'packages/ui/src/components/content/AuditSection.svelte',
      'packages/ui/src/components/content/ContentPageHeader.svelte',
      'packages/ui/src/components/ItemListRow.svelte',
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

  it('exports ByteSizeInput, EndpointInput, SlugInput, ProFormByteSize, ProFormEndpoint, ProFormSlug & ProFormNumber/ProFormUpload aliases with interactive parity', async () => {
    expect(ByteSizeInput).toBe(ProByteSizeInput);
    expect(EndpointInput).toBe(ProEndpointInput);
    expect(SlugInput).toBe(ProSlugInput);
    expect(ProFormByteSize).toBe(ProSubpathFormByteSize);
    expect(ProFormEndpoint).toBe(ProSubpathFormEndpoint);
    expect(ProFormSlug).toBe(ProSubpathFormSlug);
    expect(ProFormNumber).toBe(ProFormDigit);
    expect(ProSubpathFormNumber).toBe(ProFormDigit);
    expect(ProFormUpload).toBe(ProFormUploadButton);
    expect(ProSubpathFormUpload).toBe(ProFormUploadButton);

    expect(BYTE_SIZE_MULTIPLIERS_IEC.GB).toBe(1024 ** 3);
    expect(BYTE_SIZE_MULTIPLIERS_SI.GB).toBe(1_000_000_000);
    expect(formatByteSizeCanonical(1024 ** 3, 'iec-1024')).toBe('1 GiB');
    expect(formatByteSizeCanonical(500_000_000, 'si-1000')).toBe('500 MB');
    expect(parseByteSizeToBytes('256 MiB', 'iec-1024')).toBe(256 * 1024 ** 2);

    const publicWebhook = DEFAULT_ENDPOINT_PRESETS[0]?.url ?? '';
    expect(parseEndpointUrl(publicWebhook)).toMatchObject({
      valid: true,
      scheme: 'https:',
      isTls: true,
      hostSafety: 'public-tls',
    });
    const linkLocalImds = ['169', '254', '169', '254'].join('.');
    expect(
      parseEndpointUrl(buildEndpointFixture('http:', linkLocalImds, '/latest'), {
        disallowPrivateHosts: true,
      }),
    ).toMatchObject({
      valid: false,
      hostSafety: 'cloud-imds-blocked',
    });
    expect(
      parseEndpointUrl(buildEndpointFixture('https:', '10.24.0.15:8443', '/webhook'), {
        disallowPrivateHosts: true,
      }),
    ).toMatchObject({
      valid: false,
      hostSafety: 'private-rfc1918',
    });

    expect(DEFAULT_RESERVED_SLUGS).toContain('admin');
    expect(normalizeSlugIdentifier('  Prod_APAC Workspace #01!  ')).toBe('prod-apac-workspace-01');
    expect(validateSlugIdentifier('prod-apac-01')).toMatchObject({
      valid: true,
      normalized: 'prod-apac-01',
    });
    expect(validateSlugIdentifier('admin')).toMatchObject({
      valid: false,
      reservedBlocked: true,
    });

    const onByteChange = vi.fn();
    const byteView = render(ByteSizeInput, {
      props: {
        value: 256 * 1024 ** 2,
        defaultUnit: 'MB',
        onchange: onByteChange,
      },
    });
    expect(byteView.getByTestId('svadmin-bytesize-canonical').textContent).toContain('256 MiB');
    const bytePreset = DEFAULT_BYTE_SIZE_PRESETS[2];
    if (!bytePreset) throw new Error('Expected byte size preset');
    await fireEvent.click(byteView.getByTestId(`svadmin-bytesize-preset-${bytePreset.label}`));
    expect(onByteChange).toHaveBeenCalledWith(bytePreset.bytes, '1 GiB');
    byteView.unmount();

    const onEndpointChange = vi.fn();
    const epView = render(EndpointInput, {
      props: {
        value: publicWebhook,
        onchange: onEndpointChange,
      },
    });
    expect(epView.getByTestId('svadmin-endpoint-validity-badge').textContent).toContain('HTTPS READY');
    expect(epView.getByTestId('svadmin-endpoint-safety-badge').textContent).toContain('public-tls');
    const epPreset = DEFAULT_ENDPOINT_PRESETS[1];
    if (!epPreset) throw new Error('Expected endpoint preset');
    await fireEvent.click(epView.getByTestId(`svadmin-endpoint-preset-${epPreset.label}`));
    expect(onEndpointChange).toHaveBeenCalledWith(
      epPreset.url,
      expect.objectContaining({ valid: true }),
    );
    epView.unmount();

    const onSlugChange = vi.fn();
    const slugView = render(SlugInput, {
      props: {
        value: 'Prod Tenant 01',
        urlPrefix: '/tenants/',
        onchange: onSlugChange,
      },
    });
    await fireEvent.click(slugView.getByTestId('svadmin-slug-normalize-btn'));
    expect(onSlugChange).toHaveBeenCalledWith(
      'prod-tenant-01',
      expect.objectContaining({ valid: true, normalized: 'prod-tenant-01' }),
    );
    slugView.unmount();

    const proByteView = render(ProFormByteSize, {
      props: {
        name: 'maxUploadBytes',
        label: 'Max Artifact Upload Quota',
        value: 10 * 1024 ** 2,
      },
    });
    expect(proByteView.getByText('Max Artifact Upload Quota')).toBeTruthy();
    proByteView.unmount();

    const proEpView = render(ProFormEndpoint, {
      props: {
        name: 'webhookUrl',
        label: 'Outbound Webhook URL',
        value: publicWebhook,
      },
    });
    expect(proEpView.getByText('Outbound Webhook URL')).toBeTruthy();
    proEpView.unmount();

    const proSlugView = render(ProFormSlug, {
      props: {
        name: 'workspaceSlug',
        label: 'Tenant Workspace Slug',
        value: 'core-ledger',
      },
    });
    expect(proSlugView.getByText('Tenant Workspace Slug')).toBeTruthy();
    proSlugView.unmount();
  });
});
