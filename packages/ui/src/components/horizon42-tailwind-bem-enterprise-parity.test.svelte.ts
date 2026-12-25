import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AlertBanner,
  ProFormCode,
  ProFormDateRange,
  ProFormDateRangePicker,
  ProFormDateTimeRange,
  ProFormDateTimeRangePicker,
  ProFormInputPair,
  ProFormJson,
  ProFormPhone,
  ProFormSearchSelect,
  ProFormSelect,
  ProFormTimeRange,
  ProFormTimeRangePicker,
} from '../index.js';
import {
  AlertBanner as ProAlertBanner,
  DataPanel,
  ProFormCode as ProSubpathFormCode,
  ProFormDateRange as ProSubpathDateRange,
  ProFormInputPair as ProSubpathFormInputPair,
  ProFormJson as ProSubpathFormJson,
  ProFormPhone as ProSubpathFormPhone,
  ProFormSearchSelect as ProSubpathSearchSelect,
} from '../pro/index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-42 Wave 1: ~1,090L Anatomy Custom BEM Retirement (6/7 Anatomy Files <= 800L), 107 Bare --color-* Sweep & Enterprise ProForm Parity', () => {
  it('shrinks BOTH shell-and-panels.css and selection-and-menus.css below 800L (6/7 anatomy stylesheets <= 800L) and eliminates 107 bare --color-* lookups', () => {
    for (const compactRel of [
      'packages/ui/src/styles/anatomy/actions-and-badges.css',
      'packages/ui/src/styles/anatomy/content-and-metrics.css',
      'packages/ui/src/styles/anatomy/activity-and-auth.css',
      'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      'packages/ui/src/styles/anatomy/shell-and-panels.css',
      'packages/ui/src/styles/anatomy/selection-and-menus.css',
    ]) {
      const css = readFileSync(resolve(REPO_ROOT, compactRel), 'utf8');
      expect(css.split('\n').length, `${compactRel} <= 800L`).toBeLessThanOrEqual(800);
    }

    const shellPanelsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellPanelsCss).not.toContain('var(--color-');
    expect(shellPanelsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(shellPanelsCss).not.toContain('.svadmin-tabs-content');
    expect(shellPanelsCss).not.toContain('.svadmin-card-title');
    expect(shellPanelsCss).not.toContain('.svadmin-card-description');
    expect(shellPanelsCss).not.toContain('.svadmin-table-caption');
    expect(shellPanelsCss).not.toContain('.svadmin-breadcrumb-ellipsis');

    const selectionMenusCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    const bareColorMatches = selectionMenusCss.match(/var\(--color-/gu) ?? [];
    expect(bareColorMatches.length).toBeLessThanOrEqual(3);
    expect(selectionMenusCss).not.toContain('.svadmin-command-empty');
    expect(selectionMenusCss).not.toContain('.svadmin-dropdown-separator');
    expect(selectionMenusCss).not.toContain('.svadmin-dialog-description');

    const tagStylesSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/tag-styles.ts'),
      'utf8',
    );
    expect(tagStylesSrc).not.toContain('var(--color-');
    expect(tagStylesSrc).toContain('--svadmin-palette-');

    const badgeSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/ui/badge/badge.svelte'),
      'utf8',
    );
    expect(badgeSrc).not.toContain('var(--color-');
    expect(badgeSrc).toContain('--svadmin-palette-');

    for (const rel of [
      'packages/ui/src/components/content/DataPanel.svelte',
      'packages/ui/src/components/AppShellPage.svelte',
      'packages/ui/src/components/PageHeader.svelte',
      'packages/ui/src/components/Breadcrumbs.svelte',
      'packages/ui/src/components/content/FilterToolbar.svelte',
      'packages/ui/src/components/SidebarItem.svelte',
      'packages/ui/src/components/Popconfirm.svelte',
      'packages/ui/src/components/ui/tabs/tabs-trigger.svelte',
      'packages/ui/src/components/ui/tabs/tabs-content.svelte',
      'packages/ui/src/components/ui/separator/separator.svelte',
      'packages/ui/src/components/ui/card/card-header.svelte',
      'packages/ui/src/components/ui/card/card-content.svelte',
      'packages/ui/src/components/ui/card/card-footer.svelte',
      'packages/ui/src/components/ui/card/card-title.svelte',
      'packages/ui/src/components/ui/card/card-description.svelte',
      'packages/ui/src/components/ui/card/card-action.svelte',
      'packages/ui/src/components/ui/table/table-caption.svelte',
      'packages/ui/src/components/ui/table/table-footer.svelte',
      'packages/ui/src/components/ui/breadcrumb/breadcrumb-item.svelte',
      'packages/ui/src/components/ui/breadcrumb/breadcrumb-separator.svelte',
      'packages/ui/src/components/ui/breadcrumb/breadcrumb-ellipsis.svelte',
      'packages/ui/src/components/ui/alert-dialog/alert-dialog-description.svelte',
      'packages/ui/src/components/ui/dialog/dialog-description.svelte',
      'packages/ui/src/components/ui/sheet/sheet-description.svelte',
      'packages/ui/src/components/ui/command/command.svelte',
      'packages/ui/src/components/ui/command/command-list.svelte',
      'packages/ui/src/components/ui/command/command-group.svelte',
      'packages/ui/src/components/ui/command/command-empty.svelte',
      'packages/ui/src/components/ui/command/command-separator.svelte',
      'packages/ui/src/components/ui/dropdown-menu/dropdown-menu.svelte',
      'packages/ui/src/components/ui/dropdown-menu/dropdown-menu-separator.svelte',
      'packages/ui/src/components/ui/dropdown-menu/dropdown-menu-checkbox-item.svelte',
      'packages/ui/src/components/ui/avatar/avatar.svelte',
      'packages/ui/src/components/AlertBanner.svelte',
      'packages/ui/src/components/pro-form/ProFormPhone.svelte',
      'packages/ui/src/components/pro-form/ProFormInputPair.svelte',
      'packages/ui/src/components/pro-form/ProFormJson.svelte',
      'packages/ui/src/components/pro-form/ProFormCode.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero hex/rgb`).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('exports AlertBanner, ProFormPhone, ProFormInputPair, ProFormJson, ProFormCode & range/search aliases across @svadmin/ui and @svadmin/ui/pro', async () => {
    expect(AlertBanner).toBe(ProAlertBanner);
    expect(ProFormPhone).toBe(ProSubpathFormPhone);
    expect(ProFormInputPair).toBe(ProSubpathFormInputPair);
    expect(ProFormJson).toBe(ProSubpathFormJson);
    expect(ProFormCode).toBe(ProSubpathFormCode);
    expect(ProFormSearchSelect).toBe(ProFormSelect);
    expect(ProSubpathSearchSelect).toBe(ProFormSelect);
    expect(ProFormDateRange).toBe(ProFormDateRangePicker);
    expect(ProSubpathDateRange).toBe(ProFormDateRangePicker);
    expect(ProFormDateTimeRange).toBe(ProFormDateTimeRangePicker);
    expect(ProFormTimeRange).toBe(ProFormTimeRangePicker);

    const onAction = vi.fn();
    const onClose = vi.fn();
    const bannerView = render(AlertBanner, {
      props: {
        tone: 'warning',
        title: 'Scheduled Primary Failover Window',
        description: 'Read-only maintenance lasts 90 seconds.',
        bordered: true,
        closable: true,
        actionLabel: 'View Status',
        onAction,
        onClose,
      },
    });
    expect(bannerView.getByText('Scheduled Primary Failover Window')).toBeTruthy();
    await fireEvent.click(bannerView.getByTestId('svadmin-alert-banner-action'));
    expect(onAction).toHaveBeenCalledTimes(1);
    await fireEvent.click(bannerView.getByTestId('svadmin-alert-banner-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
    bannerView.unmount();

    const panelView = render(DataPanel, {
      props: {
        title: 'Cluster Telemetry Overview',
        description: 'Realtime regional slice',
        children: createRawSnippet(() => ({ render: () => '<span>Cluster telemetry body</span>' })),
      },
    });
    expect(panelView.getByText('Cluster Telemetry Overview')).toBeTruthy();
    panelView.unmount();

    const phoneView = render(ProFormPhone, {
      props: {
        name: 'oncallPhone',
        label: 'Primary On-Call Phone',
        defaultCountry: 'JP',
        value: '+819012345678',
      },
    });
    expect(phoneView.getByText('Primary On-Call Phone')).toBeTruthy();
    phoneView.unmount();

    const pairView = render(ProFormInputPair, {
      props: {
        name: 'portWindow',
        label: 'Ingress Port Pair',
        value: ['8080', '8443'],
      },
    });
    expect(pairView.getByText('Ingress Port Pair')).toBeTruthy();
    pairView.unmount();

    const jsonView = render(ProFormJson, {
      props: {
        name: 'routingPolicy',
        label: 'Routing Policy JSON',
        value: '{"canaryWeight":15}',
      },
    });
    expect(jsonView.getByText('Routing Policy JSON')).toBeTruthy();
    jsonView.unmount();

    const codeView = render(ProFormCode, {
      props: {
        name: 'maintenanceSql',
        label: 'Online Maintenance SQL',
        value: 'REINDEX INDEX CONCURRENTLY idx_ledger_orders;',
      },
    });
    expect(codeView.getByText('Online Maintenance SQL')).toBeTruthy();
    codeView.unmount();
  });
});
