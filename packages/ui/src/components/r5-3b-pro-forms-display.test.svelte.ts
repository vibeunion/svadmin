import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast } from '@svadmin/core';
import BetaSchemaForm from './BetaSchemaForm.svelte';
import type { BetaSchemaColumn } from './beta-schema-columns.js';
import ProField from './ProField.svelte';
import FieldRenderer from './FieldRenderer.svelte';
import FieldDisplay from './FieldDisplay.svelte';
import DateField from './fields/DateField.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import ItemList from './ItemList.svelte';
import QueryFilter from './QueryFilter.svelte';
import TagSelect from './TagSelect.svelte';
import ContentPageShell from './content/ContentPageShell.svelte';
import R5TestHost from './pro-form/r5-pro-form.test-host.svelte';
import type { ProFormInstance } from './pro-form/pro-form-context.svelte.js';

describe('Wave R5-3B ProForms, SchemaForm & Display Fixes', () => {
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
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('BetaSchemaForm wires request/params/dependencies, fieldProps, dateTimeRange, and submitter', async () => {
    const requestSpy = vi.fn(async (params?: Record<string, unknown>) => [
      { label: `City-${String(params?.['country'] ?? 'none')}`, value: `city-${String(params?.['country'] ?? 'none')}` },
    ]);
    const columns: BetaSchemaColumn[] = [
      { dataIndex: 'country', title: 'Country', valueType: 'select', valueEnum: { cn: { text: 'China' }, us: { text: 'USA' } } },
      { dataIndex: 'city', title: 'City', valueType: 'select', dependencies: ['country'], request: requestSpy },
      { dataIndex: 'range', title: 'Window', valueType: 'dateTimeRange' },
      { dataIndex: 'note', title: 'Note', valueType: 'textarea', fieldProps: { placeholder: 'Enter detailed note' } },
      { dataIndex: 'secret', title: 'Secret', valueType: 'password' },
    ];
    const onFinish = vi.fn();
    const { container, rerender, getByRole } = render(BetaSchemaForm, {
      columns,
      params: { tenant: 't1' },
      onFinish,
      submitter: {
        searchConfig: { submitText: 'Save Now', resetText: 'Clear All' },
        resetButtonProps: { disabled: true },
      },
    });

    await waitFor(() => expect(requestSpy).toHaveBeenCalledTimes(1));
    expect(container.querySelector('[data-svadmin-field-key="range"] fieldset')).toBeNull();
    expect(container.querySelector('[data-svadmin-field-key="range"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-field-key="range"] button')).toBeTruthy();
    expect(container.querySelector('textarea[placeholder="Enter detailed note"]')).toBeTruthy();
    expect(container.querySelector('input[type="password"]')).toBeTruthy();
    expect((getByRole('button', { name: 'Clear All' }) as HTMLButtonElement).disabled).toBe(true);

    await rerender({
      columns,
      params: { tenant: 't2' },
      onFinish,
      submitter: false,
    });
    await waitFor(() => expect(requestSpy.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(container.querySelector('button[type="submit"]')).toBeNull();
  });

  it('BetaSchemaForm ModalForm renders trigger cleanly without outer card form and auto-closes on finish', async () => {
    const onFinish = vi.fn(async () => true);
    const columns: BetaSchemaColumn[] = [
      { dataIndex: 'title', title: 'Title', valueType: 'text' },
    ];
    const { container, getByRole } = render(BetaSchemaForm, {
      layoutType: 'ModalForm',
      title: 'Create Item',
      columns,
      triggerText: 'Open Schema Modal',
      onFinish,
    });
    expect(container.querySelector('form')).toBeNull();
    await fireEvent.click(getByRole('button', { name: 'Open Schema Modal' }));
    await waitFor(() => expect(container.querySelector('[role="dialog"]') ?? document.body.querySelector('[role="dialog"]')).toBeTruthy());
    const input = document.body.querySelector('[role="dialog"] input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Hello' } });
    const submitBtn = document.body.querySelector('[role="dialog"] button[type="submit"]') as HTMLButtonElement;
    await fireEvent.click(submitBtn);
    await waitFor(() => expect(onFinish).toHaveBeenCalled());
    await waitFor(() => expect(document.body.querySelector('[role="dialog"]')).toBeNull());
  });

  it('BetaSchemaForm StepsForm validates per step and only shows Submit on final step', async () => {
    const onFinish = vi.fn();
    const columns: BetaSchemaColumn[] = [
      {
        title: 'Step 1',
        valueType: 'group',
        columns: [{ dataIndex: 'firstName', title: 'First Name', valueType: 'text', formItemProps: { rules: [{ required: true, message: 'First required' }] } }],
      },
      {
        title: 'Step 2',
        valueType: 'group',
        columns: [{ dataIndex: 'lastName', title: 'Last Name', valueType: 'text' }],
      },
    ];
    const { container, getByRole } = render(BetaSchemaForm, {
      layoutType: 'StepsForm',
      columns,
      onFinish,
    });
    expect(container.querySelector('button[type="submit"]')).toBeNull();
    const nextBtn = getByRole('button', { name: /Next/i });
    await fireEvent.click(nextBtn);
    await waitFor(() => expect(container.textContent).toContain('First required'));
    const firstInput = container.querySelector('input') as HTMLInputElement;
    await fireEvent.input(firstInput, { target: { value: 'Ada' } });
    await fireEvent.click(nextBtn);
    await waitFor(() => expect(container.querySelector('button[type="submit"]')).toBeTruthy());
    const lastInput = container.querySelector('input') as HTMLInputElement;
    await fireEvent.input(lastInput, { target: { value: 'Lovelace' } });
    await fireEvent.click(container.querySelector('button[type="submit"]') as HTMLButtonElement);
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Ada', lastName: 'Lovelace' })));
  });

  it('BetaSchemaForm LightFilter auto-submits on filter change', async () => {
    const onFinish = vi.fn();
    const columns: BetaSchemaColumn[] = [
      { dataIndex: 'status', title: 'Status', valueType: 'select', valueEnum: { open: { text: 'Open' }, closed: { text: 'Closed' } } },
    ];
    const { container } = render(BetaSchemaForm, {
      layoutType: 'LightFilter',
      columns,
      onFinish,
    });
    const chip = container.querySelector('[data-svadmin-component="LightFilter"] button') as HTMLButtonElement;
    await fireEvent.click(chip);
    const optBtn = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.includes('Open')) as HTMLButtonElement;
    await fireEvent.click(optBtn);
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ status: 'open' })));
  });

  it('ProForm flattens object transform, validates on change, rejects validateFields, supports array paths, and clears syncToUrl on reset', async () => {
    window.history.replaceState(null, '', '/?count=42&active=true&tags=a,b');
    const onFinish = vi.fn();
    let formApi: ProFormInstance | undefined;
    const reqSpy = vi.fn()
      .mockRejectedValueOnce(new Error('network fail'))
      .mockResolvedValueOnce({ code: 'abc' });

    const { container, rerender } = render(R5TestHost, {
      scenario: 'proform-advanced',
      syncToUrl: true,
      initialValues: { count: 0, active: false, tags: [] as string[], period: ['2026-01-01', '2026-01-10'], code: ' hi ' },
      onRequest: reqSpy,
      requestParams: { page: 1 },
      onFormRef: (f) => { formApi = f; },
      onFinish,
    });

    await waitFor(() => expect(reqSpy).toHaveBeenCalledTimes(1));
    expect(formApi?.getFieldValue('count')).toBe(42);
    expect(formApi?.getFieldValue('active')).toBe(true);
    expect(formApi?.getFieldValue('tags')).toEqual(['a', 'b']);

    await rerender({
      scenario: 'proform-advanced',
      syncToUrl: true,
      initialValues: { count: 0, active: false, tags: [] as string[], period: ['2026-01-01', '2026-01-10'], code: ' hi ' },
      onRequest: reqSpy,
      requestParams: { page: 2 },
      onFormRef: (f) => { formApi = f; },
      onFinish,
    });
    await waitFor(() => expect(reqSpy).toHaveBeenCalledTimes(2));

    const emailInput = container.querySelector('input') as HTMLInputElement;
    await fireEvent.input(emailInput, { target: { value: 'a@b.c' } });
    await fireEvent.input(emailInput, { target: { value: '' } });
    await waitFor(() => expect(container.textContent).toContain('Email is required'));
    await expect(formApi?.validateFields()).rejects.toMatchObject({ errorFields: expect.any(Array) });

    await fireEvent.input(emailInput, { target: { value: 'ada@lovelace.dev' } });
    await formApi?.submit();
    await waitFor(() => expect(onFinish).toHaveBeenCalled());
    const submitted = onFinish.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(submitted['user']).toEqual({ email: 'ada@lovelace.dev' });
    expect(submitted['startTime']).toBe('2026-01-01');
    expect(submitted['endTime']).toBe('2026-01-10');
    expect('period' in submitted).toBe(false);
    expect(submitted['code']).toBe('ABC');

    formApi?.reset();
    expect(window.location.search).toBe('');
  });

  it('ProFormFieldSet binds unnamed child controls to tuple indices and Modal/Drawer expose formRef + transforms', async () => {
    let tupleForm: ProFormInstance | undefined;
    const onTupleFinish = vi.fn();
    const { container } = render(R5TestHost, {
      scenario: 'fieldset-tuple',
      onFormRef: (f) => { tupleForm = f; },
      onFinish: onTupleFinish,
    });
    const textInput = container.querySelector('input[placeholder="first-slot"]') as HTMLInputElement;
    await fireEvent.input(textInput, { target: { value: 'LeftVal' } });
    await tupleForm?.submit();
    await waitFor(() => expect(onTupleFinish).toHaveBeenCalled());
    expect(tupleForm?.getFieldValue('combo')).toEqual(expect.arrayContaining(['LeftVal']));

    let modalForm: ProFormInstance | undefined;
    const onModalFinish = vi.fn();
    render(R5TestHost, {
      scenario: 'modal-hooks',
      onFormRef: (f) => { modalForm = f; },
      onFinish: onModalFinish,
    });
    modalForm?.setFieldValue('tag', 'hello');
    expect(modalForm?.getFieldValue('tag')).toBe('hello');
    await modalForm?.submit();
    await waitFor(() => expect(onModalFinish).toHaveBeenCalledWith({ tag: 'HELLO' }));
  });

  it('QueryFilter unmounts only overflow fields when preserve=false, hides collapse for 0 fields, localizes via i18n, and disables Reset', async () => {
    const emptyRes = render(QueryFilter);
    expect(emptyRes.container.querySelector('.svadmin-btn-collapse')).toBeNull();
    expect(emptyRes.container.querySelector('.svadmin-btn-search')?.textContent).toContain('Query');
    expect(emptyRes.container.querySelector('.svadmin-btn-reset')?.textContent).toContain('Reset');
    cleanup();

    const disabledRes = render(QueryFilter, { disabled: true });
    expect((disabledRes.container.querySelector('.svadmin-btn-reset') as HTMLButtonElement).disabled).toBe(true);
    cleanup();

    const onFinish = vi.fn();
    const qfRes = render(R5TestHost, { scenario: 'queryfilter-preserve-false', onFinish });
    await waitFor(() => {
      expect(qfRes.container.querySelectorAll('input').length).toBe(2);
    });
    const expandBtn = qfRes.container.querySelector('.svadmin-btn-collapse') as HTMLButtonElement;
    await fireEvent.click(expandBtn);
    await waitFor(() => {
      expect(qfRes.container.querySelectorAll('input').length).toBe(3);
    });
    await fireEvent.click(qfRes.container.querySelector('.svadmin-btn-search') as HTMLButtonElement);
    await waitFor(() => expect(onFinish).toHaveBeenCalled());
  });

  it('ProFormList scopes row edits, supports creatorRecord + default {}, renders max error, and honors readonly', async () => {
    let listForm: ProFormInstance | undefined;
    const { container } = render(R5TestHost, {
      scenario: 'proform-list-scoped',
      onFormRef: (f) => { listForm = f; },
    });
    await expect(listForm?.validateFields()).rejects.toMatchObject({ errorFields: expect.any(Array) });
    await waitFor(() => expect(container.textContent).toContain('At most 2 item(s) allowed'));

    const rowInput = container.querySelector('[data-dynamic-list-row="0"] input') as HTMLInputElement;
    await fireEvent.input(rowInput, { target: { value: 'AlphaEdited' } });
    const itemsVal = listForm?.getFieldValue('items') as Array<{ title: string }>;
    expect(itemsVal[0]?.title).toBe('AlphaEdited');
    expect(listForm?.getFieldValue('title')).toBeUndefined();
    cleanup();

    const roRes = render(R5TestHost, { scenario: 'proform-list-readonly' });
    const buttons = Array.from(roRes.container.querySelectorAll('[data-testid="dynamic-form-list"] button')) as HTMLButtonElement[];
    for (const btn of buttons) {
      expect(btn.disabled).toBe(true);
    }
  });

  it('AutoForm re-runs proRequest when id changes and binds resetText to reset', async () => {
    const req1 = vi.fn(async () => ({ name: 'Record One' }));
    const req2 = vi.fn(async () => ({ name: 'Record Two' }));
    const onBack = vi.fn();
    const { container, rerender, getByRole } = render(R5TestHost, {
      scenario: 'auto-form-request',
      autoFormId: '1',
      autoFormRequest: req1,
      onBack,
    });
    await waitFor(() => expect(req1).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((container.querySelector('input[name="name"]') as HTMLInputElement | null)?.value).toBe('Record One'));

    await rerender({
      scenario: 'auto-form-request',
      autoFormId: '2',
      autoFormRequest: req2,
      onBack,
    });
    await waitFor(() => expect(req2).toHaveBeenCalledTimes(1));

    const resetBtn = getByRole('button', { name: 'Reset Form' });
    await fireEvent.click(resetBtn);
    expect(onBack).not.toHaveBeenCalled();
  });

  it('ProField/FieldRenderer/DateField handle option actions, multiselect valueEnum, i18n locale, and time display', async () => {
    const actionClick = vi.fn();
    const optRes = render(ProField, {
      valueType: 'option',
      fieldProps: { actions: [{ label: 'Inspect', onClick: actionClick }] },
    });
    const inspectBtn = optRes.getByRole('button', { name: 'Inspect' });
    await fireEvent.click(inspectBtn);
    expect(actionClick).toHaveBeenCalledTimes(1);
    cleanup();

    const multiRes = render(FieldRenderer, {
      field: {
        key: 'roles',
        label: 'Roles',
        type: 'multiselect',
        valueEnum: { admin: { text: 'Admin' }, user: { text: 'User' } },
      },
      value: ['admin'],
      onchange: () => {},
    });
    expect(multiRes.container.textContent).toContain('Admin');
    expect(multiRes.container.textContent).toContain('User');
    cleanup();

    const zhDate = render(DateField, { value: '2026-05-01T10:30:45Z', format: 'month', locale: 'zh-CN' });
    expect(zhDate.container.textContent).toContain('2026');
    cleanup();

    const defaultDate = render(DateField, { value: '2026-05-01T10:30:45Z', format: 'month' });
    expect(defaultDate.container.textContent).toContain('2026');
    cleanup();

    const timeDisp = render(FieldDisplay, { type: 'time', value: '10:30:45' });
    expect(timeDisp.container.textContent).toContain('10:30:45');
  });

  it('ProDescriptions renders 82 as 82%, supports Ant editable object & local update, and bordered grid', async () => {
    const onSave = vi.fn();
    const { container, getByRole } = render(ProDescriptions, {
      bordered: true,
      columns: 2,
      editable: { onSave },
      items: [
        { key: 'rate', label: 'Completion', valueType: 'percent', value: 82 },
        { key: 'title', label: 'Project', value: 'Initial Title' },
        { key: 'status', label: 'Status', valueType: 'select', value: 'open', valueEnum: { open: { text: 'Open' }, closed: { text: 'Closed' } } },
      ],
    });
    expect(container.textContent).toContain('82%');
    expect(container.textContent).not.toContain('8,200');

    const editBtn = getByRole('button', { name: /Edit Project/i });
    await fireEvent.click(editBtn);
    const input = container.querySelector('input[aria-label="Project"]') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Updated Title' } });
    await fireEvent.click(getByRole('button', { name: /Save/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    await waitFor(() => expect(container.textContent).toContain('Updated Title'));
  });

  it('ItemList keeps deselect-all empty with defaultSelectedRowKeys, renders full pagination and metas', async () => {
    const clearSpy = vi.fn();
    const { container } = render(ItemList, {
      dataSource: [
        { id: '1', title: 'Alpha', status: 'active', type: 'bug' },
        { id: '2', title: 'Beta', status: 'closed', type: 'feat' },
      ],
      metas: {
        title: { render: createRawSnippet(() => ({ render: () => '<span data-custom-title>RenderedTitle</span>' })) },
        status: { dataIndex: 'status', valueEnum: { active: { text: 'Active', status: 'success' } } },
        type: { dataIndex: 'type' },
      },
      rowSelection: { defaultSelectedRowKeys: ['1'], onChange: clearSpy },
      pagination: { hideOnSinglePage: false, showQuickJumper: true, pageSize: 10 },
      batchActions: createRawSnippet<[{ selectedKeys: string[]; clear: () => void }]>((ctx) => ({
        render: () => `<button type="button" data-clear-sel>Clear</button>`,
        setup: (el) => {
          const handler = () => ctx().clear();
          el.addEventListener('click', handler);
          return () => el.removeEventListener('click', handler);
        },
      })),
    });

    expect(container.querySelector('[data-custom-title]')).toBeTruthy();
    expect(container.querySelector('[data-list-item-status="success"]')).toBeTruthy();
    expect(container.querySelector('.svadmin-list-pagination')).toBeTruthy();

    await waitFor(() => expect(container.querySelector('[data-svadmin-prolist-batch-bar]')).toBeTruthy());
    await fireEvent.click(container.querySelector('[data-clear-sel]') as HTMLButtonElement);
    await waitFor(() => expect(container.querySelector('[data-svadmin-prolist-batch-bar]')).toBeNull());
  });

  it('PageContainer puts non-sticky footer after body, wraps watermark, and supports ContentPageShell enhancements', () => {
    const { container } = render(R5TestHost, { scenario: 'pagecontainer-footer-watermark' });
    const header = container.querySelector('.svadmin-page-header') as HTMLElement;
    const body = container.querySelector('[data-svadmin-page-content]') as HTMLElement;
    const footer = container.querySelector('.svadmin-page-footer') as HTMLElement;
    expect(header.contains(footer)).toBe(false);
    expect(body.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector('[data-svadmin-watermark-wrapper]')?.contains(header)).toBe(true);
    expect(container.querySelector('[data-slot="page-extra-content"]')?.textContent).toContain('Header Extra Content');
    cleanup();

    const shellRes = render(ContentPageShell, {
      title: 'Docs',
      breadcrumbs: [{ label: 'Home', href: '/home' }, { label: 'Guide' }],
      backIcon: true,
      watermark: { content: 'INTERNAL' },
      tabs: [{ key: 'a', label: 'Tab A' }, { key: 'b', label: 'Tab B' }],
      children: createRawSnippet(() => ({ render: () => '<div>Body</div>' })),
    });
    expect(shellRes.container.querySelector('a[href="/home"]')).toBeTruthy();
    expect(shellRes.container.querySelector('[role="tablist"]')).toBeTruthy();
  });

  it('ProCard supports bottom/left/ARIA tabs, auto-registered TabPane, numeric wrap grid, StatisticCard, CheckCard, and TagSelect', async () => {
    const bottomCard = render(R5TestHost, { scenario: 'procard-tabs-bottom' });
    const tablist = bottomCard.container.querySelector('[role="tablist"]') as HTMLElement;
    expect(tablist.getAttribute('data-tab-position')).toBe('bottom');
    const tabs = bottomCard.container.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(2);
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
    await fireEvent.click(tabs[1] as HTMLElement);
    expect(tabs[1]?.getAttribute('aria-selected')).toBe('true');
    expect(bottomCard.container.textContent).toContain('Second Panel Content');
    cleanup();

    const wrapCard = render(R5TestHost, { scenario: 'procard-wrap-colspan' });
    expect(wrapCard.container.querySelector('.grid-cols-24')).toBeTruthy();
    cleanup();

    const statRes = render(R5TestHost, { scenario: 'statistic-card' });
    expect(statRes.container.textContent).toContain('126,560.00');
    expect(statRes.container.querySelector('[data-statistic-status="success"]')).toBeTruthy();
    expect(statRes.container.querySelector('[data-statistic-operation]')?.textContent).toContain('View details');
    expect(statRes.container.querySelector('[data-testid="stat-icon"]')).toBeTruthy();
    cleanup();

    const checkRes = render(R5TestHost, { scenario: 'check-card' });
    expect(checkRes.container.querySelector('[data-size="large"]')).toBeTruthy();
    expect(checkRes.container.querySelector('[data-check-card-avatar] img')?.getAttribute('src')).toBe('https://example.com/plan.png');
    cleanup();

    const tagRes = render(TagSelect, {
      options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
    });
    expect(tagRes.container.querySelector('[data-svadmin-tag-select-toggle]')).toBeNull();
  });
});
