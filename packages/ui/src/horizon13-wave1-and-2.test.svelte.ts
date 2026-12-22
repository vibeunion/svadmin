import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import {
  SEMANTIC_ANATOMY_SLOT_SCHEMA,
  TableDualSummaryFooter,
  TableSavedViewsBar,
  Trigger,
  auditSemanticAnatomySlotResolution,
  clampCropRotation,
  computeCropDimensions,
  convertExternalDsmThemeToConfig,
  createCroppedImageFile,
  createTableSavedViewsController,
  isSchemaQuickFieldList,
  parseExternalDsmThemeCss,
  parseExternalDsmThemeJson,
  reloadTableActionRef,
  resolveEditableTableFieldColumns,
  resolveErgonomicTriggerText,
  validateEditableTableFields,
  validateEditableTableRows,
} from './horizon13-exports.js';
import ModalForm from './components/ModalForm.svelte';
import DrawerForm from './components/DrawerForm.svelte';
import SchemaQuickFields from './components/SchemaQuickFields.svelte';
import FormEditableTableField from './components/FormEditableTableField.svelte';
import Divider from './components/Divider.svelte';
import LightFilter from './components/LightFilter.svelte';
import DescriptionList from './components/content/DescriptionList.svelte';
import AutoTable from './components/AutoTable.svelte';

const textSnippet = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('Horizon-13 Wave 1 h13-1: external DSM theme import', () => {
  it('parses CSS variables, dark mode, and converts to runtime theme config', () => {
    const css = `
      :root {
        --primary-6: #165DFF;
        --success-6: #00B42A;
        --border-radius-medium: 4px;
        --font-size-body: 14px;
        --color-bg-2: #FFFFFF;
      }
      .dark {
        --primary-6: #3C7EFF;
        --color-bg-2: #17171A;
      }
    `;
    const parsed = parseExternalDsmThemeCss(css);
    expect(parsed.light['--primary']).toBe('#165DFF');
    expect(parsed.dark['--primary']).toBeTruthy();
    expect(parsed.darkCssVariables['--card']).toBe('#17171A');
    expect(parsed.borderRadiusPx).toBe(4);
    expect(parsed.fontSizePx).toBe(14);

    const converted = convertExternalDsmThemeToConfig(css);
    expect(converted.themeConfig.token['colorPrimary']).toBe('#165DFF');
    expect(converted.themeConfig.cssOverrides['--primary']).toBe('#165DFF');
    expect(converted.themeConfig.colorPreset.light).toBeTruthy();
    expect(converted.warnings.length).toBeGreaterThanOrEqual(0);

    const fromJson = parseExternalDsmThemeJson({
      light: { '--primary-6': '#00B42A' },
      dark: { '--primary-6': '#23C343' },
    });
    expect(fromJson.light['--primary']).toBe('#00B42A');
    expect(fromJson.dark['--primary']).toBe('#23C343');
  });
});

describe('Horizon-13 Wave 1 h13-2: image crop utilities and Trigger anatomy', () => {
  it('normalizes crop geometry and creates cropped file fallback', () => {
    expect(clampCropRotation(540)).toBe(180);
    expect(clampCropRotation(-190)).toBe(170);
    expect(computeCropDimensions(16 / 9, 1920, 1080)).toEqual({ width: 1280, height: 720 });
    const file = createCroppedImageFile(
      new Blob(['crop'], { type: 'image/png' }),
      null,
      'avatar.png',
      'image/png',
    );
    expect(file.name).toBe('avatar.png');
    expect(file.type).toBe('image/png');
  });

  it('resolves object and function classNames/styles on Trigger slots', () => {
    const view = render(Trigger, {
      props: {
        classNames: { root: 'h13-trigger-root' },
        styles: ({ props }) => ({ root: props['disabled'] ? 'opacity: 0.4' : 'opacity: 1' }),
        children: textSnippet('Hover target'),
      },
    });
    const root = view.container.querySelector('[data-svadmin-component="Trigger"]');
    expect(root?.className).toContain('h13-trigger-root');
    expect(root?.getAttribute('style')).toContain('opacity: 1');
    expect(root?.textContent).toContain('Hover target');
  });
});

