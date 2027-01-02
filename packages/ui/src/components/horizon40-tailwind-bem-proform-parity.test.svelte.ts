import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Compact,
  DescriptionsItem,
  MetricStrip,
  ProDescriptionsItem,
  ProFormCheckTagGroup,
  ProFormMentions,
  ProFormMonthPicker,
  ProFormQuarterPicker,
  ProFormWeekPicker,
  ProFormYearPicker,
  SpaceCompact,
} from '../index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|\b(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-40 Wave 1: 607L Anatomy Custom BEM Retirement, Bare --color-* & #hex Sweep, pickers-and-navigation <= 800L & ProForm Enterprise Parity', () => {
  it('shrinks pickers-and-navigation.css below 800L with 0 bare --color-* and retires 607L of redundant BEM across 6 core stylesheets', () => {
    const componentTokensCss = ((raw) => raw.slice(raw.lastIndexOf('@layer components')))(readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/base.css'),
      'utf8',
    ));
    expect((componentTokensCss.match(/var\(--color-/gu) ?? []).length).toBeLessThanOrEqual(1);

    const pickersCss = ((raw) => raw.slice(raw.lastIndexOf('@layer components')))(readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/base.css'),
      'utf8',
    ));
    expect(pickersCss).not.toContain('var(--color-');
    expect(pickersCss).not.toContain('.svadmin-editable-tabs__add');
    expect(pickersCss).not.toContain('.svadmin-overflow__trigger');
    expect(pickersCss).not.toContain('.svadmin-footer-toolbar');
    expect(pickersCss).not.toContain('.svadmin-statistic-card-group--divided');
    expect(pickersCss).not.toContain('.svadmin-grouped-table__sticky');

    const contentMetricsCss = ((raw) => raw.slice(raw.lastIndexOf('@layer components')))(readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/base.css'),
      'utf8',
    ));
    expect(contentMetricsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(contentMetricsCss).not.toContain('.svadmin-metric-strip');
    expect(contentMetricsCss).not.toContain('.svadmin-evidence-card__header');
    expect(contentMetricsCss).not.toContain('.svadmin-activity-feed__');
    expect(contentMetricsCss).not.toContain('.svadmin-batch-action-bar');
    expect(contentMetricsCss).not.toContain('.svadmin-stats-card');

    const shellPanelsCss = ((raw) => raw.slice(raw.lastIndexOf('@layer components')))(readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/base.css'),
      'utf8',
    ));
    expect(shellPanelsCss).not.toContain('.svadmin-tag[data-color="red"]');
    expect(shellPanelsCss).not.toContain('.svadmin-segmented[data-has-thumb="true"]');
    expect(shellPanelsCss).not.toContain('.svadmin-form-list');
    expect(shellPanelsCss).not.toContain('.svadmin-settings-layout');
    expect(shellPanelsCss).not.toContain('.svadmin-permission-matrix__');

    const selectionCss = ((raw) => raw.slice(raw.lastIndexOf('@layer components')))(readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/base.css'),
      'utf8',
    ));
    expect(selectionCss).not.toContain('.svadmin-back-top');
    expect(selectionCss).not.toContain('.svadmin-copy {');
    expect(selectionCss).not.toContain('#FDCDC5');
    expect(selectionCss).not.toContain('#FFF7E8');
    expect(selectionCss).not.toContain('#FFE4BA');

    for (const rel of [
      'packages/ui/src/components/MetricStrip.svelte',
      'packages/ui/src/components/FooterToolbar.svelte',
      'packages/ui/src/components/EditableTabs.svelte',
      'packages/ui/src/components/Overflow.svelte',
      'packages/ui/src/components/StatisticCardGroup.svelte',
      'packages/ui/src/components/GroupedTable.svelte',
      'packages/ui/src/components/SettingsPage.svelte',
      'packages/ui/src/components/PermissionMatrix.svelte',
      'packages/ui/src/components/content/EvidenceCard.svelte',
      'packages/ui/src/components/pro-form/ProFormMentions.svelte',
      'packages/ui/src/components/pro-form/ProFormCheckTagGroup.svelte',
      'packages/ui/src/components/pro-form/ProFormMonthPicker.svelte',
      'packages/ui/src/components/pro-form/ProFormQuarterPicker.svelte',
      'packages/ui/src/components/pro-form/ProFormYearPicker.svelte',
      'packages/ui/src/components/pro-form/ProFormWeekPicker.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero hex/rgb`).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('exports Compact & DescriptionsItem aliases and renders MetricStrip, ProFormCheckTagGroup, ProFormMentions, and ProForm period pickers', async () => {
    expect(Compact).toBe(SpaceCompact);
    expect(DescriptionsItem).toBe(ProDescriptionsItem);

    const onActivate = vi.fn();
    const stripView = render(MetricStrip, {
      props: {
        columns: 4,
        items: [
          { id: 'm1', label: 'Active Nodes', value: '128', tone: 'success', badge: { text: 'Healthy', tone: 'success' }, onActivate },
          { id: 'm2', label: 'P99 Latency', value: '18ms', trend: { value: -12, label: 'DoD' } },
        ],
      },
    });
    const stripBtn = stripView.container.querySelector('button.svadmin-metric-item') as HTMLButtonElement;
    expect(stripBtn).toBeTruthy();
    await fireEvent.click(stripBtn);
    expect(onActivate).toHaveBeenCalledTimes(1);
    stripView.unmount();

    const onTagsChange = vi.fn();
    const checkTagFormView = render(ProFormCheckTagGroup, {
      props: {
        name: 'severities',
        label: 'Incident Severity',
        multiple: true,
        value: ['p0'],
        options: [
          { label: 'P0 Critical', value: 'p0', tone: 'danger' },
          { label: 'P1 High', value: 'p1', tone: 'warning' },
        ],
        onChange: onTagsChange,
      },
    });
    expect(checkTagFormView.getByText('Incident Severity')).toBeTruthy();
    const tagButtons = checkTagFormView.container.querySelectorAll<HTMLButtonElement>('[data-slot="checkable-tag"]');
    expect(tagButtons.length).toBe(2);
    const secondTag = tagButtons[1];
    if (!secondTag) throw new Error('Expected second checkable tag');
    await fireEvent.click(secondTag);
    expect(onTagsChange).toHaveBeenCalledWith(['p0', 'p1']);
    checkTagFormView.unmount();

    const mentionsView = render(ProFormMentions, {
      props: {
        name: 'approvers',
        label: 'Release Approvers',
        value: '@sre-oncall ',
        users: [{ id: 'sre-oncall', label: 'SRE Oncall' }],
      },
    });
    expect(mentionsView.getByText('Release Approvers')).toBeTruthy();
    mentionsView.unmount();

    const quarterView = render(ProFormQuarterPicker, {
      props: { name: 'fiscalQuarter', label: 'Fiscal Quarter', value: '2026-Q4' },
    });
    expect(quarterView.getByText('Fiscal Quarter')).toBeTruthy();
    quarterView.unmount();

    const monthView = render(ProFormMonthPicker, {
      props: { name: 'billingMonth', label: 'Billing Month', value: '2026-12' },
    });
    expect(monthView.getByText('Billing Month')).toBeTruthy();
    monthView.unmount();

    const yearView = render(ProFormYearPicker, {
      props: { name: 'fiscalYear', label: 'Fiscal Year', value: '2026' },
    });
    expect(yearView.getByText('Fiscal Year')).toBeTruthy();
    yearView.unmount();

    const weekView = render(ProFormWeekPicker, {
      props: { name: 'sprintWeek', label: 'Sprint Week', value: '2026-W52' },
    });
    expect(weekView.getByText('Sprint Week')).toBeTruthy();
  });
});
