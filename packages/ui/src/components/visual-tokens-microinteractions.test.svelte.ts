import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { Input } from './ui/input/index.js';
import { Select } from './ui/select/index.js';
import { Textarea } from './ui/textarea/index.js';
import ConfigProvider from './ConfigProvider.svelte';
import EmptyState from './EmptyState.svelte';
import Result from './Result.svelte';
import AutoTable from './AutoTable.svelte';
import QueryFilter from './QueryFilter.svelte';
import FileUpload from './FileUpload.svelte';
import NotificationHost from './NotificationHost.svelte';
import LoginTemplate from './templates/LoginTemplate.svelte';
import { createFormController, useWatch } from './form-context.svelte.js';
import { COMPONENT_TOKEN_REGISTRY, normalizeComponentTokenVar } from '../component-tokens.js';
import { notification } from '../notifications.svelte.js';
import { resetUiPreferences, uiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';
import { exportUiPreferencesSnapshot, importUiPreferencesSnapshot } from '../ui-preferences-snapshot.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const stylesDir = join(currentDir, '..', 'styles');

function readStylesBundle(): string {
  return [
    readFileSync(join(stylesDir, 'tokens.css'), 'utf8'),
    readFileSync(join(stylesDir, 'base.css'), 'utf8'),
    readFileSync(join(stylesDir, '..', 'recipes.ts'), 'utf8'),
    readFileSync(join(stylesDir, '..', 'component-token-classes.ts'), 'utf8'),
    readFileSync(join(stylesDir, '..', '..', '..', 'ui-enterprise', 'styles', 'enterprise-components.css'), 'utf8'),
  ].join('\n');
}
function textSnippet(text: string) {
  return createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));
}