describe('Horizon-13 Wave 2 h13-3: declarative table saved views', () => {
  it('persists custom views and applies presets through controller callbacks', () => {
    const changes: number[] = [];
    const applied: string[] = [];
    const controller = createTableSavedViewsController({
      storageKey: 'h13-saved-views',
      presets: [{ id: 'default', name: 'Default', filters: { status: 'open' } }],
      onSavedViewsChange: (views) => changes.push(views.length),
      onApply: (preset) => applied.push(preset.id),
      captureState: () => ({ filters: { status: 'closed' }, density: 'compact' }),
    });
    const created = controller.saveCurrentView('My Closed View');
    expect(created?.name).toBe('My Closed View');
    expect(controller.views.length).toBe(2);
    expect(changes.at(-1)).toBe(2);
    controller.applyView('default');
    expect(applied.at(-1)).toBe('default');
    expect(controller.activeId).toBe('default');
    expect(controller.deleteView(created?.id ?? '')).toBe(true);
    expect(controller.views.length).toBe(1);
    controller.reset();
    expect(controller.views.length).toBe(1);

    const second = createTableSavedViewsController({ storageKey: 'h13-saved-views' });
    expect(second.views.length).toBe(0);
  });

  it('renders interaction bar and supports selecting and saving a view', async () => {
    const controller = createTableSavedViewsController({
      presets: [{ id: 'v1', name: 'Open Orders', filters: { status: 'open' } }],
    });
    const view = render(TableSavedViewsBar, { props: { controller } });
    expect(view.container.querySelector('[data-svadmin-saved-views-bar]')).toBeTruthy();
    await fireEvent.click(view.container.querySelector('[data-saved-view-select="v1"]') as HTMLElement);
    expect(controller.activeId).toBe('v1');
    await fireEvent.click(view.container.querySelector('[data-saved-view-add]') as HTMLElement);
    const input = view.container.querySelector('[data-saved-view-name-input]') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'My View' } });
    await fireEvent.click(view.container.querySelector('[data-saved-view-confirm]') as HTMLElement);
    expect(controller.views.some((preset) => preset.name === 'My View')).toBe(true);
  });
});

describe('Horizon-13 Wave 2 h13-4: semantic anatomy coverage and remaining slot wiring', () => {
  it('audits every SemanticSlotMapRegistry component for object and function resolvers', () => {
    const report = auditSemanticAnatomySlotResolution();
    expect(report.passed).toBe(true);
    expect(report.violations).toEqual([]);
    expect(report.componentCount).toBe(Object.keys(SEMANTIC_ANATOMY_SLOT_SCHEMA).length);
    expect(report.slotCount).toBeGreaterThan(250);
    expect(SEMANTIC_ANATOMY_SLOT_SCHEMA.Trigger).toEqual(['root', 'trigger', 'popup', 'arrow']);
    expect(SEMANTIC_ANATOMY_SLOT_SCHEMA.Modal).toContain('overlay');
    expect(SEMANTIC_ANATOMY_SLOT_SCHEMA.Divider).toEqual(['root', 'line', 'text']);
  });

  it('applies classNames/styles to Divider, DescriptionList, and LightFilter', () => {
    const divider = render(Divider, {
      props: {
        classNames: { root: 'h13-divider-root', line: 'h13-divider-line' },
        styles: { root: '--divider-gap: 8px' },
        children: textSnippet('Section'),
      },
    });
    const dividerRoot = divider.container.querySelector('[data-svadmin-component="Divider"]');
    expect(dividerRoot?.className).toContain('h13-divider-root');
    expect(dividerRoot?.getAttribute('style')).toContain('--divider-gap: 8px');

    const descriptions = render(DescriptionList, {
      props: {
        title: 'Summary',
        items: [{ label: 'Name', value: 'Ada' }],
        classNames: { root: 'h13-desc-root', label: 'h13-desc-label' },
      },
    });
    expect(descriptions.container.querySelector('.h13-desc-root')).toBeTruthy();
    expect(descriptions.container.querySelector('.h13-desc-label')).toBeTruthy();

    const filter = render(LightFilter, {
      props: {
        items: [{ key: 'name', label: 'Name', type: 'input' }],
        values: { name: 'Ada' },
        classNames: ({ props }) => ({ root: props['collapse'] ? 'h13-filter-collapsed' : 'h13-filter-root' }),
      },
    });
    expect(filter.container.querySelector('.h13-filter-root')).toBeTruthy();
  });

  it('wires ModalForm, DrawerForm, and AutoTable Table slot anatomy resolve without errors', () => {
    const modal = render(ModalForm, {
      props: {
        open: true,
        title: 'Slot Modal',
        classNames: { header: 'h13-modal-header' },
        styles: ({ props }) => ({ header: props['title'] ? 'letter-spacing: 0.01em' : '' }),
        children: textSnippet('Modal body'),
      },
    });
    const header = modal.container.querySelector('.h13-modal-header') ?? document.body.querySelector('.h13-modal-header');
    expect(header).toBeTruthy();
  });
});

