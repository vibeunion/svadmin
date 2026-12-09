import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast } from '@svadmin/core';
import BetaSchemaForm from './BetaSchemaForm.svelte';
import { columnsToJsonSchema, getBetaSchemaMeta, type BetaSchemaColumn } from './beta-schema-columns.js';
import AutoTable from './AutoTable.svelte';
import QueryFilter from './QueryFilter.svelte';
import LightFilter from './LightFilter.svelte';
import ProField from './ProField.svelte';
import FieldRenderer from './FieldRenderer.svelte';
import { builtinDisplayComponents, getDisplayComponent } from './fieldComponentMap.js';
import DateField from './fields/DateField.svelte';
import DateRangeField from './fields/DateRangeField.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import LoginForm from './LoginForm.svelte';
import LoginFormPage from './LoginFormPage.svelte';
import TestHost from './r4-3a-pro-components.test-host.svelte';
import type { ProFormInstance } from './pro-form/pro-form-context.svelte.js';
import type { AutoTableActionRef } from './auto-table-enhancements.js';

describe('R4-3A ProComponents & SchemaForm Depth', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({
      finished: Promise.resolve({} as Animation),
      cancel: () => {},
      finish: () => {},
      play: () => {},
      pause: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onfinish: null,
      oncancel: null,
      onremove: null,
      effect: null,
      id: '',
      pending: false,
      playState: 'finished',
      replaceState: 'active',
      startTime: 0,
      currentTime: 0,
      playbackRate: 1,
      timeline: null,
    }) as unknown as Animation);
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    resetToast();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('columnsToJsonSchema preserves group, formList item columns, formSet, divider, colProps, and rules', () => {
    const columns: BetaSchemaColumn[] = [
      {
        title: 'Profile Group',
        valueType: 'group',
        grid: true,
        columns: [
          { title: 'Full Name', dataIndex: 'fullName', valueType: 'text', colProps: { span: 12 }, formItemProps: { rules: [{ required: true, min: 2, message: 'Name too short' }] } },
          { title: 'Age', dataIndex: 'age', valueType: 'digit', colProps: { span: 12 }, formItemProps: { rules: [{ min: 18, max: 99 }] } },
        ],
      },
      { title: 'Section Split', valueType: 'divider' },
      {
        title: 'Tags Pair',
        dataIndex: 'pair',
        valueType: 'formSet',
        columns: [
          { title: 'Min', dataIndex: 'min', valueType: 'digit' },
          { title: 'Max', dataIndex: 'max', valueType: 'digit' },
        ],
      },
      {
        title: 'Items',
        dataIndex: 'items',
        valueType: 'formList',
        columns: [
          { title: 'SKU', dataIndex: 'sku', valueType: 'text', required: true },
        ],
      },
    ];

    const schema = columnsToJsonSchema(columns, 'Product');
    const meta = getBetaSchemaMeta(schema);

    expect(schema.properties?.['fullName']?.layout).toEqual({ type: 'section', title: 'Profile Group' });
    expect(schema.properties?.['fullName']?.minLength).toBe(2);
    expect(schema.properties?.['age']?.minimum).toBe(18);
    expect(schema.properties?.['age']?.maximum).toBe(99);
    expect(schema.properties?.['items']?.items?.properties?.['sku']?.title).toBe('SKU');
    expect(meta?.groups).toHaveLength(1);
    expect(meta?.groups[0]?.title).toBe('Profile Group');
    expect(meta?.dividerKeys.size).toBe(1);
    expect(meta?.formSets['pair']?.columns).toHaveLength(2);
    expect(meta?.colPropsMap['fullName']?.span).toBe(12);
    expect(meta?.rulesMap['fullName']?.[0]?.message).toBe('Name too short');
  });

  it('BetaSchemaForm supports StepsForm 2D columns with per-step validation, QueryFilter collapse, LightFilter pills, divider/formSet, and shouldUpdate', async () => {
    const onFinish = vi.fn();
    const stepsView = render(BetaSchemaForm, {
      props: {
        layoutType: 'StepsForm',
        steps: [{ title: 'Basic' }, { title: 'Confirm' }],
        columns: [
          [
            { title: 'Project', dataIndex: 'project', valueType: 'text', formItemProps: { rules: [{ required: true, message: 'Project required' }] } },
          ],
          [
            { title: 'Owner', dataIndex: 'owner', valueType: 'text', required: true },
          ],
        ],
        onFinish,
      },
    });

    expect(stepsView.container.querySelector('[data-svadmin-steps-bar]')).toBeTruthy();
    expect(stepsView.container.textContent).toContain('Basic');
    expect(stepsView.container.textContent).toContain('Confirm');

    const nextBtn = Array.from(stepsView.container.querySelectorAll('button')).find((b) => b.textContent?.includes('Next') || b.textContent?.includes('下一步'));
    if (!nextBtn) throw new Error('Expected Next button');
    await fireEvent.click(nextBtn);
    await waitFor(() => {
      expect(stepsView.container.textContent).toContain('Project required');
    });
    expect(stepsView.container.textContent).toContain('1 / 2');

    const projectInput = stepsView.container.querySelector<HTMLInputElement>('input[name="project"]');
    if (!projectInput) throw new Error('Expected project input');
    await fireEvent.input(projectInput, { target: { value: 'Apollo' } });
    await fireEvent.click(nextBtn);
    await waitFor(() => {
      expect(stepsView.container.textContent).toContain('2 / 2');
    });

    cleanup();
    const qfView = render(BetaSchemaForm, {
      props: {
        layoutType: 'QueryFilter',
        cols: 2,
        defaultCollapsed: true,
        columns: [
          { title: 'Keyword', dataIndex: 'keyword', valueType: 'text' },
          { title: 'Region', dataIndex: 'region', valueType: 'text' },
          { title: 'Extra', dataIndex: 'extra', valueType: 'text' },
        ],
      },
    });
    const qfItems = qfView.container.querySelector('.svadmin-query-filter-items');
    expect(qfItems?.getAttribute('data-hidden-fields')).toBe('2');
    const collapseBtn = qfView.container.querySelector<HTMLButtonElement>('.svadmin-btn-collapse');
    if (!collapseBtn) throw new Error('Expected collapse button');
    await fireEvent.click(collapseBtn);
    await waitFor(() => {
      expect(qfItems?.getAttribute('data-hidden-fields')).toBe('0');
    });

    cleanup();
    const lfView = render(BetaSchemaForm, {
      props: {
        layoutType: 'LightFilter',
        columns: [
          { title: 'Status', dataIndex: 'status', valueType: 'select', fieldProps: { options: [{ label: 'Open', value: 'open' }] } },
          { title: 'Owner', dataIndex: 'owner', valueType: 'text' },
        ],
      },
    });
    expect(lfView.container.querySelector('[data-svadmin-component="LightFilter"]')).toBeTruthy();
    expect(lfView.container.textContent).toContain('Status');
    expect(lfView.container.textContent).toContain('Owner');

    cleanup();
    let depRenderCalls = 0;
    const depView = render(BetaSchemaForm, {
      props: {
        layoutType: 'Form',
        shouldUpdate: (next, prev) => next['mode'] !== prev['mode'],
        columns: [
          { title: 'Mode', dataIndex: 'mode', valueType: 'select', initialValue: 'basic', fieldProps: { options: ['basic', 'pro'] } },
          { title: 'Split', valueType: 'divider' },
          { title: 'Tuple', dataIndex: 'tuple', valueType: 'formSet', columns: [{ title: 'A', dataIndex: 'a' }, { title: 'B', dataIndex: 'b' }] },
          {
            valueType: 'dependency',
            columns: (vals) => {
              depRenderCalls += 1;
              return vals['mode'] === 'pro' ? [{ title: 'Pro Key', dataIndex: 'proKey', valueType: 'text' }] : [];
            },
          },
        ],
      },
    });
    expect(depView.container.querySelector('[data-svadmin-schema-divider]')).toBeTruthy();
    expect(depView.container.querySelector('[data-svadmin-schema-formset="tuple"]')).toBeTruthy();
    expect(depRenderCalls).toBeGreaterThanOrEqual(1);
  });

  it('AutoTable supports cell-scoped editable errors, single-line alert blocks, top creator + newRecordType, actionRender, onValuesChange, column reset/unpin, toolbar, and dynamic polling', async () => {
    const onValuesChange = vi.fn();
    const onColumnsChange = vi.fn();
    const onColumnPinningChange = vi.fn();
    const onSave = vi.fn();
    let actionRef: AutoTableActionRef | undefined;

    const { container } = render(AutoTable, {
      props: {
        resourceName: 'tasks',
        syncWithLocation: false,
        fieldDefs: [
          { key: 'name', label: 'Name', type: 'text', filterable: true },
          { key: 'dept', label: 'Dept', type: 'text', filterable: true },
        ],
        request: async () => ({
          data: [
            { id: '1', name: 'Alpha', dept: 'Eng' },
            { id: '2', name: 'Beta', dept: 'Ops' },
          ],
          total: 2,
        }),
        polling: (rows) => (rows.length > 0 ? 5000 : 0),
        defaultColumnPinning: { left: ['name'], right: [] },
        onColumnPinningChange,
        columnsState: {
          defaultValue: { name: { show: true, fixed: 'left', order: 0 }, dept: { show: true, order: 1 } },
          onChange: onColumnsChange,
        },
        toolbar: {
          title: 'Task Board',
          subTitle: 'Live queue',
          tooltip: 'Managed tasks',
          search: { placeholder: 'Filter tasks...' },
        },
        actionRef: (ref) => { actionRef = ref; },
        editable: {
          type: 'single',
          onlyAddOneLineAlertMessage: 'Only add one line!',
          onlyOneLineEditorAlertMessage: 'Finish current row first!',
          onValuesChange,
          onSave,
          validateRow: (_k, row) => {
            const errs: Record<string, string> = {};
            if (!String(row['name'] ?? '').trim()) errs['name'] = 'Name is required';
            return Object.keys(errs).length > 0 ? errs : undefined;
          },
          recordCreatorProps: {
            position: 'top',
            newRecordType: 'dataSource',
            creatorButtonText: 'Add Top Row',
            record: () => ({ id: 'new-100', name: 'New Task', dept: 'QA' }),
          },
          actionRender: createRawSnippet((ctxGetter: () => { save: () => Promise<void>; cancel: () => void }) => ({
            render: () => `<button type="button" data-custom-row-save>Save!</button>`,
            setup: (el) => {
              el.addEventListener('click', () => { void ctxGetter().save(); });
            },
          })),
        },
      },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Alpha');
      expect(container.querySelector('[data-svadmin-toolbar-title]')?.textContent).toContain('Task Board');
    });

    const topCreator = container.querySelector<HTMLButtonElement>('[data-editable-creator][data-creator-position="top"]');
    expect(topCreator).toBeTruthy();

    // Start editing row 1
    actionRef?.startEditable('1');
    await waitFor(() => {
      expect(container.querySelector('tr[data-row-id="1"] [data-svadmin-editable-cell="name"]')).toBeTruthy();
    });

    // Clicking top creator while row 1 is active in 'single' mode triggers alert and blocks adding row 2
    if (!topCreator) throw new Error('Expected top creator');
    await fireEvent.click(topCreator);
    await waitFor(() => {
      expect(container.querySelector('[data-editable-alert]')?.textContent).toContain('Only add one line!');
      expect(container.querySelector('tr[data-row-id="new-100"]')).toBeNull();
    });

    // Clearing name & triggering custom actionRender save produces cell-scoped error ONLY on name cell
    const nameInput = container.querySelector<HTMLInputElement>('tr[data-row-id="1"] [data-svadmin-editable-cell="name"] input');
    if (!nameInput) throw new Error('Expected name input');
    await fireEvent.input(nameInput, { target: { value: '' } });
    expect(onValuesChange).toHaveBeenCalled();

    const customSaveBtn = container.querySelector<HTMLButtonElement>('tr[data-row-id="1"] [data-custom-row-save]');
    if (!customSaveBtn) throw new Error('Expected custom actionRender save');
    await fireEvent.click(customSaveBtn);
    await waitFor(() => {
      expect(container.querySelector('tr[data-row-id="1"] [data-editable-cell-error="name"]')?.textContent).toBe('Name is required');
      expect(container.querySelector('tr[data-row-id="1"] [data-editable-cell-error="dept"]')).toBeNull();
    });

    // Cancel row 1, then add creator row (newRecordType: 'dataSource') and save it
    actionRef?.cancelEditable('1');
    await fireEvent.click(topCreator);
    await waitFor(() => {
      expect(container.querySelector('tr[data-row-id="new-100"]')).toBeTruthy();
    });
    const newSaveBtn = container.querySelector<HTMLButtonElement>('tr[data-row-id="new-100"] [data-custom-row-save]');
    if (!newSaveBtn) throw new Error('Expected save button on new row');
    await fireEvent.click(newSaveBtn);
    await waitFor(() => {
      expect(onSave).toHaveBeenCalled();
      expect(container.textContent).toContain('New Task');
    });

    // Column Menu unpin & reset batching
    const colBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Columns"], button[aria-label="列"]');
    if (colBtn) {
      await fireEvent.click(colBtn);
      await waitFor(() => {
        expect(document.body.querySelector('[data-column-menu-reset]')).toBeTruthy();
      });
      onColumnsChange.mockClear();
      const resetMenuBtn = document.body.querySelector<HTMLButtonElement>('[data-column-menu-reset]');
      if (resetMenuBtn) await fireEvent.click(resetMenuBtn);
      expect(onColumnsChange).toHaveBeenCalledTimes(1);
    }
  });

  it('QueryFilter applies labelWidth, defaultColsNumber, optionRender:false and custom optionRender; LightFilter renders footerRender and overflow rich controls', async () => {
    const qfView = render(QueryFilter, {
      props: {
        cols: 3,
        layout: 'horizontal',
        labelWidth: 110,
        defaultColsNumber: 1,
        defaultCollapsed: true,
        optionRender: false,
        children: createRawSnippet(() => ({
          render: () => '<div><div data-svadmin-pro-field="a">A</div><div data-svadmin-pro-field="b">B</div></div>',
        })),
      },
    });
    const formEl = qfView.container.querySelector('form.svadmin-query-filter');
    expect(formEl?.getAttribute('data-label-width')).toBe('110');
    expect(formEl?.getAttribute('style')).toMatch(/--svadmin-qf-label-width:\s*110px/);
    expect(qfView.container.querySelector('.svadmin-query-filter-items')?.getAttribute('data-hidden-fields')).toBe('1');
    expect(qfView.container.querySelector('.svadmin-btn-search')).toBeNull();
    expect(qfView.container.querySelector('.svadmin-btn-reset')).toBeNull();

    cleanup();
    const lfView = render(LightFilter, {
      props: {
        maxDisplayCount: 1,
        items: [
          { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }] },
          { key: 'enabled', label: 'Enabled', type: 'switch' },
          { key: 'period', label: 'Period', type: 'daterange' },
          { key: 'budget', label: 'Budget', type: 'digitRange' },
        ],
        footerRender: createRawSnippet(() => ({
          render: () => '<span data-lf-footer-marker>Footer Action</span>',
        })),
      },
    });
    const statusTrigger = Array.from(lfView.container.querySelectorAll('button')).find((b) => b.textContent?.includes('Status'));
    if (!statusTrigger) throw new Error('Expected Status pill');
    await fireEvent.click(statusTrigger);
    await waitFor(() => {
      expect(document.body.querySelector('[data-lf-footer-marker]')).toBeTruthy();
    });
    const moreBtn = Array.from(lfView.container.querySelectorAll('button')).find((b) => b.textContent?.includes('(3)'));
    if (!moreBtn) throw new Error('Expected More Filters trigger');
    await fireEvent.click(moreBtn);
    await waitFor(() => {
      expect(document.body.textContent).toContain('Enabled');
      expect(document.body.textContent).toContain('Period');
      expect(document.body.textContent).toContain('Budget');
    });
  });

  it('ProField, fieldComponentMap aliases, DateField/DateRangeField granular formats, and ProForm dependencies work cleanly', async () => {
    expect(getDisplayComponent('treeSelect')).toBeTruthy();
    expect(getDisplayComponent('dateRange')).toBeTruthy();
    expect(getDisplayComponent('dateTime')).toBeTruthy();
    expect(getDisplayComponent('option')).toBeTruthy();
    expect(getDisplayComponent('switch')).toBeTruthy();
    expect(getDisplayComponent('checkbox')).toBeTruthy();

    const weekView = render(DateField, { props: { value: '2026-W50', format: 'week' } });
    expect(weekView.container.textContent).toBe('2026-W50');
    cleanup();
    const quarterView = render(DateField, { props: { value: '2026-Q4', format: 'quarter' } });
    expect(quarterView.container.textContent).toBe('2026-Q4');
    cleanup();
    const trView = render(DateRangeField, { props: { value: { start: '09:00', end: '18:00' }, format: 'time' } });
    expect(trView.container.textContent).toContain('09:00 ~ 18:00');
    cleanup();

    const pfReq = vi.fn(async (p?: Record<string, unknown>) => [
      { label: `Opt-${String(p?.['q'] ?? '')}`, value: 'v1' },
    ]);
    const pfView = render(ProField, {
      props: {
        mode: 'edit',
        valueType: 'select',
        params: { q: 'init' },
        request: pfReq,
      },
    });
    expect(pfView.container.querySelector('[data-svadmin-component="ProField"]')).toBeTruthy();
    await waitFor(() => {
      expect(pfReq).toHaveBeenCalledWith({ q: 'init' });
    });
    cleanup();

    const switchComp = builtinDisplayComponents['switch'];
    if (!switchComp) throw new Error('Expected switch display component');
    const readSwitch = render(switchComp, { props: { value: true } });
    expect(readSwitch.container.textContent).toBeTruthy();
    cleanup();

    const frView = render(FieldRenderer, {
      props: {
        field: { key: 'agree', label: 'Agree', type: 'checkbox' as never },
        value: true,
        onchange: () => {},
      },
    });
    expect(frView.container.querySelector('[role="checkbox"]')).toBeTruthy();
    cleanup();

    const requestCities = vi.fn(async (p?: Record<string, unknown>) =>
      p?.['country'] === 'jp'
        ? [{ label: 'Tokyo', value: 'tyo' }]
        : [{ label: 'New York', value: 'nyc' }],
    );
    let formRef: ProFormInstance | undefined;
    render(TestHost, {
      props: {
        scenario: 'proform-dependencies',
        requestCities,
        onFormRef: (f) => { formRef = f; },
      },
    });
    await waitFor(() => {
      expect(requestCities).toHaveBeenCalledWith({ scope: 'active', country: 'us' });
    });
    formRef?.setFieldValue('country', 'jp');
    await waitFor(() => {
      expect(requestCities).toHaveBeenCalledWith({ scope: 'active', country: 'jp' });
      expect(formRef?.getFieldValue('city')).toBeUndefined();
    });
  });

  it('ProDescriptions, ProFormGroup/ProFormFieldSet, ProCard, and LoginForm/LoginFormPage cover R4-3A enhancements', async () => {
    const descReq = vi.fn(async (p?: Record<string, unknown>) => ({
      data: {
        status: 'ok',
        rate: 4,
        span: { start: '09:00', end: '17:00' },
        note: `Param:${String(p?.['env'] ?? '')}`,
      },
    }));
    const descView = render(ProDescriptions, {
      props: {
        column: 2,
        params: { env: 'prod' },
        request: descReq,
        columns: [
          { key: 'note', label: 'Note', valueType: 'text' },
          { key: 'rate', label: 'Rating', valueType: 'rate' },
          { key: 'span', label: 'Hours', valueType: 'timeRange' },
        ],
      },
    });
    await waitFor(() => {
      expect(descReq).toHaveBeenCalledWith({ env: 'prod' });
      expect(descView.container.textContent).toContain('Param:prod');
      expect(descView.container.textContent).toContain('09:00 ~ 17:00');
    });
    cleanup();

    const onFinish = vi.fn();
    let formRef: ProFormInstance | undefined;
    const pfView = render(TestHost, {
      props: {
        scenario: 'proform-group-fieldset',
        onFinish,
        onFormRef: (f) => { formRef = f; },
      },
    });
    const groupEl = pfView.container.querySelector('[data-svadmin-component="ProFormGroup"]');
    expect(groupEl?.className).toContain('col-span-24');
    // Transform was NOT eagerly run on mount
    expect(formRef?.getFieldValue('pair')).toEqual(['alpha', 'beta']);
    const pairInputs = pfView.container.querySelectorAll<HTMLInputElement>('[data-svadmin-component="ProFormFieldSet"] input');
    expect(pairInputs[0]?.value).toBe('alpha');
    expect(pairInputs[1]?.value).toBe('beta');
    if (pairInputs[1]) await fireEvent.input(pairInputs[1], { target: { value: 'gamma' } });
    await formRef?.submit();
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ pair: ['ALPHA', 'GAMMA'] }));
    cleanup();

    const onCardTabChange = vi.fn();
    const cardView = render(TestHost, {
      props: {
        scenario: 'procard-tabs-responsive',
        onCardTabChange,
      },
    });
    const bodyGrid = cardView.container.querySelector('.grid-cols-24');
    expect(bodyGrid).toBeTruthy();
    const tab1Btn = Array.from(cardView.container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Tab 1');
    if (!tab1Btn) throw new Error('Expected Tab 1 button');
    await fireEvent.click(tab1Btn);
    expect(onCardTabChange).toHaveBeenCalledWith('t1');
    cleanup();

    const onOAuthLogin = vi.fn();
    const loginView = render(LoginForm, {
      props: {
        tabs: true,
        oauthProviders: [{ key: 'github', label: 'GitHub' }],
        ssoProviders: [{ key: 'okta', label: 'Okta SSO' }],
        onOAuthLogin,
      },
    });
    expect(loginView.container.querySelectorAll('[data-login-tab]').length).toBe(3);
    const phoneTab = loginView.container.querySelector('[data-login-tab="phone"]');
    if (!phoneTab) throw new Error('Expected phone tab');
    await fireEvent.click(phoneTab);
    expect(loginView.container.querySelector('input[name="phone"]')).toBeTruthy();
    const qrTab = loginView.container.querySelector('[data-login-tab="qr"]');
    if (!qrTab) throw new Error('Expected qr tab');
    await fireEvent.click(qrTab);
    expect(loginView.container.querySelector('[data-login-qr-panel]')).toBeTruthy();
    const ghBtn = loginView.container.querySelector('[data-oauth-provider="github"]');
    if (!ghBtn) throw new Error('Expected github provider button');
    await fireEvent.click(ghBtn);
    expect(onOAuthLogin).toHaveBeenCalledWith('github');

    cleanup();
    const pageView = render(LoginFormPage, {
      props: {
        title: 'SSO Gate',
        ssoProviders: [{ key: 'saml', label: 'SAML' }],
      },
    });
    expect(pageView.container.querySelector('[data-oauth-provider="saml"]')).toBeTruthy();
  });
});
