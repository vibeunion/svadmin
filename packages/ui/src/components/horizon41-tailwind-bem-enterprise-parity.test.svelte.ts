import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BetaSchemaForm,
  ProFormAutoComplete,
  ProFormCheckCardGroup,
  ProFormCheckboxGroup,
  ProFormPercent,
  ProFormRadioGroup,
  ProFormRangeSlider,
  SchemaForm,
  StatisticDivider,
} from '../index.js';
import {
  AuditSection,
  ProFormCheckbox,
  ProFormRadio,
  StatusPill,
} from '../pro/index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|\b(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-41 Wave 1: 650L Anatomy Custom BEM Retirement (4/7 Anatomy Files <= 800L), Bare --color-* / rgb() Zeroing & Enterprise ProForm Parity', () => {
  it('shrinks content-and-metrics.css below 800L (4/7 anatomy stylesheets <= 800L) and zeroes bare --color-* and rgb() across cleaned stylesheets', () => {
    for (const compactRel of [
      'packages/ui/src/styles/anatomy/actions-and-badges.css',
      'packages/ui/src/styles/anatomy/content-and-metrics.css',
      'packages/ui/src/styles/anatomy/activity-and-auth.css',
      'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
    ]) {
      const css = readFileSync(resolve(REPO_ROOT, compactRel), 'utf8');
      expect(css.split('\n').length, `${compactRel} <= 800L`).toBeLessThanOrEqual(800);
    }

    const contentMetricsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentMetricsCss).not.toContain('var(--color-');
    expect(contentMetricsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(contentMetricsCss).not.toContain('.svadmin-command-dialog-content');
    expect(contentMetricsCss).not.toContain('.svadmin-scroll-area');
    expect(contentMetricsCss).not.toContain('.svadmin-pagination-control');
    expect(contentMetricsCss).not.toContain('.svadmin-filter-bottom-sheet');
    expect(contentMetricsCss).not.toContain('.svadmin-chart-container__header');
    expect(contentMetricsCss).not.toContain('.svadmin-audit-notice');
    expect(contentMetricsCss).not.toContain('.svadmin-status-pill');

    const shellPanelsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellPanelsCss).not.toContain('var(--color-');
    expect(shellPanelsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(shellPanelsCss).not.toContain('.svadmin-login-shell--split');
    expect(shellPanelsCss).not.toContain('.svadmin-login-brand');
    expect(shellPanelsCss).not.toContain('.svadmin-login-carousel__');
    expect(shellPanelsCss).not.toContain('.svadmin-auth-shell--split');
    expect(shellPanelsCss).not.toContain('.svadmin-show-md-inline');
    expect(shellPanelsCss).not.toContain('.svadmin-show-md-flex');

    const selectionMenusCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionMenusCss).not.toContain('.svadmin-result__status');
    expect(selectionMenusCss).not.toContain('.svadmin-navigation-viewport');
    expect(
      readFileSync(
        resolve(REPO_ROOT, 'packages/ui/src/components/ui/navigation-menu/navigation-menu-link.svelte'),
        'utf8',
      ),
    ).toContain('focus-visible:outline-[length:var(--svadmin-focus-width)]');

    const inputsDialogsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsDialogsCss).not.toMatch(/rgba?\s*\(/u);
    expect(inputsDialogsCss).not.toContain('.svadmin-drawer-overlay');

    for (const rel of [
      'packages/ui/src/components/ui/command/command-dialog.svelte',
      'packages/ui/src/components/ui/pagination/pagination.svelte',
      'packages/ui/src/components/ui/pagination/pagination-content.svelte',
      'packages/ui/src/components/ui/pagination/pagination-ellipsis.svelte',
      'packages/ui/src/components/ui/pagination/pagination-next.svelte',
      'packages/ui/src/components/ui/pagination/pagination-previous.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-list.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-item.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-trigger.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-content.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-link.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-indicator.svelte',
      'packages/ui/src/components/ui/navigation-menu/navigation-menu-viewport.svelte',
      'packages/ui/src/components/content/AuditSection.svelte',
      'packages/ui/src/components/content/AuditContent.svelte',
      'packages/ui/src/components/content/StatusPill.svelte',
      'packages/ui/src/components/content/FilterToolbar.svelte',
      'packages/ui/src/components/content/ChartContainer.svelte',
      'packages/ui/src/components/pro-form/StepsFormIndicators.svelte',
      'packages/ui/src/components/Layout.svelte',
      'packages/ui/src/components/LoginPage.svelte',
      'packages/ui/src/components/AuthPageShell.svelte',
      'packages/ui/src/components/templates/LoginTemplate.svelte',
      'packages/ui/src/components/StatisticDivider.svelte',
      'packages/ui/src/components/pro-form/ProFormPercent.svelte',
      'packages/ui/src/components/pro-form/ProFormAutoComplete.svelte',
      'packages/ui/src/components/pro-form/ProFormRangeSlider.svelte',
      'packages/ui/src/components/pro-form/ProFormCheckCardGroup.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero hex/rgb`).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('exports SchemaForm, ProFormCheckboxGroup & ProFormRadioGroup aliases and renders StatisticDivider, migrated Audit/StatusPill, and new ProForm controls', async () => {
    expect(SchemaForm).toBe(BetaSchemaForm);
    expect(ProFormCheckboxGroup).toBe(ProFormCheckbox);
    expect(ProFormRadioGroup).toBe(ProFormRadio);

    const dividerView = render(StatisticDivider, {
      props: {
        type: 'vertical',
        dashed: true,
        ariaLabel: 'KPI Separator',
      },
    });
    const sep = dividerView.container.querySelector('[data-svadmin-component="StatisticDivider"]');
    expect(sep?.getAttribute('aria-orientation')).toBe('vertical');
    expect(sep?.className).toContain('border-dashed');
    dividerView.unmount();

    const pillView = render(StatusPill, {
      props: {
        label: 'Verified',
        tone: 'success',
      },
    });
    expect(pillView.getByText('Verified')).toBeTruthy();
    pillView.unmount();

    const auditView = render(AuditSection, {
      props: {
        eyebrow: 'COMPLIANCE',
        title: 'Zero-Style Governance',
        description: 'Pure semantic utilities verified.',
      },
    });
    expect(auditView.getByText('Zero-Style Governance')).toBeTruthy();
    auditView.unmount();

    const percentView = render(ProFormPercent, {
      props: {
        name: 'targetSlo',
        label: 'Target Availability',
        value: 99.95,
      },
    });
    expect(percentView.getByText('Target Availability')).toBeTruthy();
    percentView.unmount();

    const autoCompleteView = render(ProFormAutoComplete, {
      props: {
        name: 'regionHost',
        label: 'Gateway Endpoint',
        value: 'ap-southeast-1',
        options: ['ap-southeast-1', 'eu-central-1'],
      },
    });
    expect(autoCompleteView.getByText('Gateway Endpoint')).toBeTruthy();
    autoCompleteView.unmount();

    const rangeView = render(ProFormRangeSlider, {
      props: {
        name: 'latencyBand',
        label: 'Latency Budget (ms)',
        min: 0,
        max: 500,
        value: { min: 50, max: 250 },
      },
    });
    expect(rangeView.getByText('Latency Budget (ms)')).toBeTruthy();
    rangeView.unmount();

    const onTierChange = vi.fn();
    const checkCardView = render(ProFormCheckCardGroup, {
      props: {
        name: 'computeTier',
        label: 'Deployment Compute Tier',
        value: 'standard',
        options: [
          { value: 'standard', title: 'Standard Multi-AZ', description: 'Balanced throughput' },
          { value: 'dedicated', title: 'Dedicated Bare-Metal', description: 'Isolated tenant hardware' },
        ],
        onchange: onTierChange,
      },
    });
    expect(checkCardView.getByText('Deployment Compute Tier')).toBeTruthy();
    const secondCard = checkCardView.getByText('Dedicated Bare-Metal');
    await fireEvent.click(secondCard);
    expect(onTierChange).toHaveBeenCalledWith('dedicated');
  });
});