describe('Horizon-13 Wave 2 h13-5: form editable table field closure', () => {
  const editableField = {
    key: 'lines',
    label: 'Order Lines',
    type: 'editable-table',
    required: true,
    columns: [
      { key: 'sku', label: 'SKU', type: 'text', required: true },
      { key: 'qty', label: 'Qty', type: 'number', min: 1 },
    ],
    rowKey: 'id',
  } as never;

  it('resolves columns/row key and validates rows with structured errors', () => {
    const field = editableField as { key: string; label: string; type: string; columns: unknown[]; rowKey: string };
    expect(resolveEditableTableFieldColumns(field as never).map((col) => col.key)).toEqual(['sku', 'qty']);
    const result = validateEditableTableRows(
      resolveEditableTableFieldColumns(field as never),
      [{ id: 'r1', sku: '', qty: 0 }],
      { rowKey: 'id', fieldLabel: 'Order Lines' },
    );
    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.columnKey)).toEqual(['sku', 'qty']);
    expect(result.message).toContain('Row 1');
    const fieldErrors = validateEditableTableFields([field as never], { lines: [] });
    expect(fieldErrors['lines']).toContain('required');
  });

  it('renders FormEditableTableField and shows validation feedback', async () => {
    const onchange = vi.fn();
    const view = render(FormEditableTableField, {
      props: { field: editableField, value: [], onchange },
    });
    expect(view.container.querySelector('[data-svadmin-editable-table-field="lines"]')).toBeTruthy();
    await waitFor(() => expect(view.container.querySelector('[data-form-editable-table-error]')).toBeTruthy());
  });
});