describe('visual parity, component tokens, illustrations, and Form useWatch', () => {
  afterEach(() => {
    cleanup();
    resetUiPreferences();
  });

  it('keeps form controls free of forced outlined variant by default so filled surface rules apply', () => {
    const inputView = render(Input, { props: { value: 'hello', 'aria-label': 'Name' } });
    const inputEl = inputView.container.querySelector<HTMLInputElement>('[data-slot="input"]');
    expect(inputEl).not.toBeNull();
    expect(inputEl?.getAttribute('data-variant')).toBeNull();

    const textareaView = render(Textarea, { props: { value: 'notes', 'aria-label': 'Notes' } });
    const textareaEl = textareaView.container.querySelector<HTMLTextAreaElement>('[data-slot="textarea"]');
    expect(textareaEl?.getAttribute('data-variant')).toBeNull();

    const selectView = render(Select, { props: { 'aria-label': 'Role' } });
    const selectEl = selectView.container.querySelector<HTMLSelectElement>('[data-slot="select"]');
    expect(selectEl?.getAttribute('data-variant')).toBeNull();

    const outlinedView = render(Input, { props: { variant: 'outlined', 'aria-label': 'Outlined' } });
    expect(outlinedView.container.querySelector('[data-slot="input"]')?.getAttribute('data-variant')).toBe('outlined');
  });

  it('derives semantic color scales, applies compact algorithm scaling, and normalizes camelCase component tokens', () => {
    const view = render(ConfigProvider, {
      props: {
        themeConfig: {
          algorithm: 'compact',
          token: {
            colorSuccess: '#10B981',
            colorWarning: '#F59E0B',
            colorError: '#EF4444',
            colorInfo: '#0EA5E9',
          },
          components: {
            Table: { headerBg: 'var(--muted)', rowHoverBg: 'var(--accent)', cellFontSize: '14px' },
            Button: { radius: '4px', paddingInline: '16px' },
            Tabs: { inkBarColor: 'var(--primary)' },
          },
        },
        children: textSnippet('Scoped'),
      },
    });
    const scope = view.container.querySelector<HTMLElement>('.svadmin-config-provider');
    const style = scope?.getAttribute('style') ?? '';

    expect(scope?.style.getPropertyValue('--svadmin-control-h').trim()).toBe('1.75rem');
    expect(scope?.style.getPropertyValue('--svadmin-row-h').trim()).toBe('2rem');
    expect(scope?.style.getPropertyValue('--svadmin-text-body').trim()).toBe('0.8125rem');

    for (const prefix of ['success', 'warning', 'danger', 'info']) {
      expect(style).toContain(`--${prefix}-1:`);
      expect(style).toContain(`--${prefix}-10:`);
      expect(style).toContain(`--${prefix}-light-1:`);
      expect(style).toContain(`--color-${prefix}-6:`);
    }

    expect(scope?.style.getPropertyValue('--svadmin-table-header-bg').trim()).toBe('var(--muted)');
    expect(scope?.style.getPropertyValue('--svadmin-table-row-hover-bg').trim()).toBe('var(--accent)');
    expect(scope?.style.getPropertyValue('--svadmin-table-cell-font-size').trim()).toBe('14px');
    expect(scope?.style.getPropertyValue('--svadmin-button-radius').trim()).toBe('4px');
    expect(scope?.style.getPropertyValue('--svadmin-button-padding-inline').trim()).toBe('16px');
    expect(scope?.style.getPropertyValue('--svadmin-tabs-ink-bar-color').trim()).toBe('var(--primary)');
  });

  it('verifies every registered Component Token CSS variable is genuinely consumed in stylesheets', () => {
    const css = readStylesBundle();
    const tokensCss = readFileSync(join(stylesDir, 'tokens.css'), 'utf8');
    const tokensAliasSlice = tokensCss.slice(tokensCss.indexOf('--color-text-1:'));
    const baseCss = readFileSync(join(stylesDir, 'base.css'), 'utf8');
    const baseComponentsSlice = baseCss.slice(baseCss.indexOf('@layer components'));
    const componentTokenClassesTs = readFileSync(join(stylesDir, '..', 'component-token-classes.ts'), 'utf8');
    const groups = new Set(COMPONENT_TOKEN_REGISTRY.map((spec) => spec.component));
    const newlyAddedGroups = new Set([
      'Alert',
      'Badge',
      'Switch',
      'Slider',
      'Progress',
      'Popover',
      'Dropdown',
      'Upload',
      'Notification',
      'Descriptions',
      'Avatar',
      'Breadcrumb',
      'Rate',
      'Statistic',
      'Skeleton',
      'ProTable',
      'ProForm',
      'ProCard',
      'PageContainer',
      'ApprovalCenter',
      'KanbanBoard',
      'GanttChart',
      'PivotTable',
      'Surface',
      'Splitter',
      'Tour',
      'Watermark',
    ]);
    expect(groups.size).toBe(47);
    expect(COMPONENT_TOKEN_REGISTRY.length).toBe(184);
    expect(tokensAliasSlice).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(baseComponentsSlice).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    for (const spec of COMPONENT_TOKEN_REGISTRY) {
      expect(normalizeComponentTokenVar(spec.component, spec.token)).toBe(spec.cssVar);
      expect(css).toContain(`var(${spec.cssVar}`);
      if (newlyAddedGroups.has(spec.component)) {
        expect(componentTokenClassesTs).toContain(`var(${spec.cssVar}`);
      }
    }
    expect(readFileSync(join(currentDir, 'SidebarItem.svelte'), 'utf8')).toContain(
      'in-data-[svadmin-navigation-theme=dark-sider]:bg-[color-mix(in_srgb,var(--primary)_24%,var(--svadmin-menu-dark-bg))]',
    );
    expect(css).toContain('[data-svadmin-surface-style="carded"]');
    expect(readFileSync(join(currentDir, 'AutoTableDesktopView.svelte'), 'utf8')).toContain(
      'rtl:data-[scroll-start=true]:[&_[data-sticky-edge=left]]:shadow-',
    );

    const mediumGroupView = render(ConfigProvider, {
      props: {
        themeConfig: {
          components: {
            Alert: { radius: '6px', infoBg: 'var(--accent)' },
            Badge: { radius: '999px', height: '1.375rem' },
            Switch: { checkedBg: 'var(--success)', uncheckedBg: 'var(--muted)' },
            Slider: { trackBg: 'var(--primary)', thumbSize: '16px' },
            Progress: { height: '6px', fillBg: 'var(--success)' },
            Popover: { radius: '8px' },
            Dropdown: { radius: '8px', itemHoverBg: 'var(--accent)' },
            Upload: { radius: '6px', dropzoneBg: 'var(--card)' },
            Notification: { width: '360px', radius: '10px' },
            Descriptions: { labelColor: 'var(--foreground)', headerBg: 'var(--muted)' },
            Avatar: { size: '2.75rem', squareRadius: '6px' },
            Breadcrumb: { linkHoverColor: 'var(--primary)' },
            Rate: { starSize: '28px', starGap: '4px' },
            Statistic: { valueFontSize: '1.75rem' },
            Skeleton: { radius: '4px' },
          },
        },
        children: textSnippet('MediumTokens'),
      },
    });
    const scope = mediumGroupView.container.querySelector<HTMLElement>('.svadmin-config-provider');
    expect(scope?.style.getPropertyValue('--svadmin-alert-radius').trim()).toBe('6px');
    expect(scope?.style.getPropertyValue('--svadmin-badge-height').trim()).toBe('1.375rem');
    expect(scope?.style.getPropertyValue('--svadmin-switch-checked-bg').trim()).toBe('var(--success)');
    expect(scope?.style.getPropertyValue('--svadmin-slider-thumb-size').trim()).toBe('16px');
    expect(scope?.style.getPropertyValue('--svadmin-progress-height').trim()).toBe('6px');
    expect(scope?.style.getPropertyValue('--svadmin-popover-radius').trim()).toBe('8px');
    expect(scope?.style.getPropertyValue('--svadmin-dropdown-item-hover-bg').trim()).toBe('var(--accent)');
    expect(scope?.style.getPropertyValue('--svadmin-upload-dropzone-bg').trim()).toBe('var(--card)');
    expect(scope?.style.getPropertyValue('--svadmin-notification-width').trim()).toBe('360px');
    expect(scope?.style.getPropertyValue('--svadmin-descriptions-header-bg').trim()).toBe('var(--muted)');
    expect(scope?.style.getPropertyValue('--svadmin-avatar-size').trim()).toBe('2.75rem');
    expect(scope?.style.getPropertyValue('--svadmin-breadcrumb-link-hover-color').trim()).toBe('var(--primary)');
    expect(scope?.style.getPropertyValue('--svadmin-rate-star-size').trim()).toBe('28px');
    expect(scope?.style.getPropertyValue('--svadmin-statistic-value-font-size').trim()).toBe('1.75rem');
    expect(scope?.style.getPropertyValue('--svadmin-skeleton-radius').trim()).toBe('4px');
  });

  it('renders theme-aware SVG illustrations in EmptyState and Result 403/404/500', () => {
    const emptyDefault = render(EmptyState, { props: { title: 'No data' } });
    expect(emptyDefault.container.querySelector('[data-svadmin-illustration="empty"]')).not.toBeNull();

    const emptySearch = render(EmptyState, { props: { title: 'No match', illustration: 'search' } });
    expect(emptySearch.container.querySelector('[data-svadmin-illustration="search"]')).not.toBeNull();

    const emptySimple = render(EmptyState, { props: { title: 'Simple', illustration: 'simple' } });
    expect(emptySimple.container.querySelector('[data-svadmin-illustration]')).toBeNull();

    for (const status of ['403', '404', '500'] as const) {
      const resView = render(Result, { props: { status } });
      expect(resView.container.querySelector(`[data-svadmin-illustration="${status}"]`)).not.toBeNull();
    }
  });

  it('reactively tracks nested field paths and selectors via useWatch', () => {
    const form = createFormController({ user: { name: 'Alice' }, price: 10, qty: 2 });
    const watchedName = useWatch<string>(['user', 'name'], form);
    const watchedTotal = useWatch<number>((vals) => Number(vals['price'] ?? 0) * Number(vals['qty'] ?? 0), form);

    expect(watchedName.current).toBe('Alice');
    expect(watchedTotal.current).toBe(20);

    form.setFieldValue(['user', 'name'], 'Bob');
    form.setFieldsValue({ price: 15, qty: 3 });

    expect(watchedName.current).toBe('Bob');
    expect(watchedTotal.current).toBe(45);
  });

  it('supports orthogonal AutoTable composition: tree children + column pinning + summary + selection', async () => {
    const view = render(AutoTable, {
      props: {
        resourceName: 'departments',
        syncWithLocation: false,
        selectable: true,
        childrenColumnName: 'children',
        defaultExpandAllRows: true,
        defaultColumnPinning: { left: ['name'], right: [] },
        fieldDefs: [
          { key: 'name', label: 'Department', type: 'text' },
          { key: 'headcount', label: 'Headcount', type: 'number' },
        ],
        summaryColumns: [
          {
            key: 'headcount',
            render: (rows) => String(rows.reduce((sum, r) => sum + Number(r['headcount'] ?? 0), 0)),
          },
        ],
        dataSource: [
          {
            id: 'd1',
            name: 'Engineering',
            headcount: 20,
            children: [{ id: 'd1-1', name: 'Frontend', headcount: 8 }],
          },
          { id: 'd2', name: 'Design', headcount: 6 },
        ],
      },
    });
    await tick();

    expect(view.container.textContent).toContain('Engineering');
    expect(view.container.textContent).toContain('Frontend');
    expect(view.container.textContent).toContain('Design');
    expect(view.container.querySelector('[data-sticky-edge="left"]')).not.toBeNull();
    expect(view.container.querySelector('tfoot')).not.toBeNull();
  });

  it('persists and round-trips surfaceStyle="carded" in uiPreferences snapshots', () => {
    updateUiPreferences({ surfaceStyle: 'carded', navigation: 'mix', contentWidth: 'fluid' });
    expect(uiPreferences.surfaceStyle).toBe('carded');
    expect(document.documentElement.dataset['svadminSurfaceStyle']).toBe('carded');

    const snapshot = exportUiPreferencesSnapshot('json');
    resetUiPreferences();
    expect(uiPreferences.surfaceStyle).toBe('flat');

    const res = importUiPreferencesSnapshot(snapshot);
    expect(res.ok).toBe(true);
    expect(uiPreferences.surfaceStyle).toBe('carded');
    expect(document.documentElement.dataset['svadminSurfaceStyle']).toBe('carded');
  });

  it('renders QueryFilter with Button primitives and vertical-split layout', () => {
    const view = render(QueryFilter, {
      props: { actionsLayout: 'vertical-split', cols: 3 },
    });
    const formEl = view.container.querySelector('[data-svadmin-component="QueryFilter"]');
    expect(formEl?.getAttribute('data-actions-layout')).toBe('vertical-split');
    expect(formEl?.querySelector('button.svadmin-btn-search[data-slot="button"]')).not.toBeNull();
    expect(formEl?.querySelector('button.svadmin-btn-reset[data-slot="button"]')?.getAttribute('data-variant')).toBe(
      'secondary',
    );
  });

  it('renders LoginTemplate dark-carousel hero and FileUpload picture-circle tile', () => {
    const loginView = render(LoginTemplate, {
      props: { layout: 'split', heroTheme: 'dark-carousel' },
    });
    expect(loginView.container.querySelector('[data-svadmin-login-carousel]')).not.toBeNull();
    expect(loginView.container.querySelector('[data-hero-theme="dark-carousel"]')).not.toBeNull();

    const uploadView = render(FileUpload, {
      props: { listType: 'picture-circle', maxFiles: 1 },
    });
    expect(uploadView.container.querySelector('.svadmin-upload--picture-circle')).not.toBeNull();
    expect(uploadView.container.querySelector('[data-svadmin-upload-picture-trigger]')?.className).toContain(
      'rounded-full',
    );
  });

  it('supports Notification showProgress bar, stack threshold collapse, and ProForm-compatible useWatch', async () => {
    notification.clear();
    notification.config({ stack: { threshold: 2 }, showProgress: true });
    const hostView = render(NotificationHost);
    notification.info('First', 'Body 1', { duration: 4000 });
    notification.success('Second', 'Body 2', { duration: 4000 });
    notification.warning('Third', 'Body 3', { duration: 4000 });
    await tick();

    const host = hostView.container.querySelector('[data-placement="top-right"]');
    expect(host?.getAttribute('data-stacked')).toBe('true');
    expect(hostView.container.querySelectorAll('[data-svadmin-notification-progress]').length).toBe(3);
    notification.clear();
    notification.config({ stack: false, showProgress: false });

    const proFormLike = { getFieldsValue: () => ({ filter: { status: 'active' } }) };
    const watched = useWatch<string>(['filter', 'status'], proFormLike);
    expect(watched.current).toBe('active');
  });
});
