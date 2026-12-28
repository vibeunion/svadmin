import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick, createRawSnippet } from 'svelte';
import { resetToast } from '@svadmin/core';
import R6Host from './pro-form/r6-4b-pro-form.test-host.svelte';
import BetaSchemaForm from './BetaSchemaForm.svelte';
import LightFilter from './LightFilter.svelte';
import TemplatePageShell from './templates/TemplatePageShell.svelte';
import SearchTableTemplate from './templates/SearchTableTemplate.svelte';
import BasicDetailTemplate from './templates/BasicDetailTemplate.svelte';
import AdvancedDetailTemplate from './templates/AdvancedDetailTemplate.svelte';
import AdvancedProfileTemplate from './templates/AdvancedProfileTemplate.svelte';
import BasicListTemplate from './templates/BasicListTemplate.svelte';
import ResultTemplate from './templates/ResultTemplate.svelte';
import type { BetaSchemaColumn } from './beta-schema-columns.js';
import type { ProFormInstance } from './pro-form/pro-form-context.svelte.js';

describe('Wave R6-4B ProForm Engine, Filters, StepsForm & Templates', () => {
  beforeEach(() => {
    resetToast();
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('supports ProForm labelWidth/labelAlign/autoFocusFirstInput, ProFormCaptcha in FieldShell, and array ProFormList names', async () => {
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    const onGetCaptcha = vi.fn();
    let capturedForm: ProFormInstance | undefined;

    const view = render(R6Host, {
      props: {
        scenario: 'proform-props',
        onFinish,
        onFinishFailed,
        onGetCaptcha,
        onFormRef: (inst: ProFormInstance) => {
          capturedForm = inst;
        },
      },
    });

    await tick();
    const form = view.container.querySelector('form[data-svadmin-component="ProForm"]');
    expect(form).toBeTruthy();
    expect(form?.getAttribute('data-label-align')).toBe('right');
    expect(form?.getAttribute('style')).toContain('--svadmin-form-label-width: 144px');
    expect(document.activeElement?.getAttribute('name')).toBe('title');

    // ProFormCaptcha renders inside ProFormFieldShell with tooltip, width, and hidden suppression
    expect(view.container.querySelector('[data-svadmin-pro-field="code"]')).toBeTruthy();
    expect(view.container.querySelector('[data-svadmin-pro-field="hiddenOtp"]')).toBeFalsy();
    expect(view.container.querySelector('[title="6-digit code"]')).toBeTruthy();

    // Send OTP forwards phoneName value
    const sendBtn = view.getByRole('button', { name: 'Send code' });
    await fireEvent.click(sendBtn);
    expect(onGetCaptcha).toHaveBeenCalledWith('13800138000');

    // ProFormList array path ['nested', 'items'] renders initial item & appends rows
    const listInputs = view.container.querySelectorAll<HTMLInputElement>('input[name="label"]');
    expect(listInputs.length).toBe(1);
    expect(listInputs[0]?.value).toBe('Alpha');
    await fireEvent.click(view.getByRole('button', { name: /Add item/i }));
    expect(view.container.querySelectorAll('input[name="label"]').length).toBe(2);

    // Empty required title triggers onFinishFailed (scrollToFirstError)
    const submitBtn = view.getByRole('button', { name: 'Submit' });
    await fireEvent.click(submitBtn);
    await waitFor(() => expect(onFinishFailed).toHaveBeenCalledTimes(1));

    // Fill title and submit: transform trims code value and preserves nested array
    const titleInput = view.container.querySelector('input[name="title"]') as HTMLInputElement;
    await fireEvent.input(titleInput, { target: { value: 'Edge Gateway' } });
    await fireEvent.click(submitBtn);
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    const submitted = onFinish.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(submitted['title']).toBe('Edge Gateway');
    expect(submitted['code']).toBe('4242');
    expect(capturedForm?.getFieldValue(['nested', 'items', 0, 'label'])).toBe('Alpha');
  });

  it('wires ModalForm and DrawerForm layout/readonly/labelWidth/size and localized DrawerForm buttons', async () => {
    const modalView = render(R6Host, { props: { scenario: 'modal-props' } });
    await tick();
    const modalForm = document.querySelector('[data-slot="dialog-content"] form[data-layout]');
    expect(modalForm?.getAttribute('data-layout')).toBe('horizontal');
    expect(modalForm?.getAttribute('data-label-align')).toBe('right');
    expect(modalForm?.getAttribute('style')).toContain('150px');
    expect(document.querySelector('[data-slot="dialog-content"] input[name="owner"]')).toBeNull();
    expect(document.body.textContent).toContain('Avery Chen');
    modalView.unmount();

    const drawerView = render(R6Host, { props: { scenario: 'drawer-zh' } });
    await tick();
    const drawerForm = document.querySelector('[data-slot="sheet-content"] form[data-layout]');
    expect(drawerForm?.getAttribute('data-layout')).toBe('horizontal');
    expect(drawerForm?.getAttribute('style')).toContain('132px');
    expect(document.querySelector('[data-slot="sheet-content"] input[name="target"]')).toBeTruthy();
    expect(document.querySelector('[data-slot="sheet-footer"]')?.textContent).toContain('保存');
    expect(document.querySelector('[data-slot="sheet-footer"]')?.textContent).toContain('取消');
    drawerView.unmount();
  });

  it('renders BetaSchemaForm DrawerForm inside Sheet.Content with pinned Sheet.Footer and supports request/omitNil/syncToUrl/formRef', async () => {
    const requestFn = vi.fn(async () => ({ name: 'Loaded Service', optionalNote: undefined }));
    const onFinish = vi.fn();
    let betaRef: ProFormInstance | undefined;

    const columns: BetaSchemaColumn[] = [
      { title: 'Name', dataIndex: 'name', valueType: 'text', formItemProps: { rules: [{ required: true, message: 'Name required' }] } },
      { title: 'Optional Note', dataIndex: 'optionalNote', valueType: 'text' },
    ];

    render(BetaSchemaForm, {
      props: {
        layoutType: 'DrawerForm',
        open: true,
        title: 'Schema Drawer',
        columns,
        request: requestFn,
        omitNil: true,
        syncToUrl: true,
        formRef: (inst: ProFormInstance) => {
          betaRef = inst;
        },
        onFinish,
      },
    });

    await waitFor(() => expect(requestFn).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((document.querySelector('[data-slot="sheet-content"] input[name="name"]') as HTMLInputElement | null)?.value).toBe('Loaded Service'));

    const sheetContent = document.querySelector('[data-slot="sheet-content"]');
    const sheetFooter = document.querySelector('[data-slot="sheet-footer"]');
    expect(sheetContent).toBeTruthy();
    expect(sheetFooter).toBeTruthy();
    // Footer stays outside the scrollable body container
    expect(sheetFooter?.closest('.overflow-y-auto')).toBeNull();
    expect(betaRef?.getFieldsValue()['name']).toBe('Loaded Service');

    const nameInput = document.querySelector('[data-slot="sheet-content"] input[name="name"]') as HTMLInputElement;
    await fireEvent.input(nameInput, { target: { value: 'Edge Gateway' } });
    const submitBtn = sheetFooter?.querySelector('button[type="submit"]') as HTMLButtonElement | null;
    expect(submitBtn).toBeTruthy();
    if (submitBtn) await fireEvent.click(submitBtn);
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toEqual({ name: 'Edge Gateway' });
    expect(window.location.search).toContain('name=Edge+Gateway');
  });

  it('handles QueryFilter split, colSize, full-row action alignment, and LightFilter rich controls + overflow footer', async () => {
    const onQuery = vi.fn();
    const qfView = render(R6Host, { props: { scenario: 'queryfilter-fullrow', onFinish: onQuery } });
    await tick();

    const qfForm = qfView.container.querySelector('form[data-svadmin-component="QueryFilter"]');
    expect(qfForm?.getAttribute('data-split')).toBe('true');
    const col2 = qfView.container.querySelector('[data-col-size="2"]');
    expect(col2).toBeTruthy();
    const actionsCell = qfView.container.querySelector('.svadmin-query-filter-actions');
    expect(actionsCell?.getAttribute('data-qf-actions-full-row')).toBe('true');
    expect(qfView.getByRole('button', { name: 'Run Query' })).toBeTruthy();
    expect(qfView.getByRole('button', { name: 'Clear All' })).toBeTruthy();

    const lfChange = vi.fn();
    const lfView = render(LightFilter, {
      props: {
        maxDisplayCount: 1,
        items: [
          { key: 'day', label: 'Date', type: 'date' },
          {
            key: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { label: 'Active', value: 'active' },
              { label: 'Paused', value: 'paused' },
            ],
          },
        ],
        onchange: lfChange,
      },
    });
    await tick();
    // Should not use native <input type="date"> or bare <select> for overflow items
    expect(lfView.container.querySelector('input[type="date"]')).toBeNull();
    const moreBtn = lfView.getByRole('button', { name: /Filter|More|更多/i });
    await fireEvent.click(moreBtn);
    await tick();
    const overflowFooter = document.querySelector('[data-light-filter-overflow-footer]');
    expect(overflowFooter).toBeTruthy();
    expect(document.querySelector('select')).toBeNull();
  });

  it('supports declarative StepsFormStepForm children with per-step validation and bordered={false}', async () => {
    const onFinish = vi.fn();
    const view = render(R6Host, { props: { scenario: 'steps-declarative', onFinish } });
    await tick();

    const borderless = view.container.querySelector('[data-steps-form-borderless="true"]');
    expect(borderless).toBeTruthy();

    // Step 1 fails validation when email is empty
    await fireEvent.click(view.getByRole('button', { name: /Next/i }));
    await waitFor(() => expect(view.container.textContent).toContain('Account Email'));

    const emailInput = view.container.querySelector('input[name="email"]') as HTMLInputElement;
    await fireEvent.input(emailInput, { target: { value: 'ops@example.com' } });
    await fireEvent.click(view.getByRole('button', { name: /Next/i }));

    await waitFor(() => expect(view.container.querySelector('input[name="note"]')).toBeTruthy());
    const noteInput = view.container.querySelector('input[name="note"]') as HTMLInputElement;
    await fireEvent.input(noteInput, { target: { value: 'Ship v2' } });

    await fireEvent.click(view.getByRole('button', { name: /Save/i }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toEqual({ email: 'ops@example.com', note: 'Ship v2' });
  });

  it('upgrades templates: double-borderless TemplatePageShell, SearchTable QueryFilter, ProDescriptions details, BasicList metas & Result failureReasons', async () => {
    // TemplatePageShell secondary slot renders without forced border/background box
    const shell = render(TemplatePageShell, {
      props: {
        title: 'Canvas Test',
        primary: createRawSnippet(() => ({ render: () => '<p>Main</p>' })),
        secondary: createRawSnippet(() => ({ render: () => '<div data-testid="side-card">Side</div>' })),
      },
    });
    const sec = shell.container.querySelector('aside');
    expect(sec).toBeTruthy();
    expect(sec?.className.split(/\s+/).some((token) => token === 'border' || (token.startsWith('border-') && !token.includes(':')))).toBe(false);
    expect(sec?.className.split(/\s+/).some((token) => token === 'bg-card' || (token.startsWith('bg-') && !token.includes(':')))).toBe(false);

    // SearchTableTemplate with static QueryFilter mode and toolbar
    const searchView = render(SearchTableTemplate, {
      props: {
        title: 'Ledger Search',
        filterMode: 'query',
        columns: [
          { key: 'name', label: 'Name', sortable: true },
          { key: 'status', label: 'Status' },
        ],
        rows: [
          { id: '1', name: 'Cluster Alpha', status: 'active' },
          { id: '2', name: 'Cluster Beta', status: 'paused' },
        ],
        filterItems: [
          { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Active', value: 'active' }] },
        ],
      },
    });
    expect(searchView.container.querySelector('[data-svadmin-component="QueryFilter"]')).toBeTruthy();

    // BasicDetail, AdvancedDetail, AdvancedProfile render ProDescriptions
    const bd = render(BasicDetailTemplate, {
      props: { title: 'Basic Detail', fields: [{ label: 'ID', value: 'ORD-1' }] },
    });
    expect(bd.container.querySelector('[data-svadmin-component="ProDescriptions"]')).toBeTruthy();

    const ad = render(AdvancedDetailTemplate, {
      props: { title: 'Adv Detail', fields: [{ label: 'Owner', value: 'Avery' }] },
    });
    expect(ad.container.querySelector('[data-svadmin-component="ProDescriptions"]')).toBeTruthy();

    const ap = render(AdvancedProfileTemplate, {
      props: { title: 'Adv Profile', sections: [{ title: 'Identity', items: [{ label: 'Role', value: 'Admin' }] }] },
    });
    expect(ap.container.querySelector('[data-svadmin-component="ProDescriptions"]')).toBeTruthy();

    // BasicListTemplate passes metas, rowSelection, pagination
    const bl = render(BasicListTemplate, {
      props: {
        title: 'Services',
        listItems: [
          { id: 's1', title: 'Auth API', status: 'running' },
          { id: 's2', title: 'Billing API', status: 'paused' },
        ],
        metas: { title: { dataIndex: 'title' }, description: { dataIndex: 'status' } },
        rowSelection: { selectedRowKeys: ['s1'] },
        pagination: { pageSize: 1 },
      },
    });
    expect(bl.container.textContent).toContain('Auth API');
    expect(bl.container.textContent).not.toContain('Billing API');

    // ResultTemplate renders failureReasons checklist + action
    const fixAction = vi.fn();
    const rt = render(ResultTemplate, {
      props: {
        status: 'failure',
        title: 'Submission Failed',
        failureReasonsTitle: 'Review the following issues:',
        failureReasons: [{ label: 'Account frozen', actionLabel: 'Verify', onclick: fixAction }],
      },
    });
    expect(rt.container.textContent).toContain('Review the following issues:');
    await fireEvent.click(rt.getByRole('button', { name: 'Verify' }));
    expect(fixAction).toHaveBeenCalledTimes(1);
  });
});