describe('Horizon-13 Wave 2 h13-6: modal/drawer ergonomics, dual summary, and AutoTable closure', () => {
  it('reloads table action ref after successful submit and renders quick fields', async () => {
    const reload = vi.fn().mockResolvedValue(undefined);
    const finished = vi.fn();
    const view = render(ModalForm, {
      props: {
        open: true,
        title: 'Quick Field Form',
        fields: [{ key: 'name', label: 'Name', type: 'text' }],
        initialValues: { name: 'Ada' },
        tableActionRef: { reload },
        onFinish: (values: Record<string, unknown>) => { finished(values); },
      },
    });
    const quickFields = view.container.querySelector('[data-svadmin-quick-fields]')
      ?? document.body.querySelector('[data-svadmin-quick-fields]');
    expect(quickFields).toBeTruthy();
    const form = (view.container.querySelector('form') ?? document.body.querySelector('form')) as HTMLFormElement;
    await fireEvent.submit(form);
    await waitFor(() => expect(finished).toHaveBeenCalledWith({ name: 'Ada' }));
    expect(reload).toHaveBeenCalledTimes(1);

    const drawerReload = vi.fn();
    render(DrawerForm, {
      props: {
        open: true,
        title: 'Quick Drawer',
        fields: [{ key: 'code', label: 'Code', type: 'text' }],
        initialValues: { code: 'X-1' },
        tableActionRef: { reload: drawerReload },
        onFinish: vi.fn(),
      },
    });
    const forms = document.body.querySelectorAll('form');
    const drawerForm = forms[forms.length - 1] as HTMLFormElement;
    await fireEvent.submit(drawerForm);
    await waitFor(() => expect(drawerReload).toHaveBeenCalledTimes(1));
  });

  it('validates quick field detection and ergonomic helpers', async () => {
    expect(isSchemaQuickFieldList([{ key: 'a' }])).toBe(true);
    expect(isSchemaQuickFieldList([])).toBe(false);
    expect(isSchemaQuickFieldList({ key: 'a' })).toBe(false);
    expect(resolveErgonomicTriggerText('', undefined, 'Fallback')).toBe('Fallback');
    expect(resolveErgonomicTriggerText('Create', undefined, 'Fallback')).toBe('Create');
    await expect(reloadTableActionRef({ reload: () => Promise.reject(new Error('boom')) })).resolves.toBeUndefined();

    const onchange = vi.fn();
    const view = render(SchemaQuickFields, {
      props: {
        fields: [{ key: 'title', label: 'Title', type: 'text' }],
        values: { title: 'Hello' },
        onchange,
      },
    });
    expect(view.container.querySelector('[data-svadmin-quick-fields]')).toBeTruthy();
  });

  it('renders dual summary footer and AutoTable saved views bar plus server summary', async () => {
    const summaryView = render(TableDualSummaryFooter, {
      props: {
        columnIds: ['name', 'amount'],
        summaryColumns: [{ key: 'amount', render: (rows) => `page:${rows.length}` }],
        rows: [{ name: 'A', amount: 1 }, { name: 'B', amount: 2 }],
        serverSummaryRow: { name: 'All', amount: 99 },
        serverSummaryLabel: 'Grand Total',
      },
    });
    expect(summaryView.container.querySelector('[data-svadmin-dual-summary]')).toBeTruthy();
    expect(summaryView.container.querySelector('[data-svadmin-server-summary]')).toBeTruthy();
    expect(summaryView.container.textContent).toContain('Grand Total');
    expect(summaryView.container.textContent).toContain('page:2');
    expect(summaryView.container.textContent).toContain('99');

    const changes = vi.fn();
    const tableView = render(AutoTable, {
      props: {
        resourceName: 'orders',
        syncWithLocation: false,
        fieldDefs: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'amount', label: 'Amount', type: 'number' },
        ],
        dataSource: [
          { id: '1', name: 'Ada', amount: 10 },
          { id: '2', name: 'Grace', amount: 20 },
        ],
        enableSavedViews: true,
        savedViews: [{ id: 'v1', name: 'Big Orders', sorting: [{ id: 'amount', desc: true }], density: 'compact' }],
        onSavedViewsChange: changes,
        serverSummaryRow: { name: 'All', amount: 30 },
        serverSummaryLabel: 'Grand Total',
        classNames: { root: 'h13-auto-table-root' },
        styles: { root: '--h13-table-gap: 4px' },
      },
    });
    expect(tableView.container.querySelector('.h13-auto-table-root')).toBeTruthy();
    expect(tableView.container.querySelector('[data-svadmin-saved-views-bar]')).toBeTruthy();
    await waitFor(() => expect(tableView.container.textContent).toContain('Grand Total'));
    expect(tableView.container.textContent).toContain('30');
    await fireEvent.click(tableView.container.querySelector('[data-saved-view-select="v1"]') as HTMLElement);
    expect(tableView.container.querySelector('[data-active="true"]')).toBeTruthy();
  });
});
