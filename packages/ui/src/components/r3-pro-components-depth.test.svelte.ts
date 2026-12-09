import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { flushSync, createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FieldDefinition } from '@svadmin/core';
import { createListState } from './list-state.svelte.js';
import type { AutoTableActionRef } from './auto-table-enhancements.js';
import type { AutoTableFormRef } from './auto-table-types.js';
import type { ProFormInstance } from './pro-form/pro-form-context.svelte.js';
import TestHost from './r3-pro-components-depth.test-host.svelte';
import LoginForm from './LoginForm.svelte';
import LoginFormPage from './LoginFormPage.svelte';
import JsonSchemaForm from './JsonSchemaForm.svelte';
import QueryFilter from './QueryFilter.svelte';
import StepsForm from './StepsForm.svelte';
import EditableTable from './EditableTable.svelte';
import AutoTable from './AutoTable.svelte';
import ItemList from './ItemList.svelte';

describe('Batch R3-3 ProComponents Depth', () => {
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
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('list-state uses type-aware filter operators and supports commitSearch', () => {
    const typedFields: FieldDefinition[] = [
      { key: 'title', label: 'Title', type: 'text', filterable: true, searchable: true },
      { key: 'status', label: 'Status', type: 'select', filterable: true, options: [{ label: 'Open', value: 'open' }] },
      { key: 'active', label: 'Active', type: 'boolean', filterable: true },
      { key: 'tags', label: 'Tags', type: 'multiselect', filterable: true },
      { key: 'budget', label: 'Budget', type: 'digitRange', filterable: true },
    ];
    let model!: ReturnType<typeof createListState>;
    const dispose = $effect.root(() => {
      model = createListState({
        fields: () => typedFields,
        defaultPageSize: () => 10,
        defaultSort: () => undefined,
        externalPagination: () => undefined,
        externalSorters: () => undefined,
        initialURLState: {},
        initialViewState: undefined,
        syncWithLocation: () => false,
        writeURLState: () => {},
        onDirty: () => {},
      });
    });
    flushSync();

    model.setFilterValue('title', 'alpha');
    model.setFilterValue('status', 'open');
    model.setFilterValue('active', 'true');
    model.setFilterValue('tags', JSON.stringify(['a', 'b']));
    model.setFilterValue('budget', JSON.stringify([10, 50]));
    expect(model.captureState().filters).toEqual([
      { field: 'title', operator: 'contains', value: 'alpha' },
      { field: 'status', operator: 'eq', value: 'open' },
      { field: 'active', operator: 'eq', value: true },
      { field: 'tags', operator: 'in', value: ['a', 'b'] },
      { field: 'budget', operator: 'between', value: [10, 50] },
    ]);

    model.setFilterValue('budget', JSON.stringify([10, null]));
    expect(model.captureState().filters.at(-1)).toEqual({ field: 'budget', operator: 'gte', value: 10 });

    model.pagination = { current: 3, pageSize: 10 };
    model.commitSearch('urgent');
    expect(model.appliedSearchText).toBe('urgent');
    expect(model.pagination.current).toBe(1);
    dispose();
  });

  it('AutoTable restores/persists columnsState, supports ghost/tableExtraRender/dragSortKey/actionRef/formRef and cancels unsaved ghost row cleanly', async () => {
    const onColumnsChange = vi.fn();
    let capturedActionRef: AutoTableActionRef | undefined;
    let capturedFormRef: AutoTableFormRef | undefined;

    sessionStorage.setItem('orders-cols', JSON.stringify({
      lockedNote: { show: false, order: 0 },
      priority: { show: true, fixed: 'right', order: 1 },
      name: { show: true, order: 2 },
    }));

    const view = render(TestHost, {
      props: {
        scenario: 'autotable-depth',
        columnsState: {
          persistenceKey: 'orders-cols',
          persistenceType: 'sessionStorage',
          onChange: onColumnsChange,
        },
        onActionRef: (ref) => { capturedActionRef = ref; },
        onTableFormRef: (ref) => { capturedFormRef = ref; },
      },
    });

    await waitFor(() => {
      expect(view.container.textContent).toContain('Alpha');
    });

    expect(view.container.querySelector('[data-svadmin-component="AutoTable"]')?.getAttribute('data-ghost')).toBe('true');
    expect(view.container.querySelector('[data-autotable-extra-banner]')?.textContent).toContain('Extra Total: 2');
    // lockedNote hidden via restored columnsState
    expect(view.container.querySelector('td[data-svadmin-field="lockedNote"]')).toBeNull();
    // dragSortKey="priority" renders drag handle inside priority column
    const priorityHandle = view.container.querySelector('td[data-svadmin-field="priority"] [data-drag-sort-key="priority"]');
    expect(priorityHandle).toBeTruthy();

    // Test pinning triggers columnsState persistence
    capturedActionRef?.setColumnPinning({ left: ['name'], right: [] });
    await waitFor(() => {
      expect(onColumnsChange).toHaveBeenCalled();
    });
    const persisted = JSON.parse(sessionStorage.getItem('orders-cols') ?? '{}') as Record<string, { fixed?: string }>;
    expect(persisted['name']?.fixed).toBe('left');

    // Test recordCreatorProps adds draft row, and cancelling removes the unsaved ghost row cleanly
    const creatorBtn = view.container.querySelector<HTMLButtonElement>('[data-editable-creator]');
    if (!creatorBtn) throw new Error('Expected creator button');
    await fireEvent.click(creatorBtn);

    await waitFor(() => {
      expect(view.container.querySelector('tr[data-row-id="draft-1"]')).toBeTruthy();
      expect(view.container.querySelector('tr[data-row-id="draft-1"] input[placeholder="Enter row name"]')).toBeTruthy();
    });

    const cancelDraftBtn = view.container.querySelector<HTMLButtonElement>('[data-editable-cancel="draft-1"]');
    if (!cancelDraftBtn) throw new Error('Expected cancel button for draft-1');
    await fireEvent.click(cancelDraftBtn);

    await waitFor(() => {
      expect(view.container.querySelector('tr[data-row-id="draft-1"]')).toBeNull();
    });

    // Test actionRef startEditable respects editable: false on lockedNote and cancelEditable exits cleanly
    capturedActionRef?.startEditable('1');
    await waitFor(() => {
      expect(view.container.querySelector('tr[data-row-id="1"] [data-svadmin-editable-cell="name"]')).toBeTruthy();
    });
    capturedActionRef?.cancelEditable('1');
    await waitFor(() => {
      expect(view.container.querySelector('tr[data-row-id="1"] [data-svadmin-editable-cell="name"]')).toBeNull();
    });
    expect(capturedFormRef).toBeTruthy();
  });

  it('EditableTable cancels newly added unsaved row cleanly and localizes strings', async () => {
    const onchange = vi.fn();
    const view = render(EditableTable, {
      props: {
        editableMode: 'single',
        recordCreatorProps: { position: 'bottom', text: 'Create Line' },
        columns: [{ key: 'title', label: 'Title', type: 'text', required: true }],
        data: [{ id: 'row-1', title: 'Existing' }],
        onchange,
      },
    });

    await fireEvent.click(view.getByText('Create Line'));
    expect(view.container.querySelectorAll('tbody tr')).toHaveLength(2);
    const cancelButtons = view.container.querySelectorAll<HTMLButtonElement>('button[aria-label="Cancel"], button[aria-label="取消"]');
    const lastCancel = cancelButtons[cancelButtons.length - 1];
    if (!lastCancel) throw new Error('Expected cancel button on newly created row');
    await fireEvent.click(lastCancel);
    await waitFor(() => {
      expect(view.container.querySelectorAll('tbody tr')).toHaveLength(1);
    });
  });

  it('AutoTable supports manualRequest in useList mode and pollingInterval in request mode', async () => {
    const listSpy = vi.fn();
    let actionRef: AutoTableActionRef | undefined;
    render(TestHost, {
      props: {
        scenario: 'autotable-manual-uselist',
        onListSpy: listSpy,
        onActionRef: (ref) => { actionRef = ref; },
      },
    });
    await new Promise((r) => setTimeout(r, 40));
    expect(listSpy).not.toHaveBeenCalled();

    await actionRef?.reload();
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledTimes(1);
    });

    cleanup();
    vi.useFakeTimers();
    const pollRequest = vi.fn(async () => ({ data: [{ id: 'p1', name: 'Polled' }], total: 1 }));
    render(AutoTable, {
      props: {
        resourceName: 'polled',
        syncWithLocation: false,
        fieldDefs: [{ key: 'name', label: 'Name', type: 'text' }],
        pollingInterval: 1000,
        pollingInBackground: true,
        request: pollRequest,
      },
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(pollRequest).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1050);
    expect(pollRequest.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('ProForm supports convertValue, transform, syncToInitialValues, onFinishFailed, blur validation, formRef, and nested context widgets', async () => {
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    const onGetCaptcha = vi.fn();
    let formRef: ProFormInstance | undefined;

    const view = render(TestHost, {
      props: {
        scenario: 'proform-depth',
        initialValues: { title: '  hello  ', phone: '13800001111' },
        syncToInitialValues: true,
        onFinish,
        onFinishFailed,
        onFormRef: (f) => { formRef = f; },
        onGetCaptcha,
      },
    });

    // convertValue trimmed initial value
    const titleInput = view.container.querySelector<HTMLInputElement>('input[name="title"]');
    expect(titleInput?.value).toBe('hello');

    // Blur validation on empty required field (ProFormCaptcha)
    const codeInput = view.container.querySelector<HTMLInputElement>('input[name="code"]');
    if (!codeInput) throw new Error('Expected captcha input');
    await fireEvent.focusOut(codeInput);
    await waitFor(() => {
      expect(onFinishFailed).not.toHaveBeenCalled();
      expect(view.container.querySelector('[data-pro-form-error]')).toBeTruthy();
    });

    // Submitting invalid form calls onFinishFailed
    await formRef?.submit();
    expect(onFinishFailed).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();

    // Trigger captcha resolves phoneName from ProFormContext
    const captchaBtn = view.container.querySelector<HTMLButtonElement>('[data-svadmin-captcha-trigger]');
    if (!captchaBtn) throw new Error('Expected captcha button');
    await fireEvent.click(captchaBtn);
    expect(onGetCaptcha).toHaveBeenCalledWith('13800001111');

    // Fill required captcha and submit -> transform uppercases title
    await fireEvent.input(codeInput, { target: { value: '123456' } });
    await formRef?.submit();
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ title: 'HELLO', code: '123456' }));

    // syncToInitialValues updates values when initialValues changes
    await view.rerender({
      scenario: 'proform-depth',
      initialValues: { title: '  synced  ', phone: '13900002222' },
      syncToInitialValues: true,
      onFinish,
      onFinishFailed,
      onFormRef: (f) => { formRef = f; },
      onGetCaptcha,
    });
    expect(view.container.querySelector<HTMLInputElement>('input[name="title"]')?.value).toBe('synced');
  });

  it('supports ProFormList, ProFormDateTimeRangePicker, ProFormTimeRangePicker, LoginForm, and LoginFormPage', async () => {
    const onFinish = vi.fn();
    const listView = render(TestHost, {
      props: {
        scenario: 'proform-list-pickers',
        initialValues: {
          windowRange: { start: '2026-01-01T08:00', end: '2026-01-02T18:00' },
          shiftRange: { start: '09:00:00', end: '17:00:00' },
        },
        onFinish,
      },
    });
    expect(listView.container.querySelector('[data-svadmin-component="ProFormList"]')).toBeTruthy();
    expect(listView.container.querySelector('[data-always-show-label-text="true"]')?.textContent).toContain('Contacts #1');
    expect(listView.container.textContent).toContain('Add Contact');
    expect(listView.container.querySelector('[data-svadmin-component="TimeRangePicker"]')).toBeTruthy();

    // Readonly mode formats pickers cleanly
    await listView.rerender({
      scenario: 'proform-list-pickers',
      readonly: true,
      initialValues: {
        windowRange: { start: '2026-01-01T08:00', end: '2026-01-02T18:00' },
        shiftRange: { start: '09:00:00', end: '17:00:00' },
      },
    });
    expect(listView.container.textContent).toContain('09:00:00 ~ 17:00:00');

    cleanup();
    const onLoginFinish = vi.fn();
    const loginView = render(LoginForm, {
      props: {
        title: 'SVAdmin Pro',
        subTitle: 'Enterprise Portal',
        message: 'Check credentials',
        onFinish: onLoginFinish,
      },
    });
    expect(loginView.container.textContent).toContain('SVAdmin Pro');
    expect(loginView.container.querySelector('[data-login-form-message]')?.textContent).toContain('Check credentials');
    const userInput = loginView.container.querySelector<HTMLInputElement>('input[name="username"]');
    const passInput = loginView.container.querySelector<HTMLInputElement>('input[name="password"]');
    if (!userInput || !passInput) throw new Error('Expected login inputs');
    await fireEvent.input(userInput, { target: { value: 'admin' } });
    await fireEvent.input(passInput, { target: { value: 'secret' } });
    const loginSubmit = loginView.container.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!loginSubmit) throw new Error('Expected submit button');
    await fireEvent.click(loginSubmit);
    await waitFor(() => {
      expect(onLoginFinish).toHaveBeenCalledWith(expect.objectContaining({ username: 'admin', password: 'secret' }));
    });

    cleanup();
    const pageView = render(LoginFormPage, {
      props: {
        title: 'Cloud Workspace',
        activityConfig: { title: 'Release v2', subTitle: 'New ProComponents', actionText: 'Learn more' },
      },
    });
    expect(pageView.container.querySelector('[data-svadmin-component="LoginFormPage"]')).toBeTruthy();
    expect(pageView.container.querySelector('[data-login-page-activity]')?.textContent).toContain('Release v2');
  });

  it('ConfigProvider valueTypeMap customizes FieldRenderer & ProDescriptions', () => {
    const view = render(TestHost, {
      props: { scenario: 'config-value-type-map' },
    });
    expect(view.container.querySelector('[data-custom-vt-read]')?.textContent).toBe('CUSTOM:alpha');
    expect(view.container.querySelector<HTMLInputElement>('[data-custom-vt-edit]')?.value).toBe('beta');
    expect(view.container.querySelector('[data-svadmin-component="ProDescriptions"]')?.textContent).toContain('CUSTOM:gamma');
  });

  it('JsonSchemaForm supports ModalForm portal submission, Embed layoutType, and columns[] BetaSchemaForm schema', async () => {
    const onSubmitModal = vi.fn();
    render(JsonSchemaForm, {
      props: {
        layoutType: 'ModalForm',
        open: true,
        title: 'Create via Portal',
        columns: [
          { title: 'Project Name', dataIndex: 'projectName', valueType: 'text', required: true, initialValue: 'Apollo' },
        ],
        onsubmit: onSubmitModal,
      },
    });
    const portalSubmitBtn = document.body.querySelector<HTMLButtonElement>('[data-svadmin-schema-layout="ModalForm"] button[type="submit"]');
    if (!portalSubmitBtn) throw new Error('Expected portal submit button');
    expect(portalSubmitBtn.getAttribute('form')).toBeTruthy();
    await fireEvent.click(portalSubmitBtn);
    await waitFor(() => {
      expect(onSubmitModal).toHaveBeenCalledWith({ projectName: 'Apollo' });
    });

    cleanup();
    const embedView = render(JsonSchemaForm, {
      props: {
        layoutType: 'Embed',
        columns: [
          { title: 'Code', dataIndex: 'code', valueType: 'text', initialValue: 'X1' },
        ],
      },
    });
    expect(embedView.container.querySelector('form')).toBeNull();
    expect(embedView.container.querySelector('[data-layout-type="Embed"]')).toBeTruthy();
    expect(embedView.container.querySelector<HTMLInputElement>('input[name="code"]')?.value).toBe('X1');
  });

  it('QueryFilter counts real fields accurately and StepsForm blocks invalid step advancement', async () => {
    const qfView = render(QueryFilter, {
      props: {
        cols: 3,
        defaultCollapsed: true,
        children: createRawSnippet(() => ({
          render: () => '<div><div data-svadmin-pro-field="a">A</div><div data-svadmin-pro-field="b">B</div></div>',
        })),
      },
    });
    const host = qfView.container.querySelector('.svadmin-query-filter-items');
    expect(host?.getAttribute('data-total-fields')).toBe('2');
    expect(host?.getAttribute('data-hidden-fields')).toBe('0');
    // Only 2 fields for 3 cols -> fits on first row, so collapse button is hidden
    expect(qfView.container.querySelector('.svadmin-btn-collapse')).toBeNull();

    cleanup();
    const onFinish = vi.fn();
    const stepsView = render(StepsForm, {
      props: {
        steps: [
          { title: 'Account', fields: ['username'], fieldDefinitions: [{ key: 'username', label: 'Username', type: 'text', required: true }] },
          { title: 'Profile', fields: ['bio'], fieldDefinitions: [{ key: 'bio', label: 'Bio', type: 'text', required: true }] },
        ],
        onFinish,
      },
    });
    const nextBtn = stepsView.container.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!nextBtn) throw new Error('Expected next button');
    await fireEvent.click(nextBtn);
    // Blocked on step 0 because username is required
    expect(stepsView.container.textContent).toContain('1 / 2');

    const userField = stepsView.container.querySelector<HTMLInputElement>('input[name="username"]');
    if (!userField) throw new Error('Expected username input');
    await fireEvent.input(userField, { target: { value: 'alice' } });
    await fireEvent.click(nextBtn);
    await waitFor(() => {
      expect(stepsView.container.textContent).toContain('2 / 2');
    });

    const bioField = stepsView.container.querySelector<HTMLInputElement>('input[name="bio"]');
    if (!bioField) throw new Error('Expected bio input');
    await fireEvent.input(bioField, { target: { value: 'Engineer' } });
    const saveBtn = stepsView.container.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!saveBtn) throw new Error('Expected save button');
    await fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(onFinish).toHaveBeenCalledWith({ username: 'alice', bio: 'Engineer' });
    });
  });

  it('ModalForm, DrawerForm, and ModalStepsForm respect submitter options', async () => {
    const view = render(TestHost, {
      props: {
        scenario: 'modal-drawer-submitter',
        modalOpen: true,
        drawerOpen: true,
        modalStepsOpen: true,
        submitterMode: 'custom',
      },
    });
    expect(document.body.querySelectorAll('[data-custom-modal-submit]').length).toBe(2);

    await view.rerender({
      scenario: 'modal-drawer-submitter',
      modalOpen: true,
      drawerOpen: false,
      modalStepsOpen: false,
      submitterMode: 'props',
    });
    const dialogButtons = Array.from(document.body.querySelectorAll('[role="dialog"] button[type="submit"]'));
    expect(dialogButtons.some((b) => b.hasAttribute('disabled'))).toBe(true);

    await view.rerender({
      scenario: 'modal-drawer-submitter',
      modalOpen: true,
      drawerOpen: false,
      modalStepsOpen: true,
      submitterMode: 'false',
    });
    expect(document.body.querySelector('[role="dialog"] button[type="submit"]')).toBeNull();
  });

  it('ProCard, ProDescriptions, ItemList, and PageContainer cover R3-3 depth features', async () => {
    const cardView = render(TestHost, { props: { scenario: 'procard-split-inner' } });
    const leftSplit = cardView.container.querySelector('[data-testid="left-split"]');
    expect(leftSplit?.getAttribute('style')).toContain('flex-basis: 25%');
    expect(leftSplit?.getAttribute('style')).toContain('max-width: 25%');
    expect(leftSplit?.getAttribute('style')).toContain('min-height: 80px');
    expect(cardView.container.querySelector('[data-card-type="inner"]')).toBeTruthy();

    cleanup();
    const descView = render(TestHost, { props: { scenario: 'prodescriptions-depth' } });
    expect(descView.container.textContent).toContain('Jane Doe');
    expect(descView.container.textContent).toContain('Shanghai');
    expect(descView.container.textContent).toContain('2,500');
    expect(descView.container.querySelector('[data-descriptions-tooltip="userName"]')).toBeTruthy();
    expect(descView.container.querySelector('[data-desc-custom-render]')?.textContent).toBe('Rendered:enterprise');

    cleanup();
    const pageView = render(TestHost, { props: { scenario: 'pagecontainer-route' } });
    await waitFor(() => {
      expect(pageView.container.querySelector('header.svadmin-page-header')).toBeTruthy();
    });
    const header = pageView.container.querySelector('header.svadmin-page-header');
    expect(header?.getAttribute('style')).toContain('top: 48px');
    expect(header?.textContent).toContain('Orders Management');

    cleanup();
    const onMetaAction = vi.fn();
    const onRowSel = vi.fn();
    const listView = render(TestHost, {
      props: {
        scenario: 'itemlist-depth',
        onMetaAction,
        onRowSelectionChange: onRowSel,
      },
    });
    expect(listView.container.querySelector('[data-svadmin-prolist-toolbar]')?.textContent).toContain('Cluster Nodes');
    const searchInput = listView.container.querySelector<HTMLInputElement>('[data-svadmin-prolist-search]');
    if (!searchInput) throw new Error('Expected search input');
    await fireEvent.input(searchInput, { target: { value: 'k8s' } });
    await waitFor(() => {
      expect(listView.container.textContent).toContain('Alpha Node');
      expect(listView.container.textContent).not.toContain('Beta Node');
    });
    const actionBtn = listView.container.querySelector<HTMLButtonElement>('[data-list-meta-action="restart"]');
    if (!actionBtn) throw new Error('Expected clickable meta action button');
    await fireEvent.click(actionBtn);
    expect(onMetaAction).toHaveBeenCalledWith({ key: 'restart', label: 'Restart' });

    const firstCheckbox = listView.container.querySelector<HTMLElement>('[data-list-item-id="i1"] [role="checkbox"]');
    if (!firstCheckbox) throw new Error('Expected rowSelection checkbox');
    await fireEvent.click(firstCheckbox);
    expect(onRowSel).toHaveBeenCalledWith(['i1']);

    // Standalone ItemList virtual windowing with virtual + itemHeight + viewportHeight
    cleanup();
    const manyItems = Array.from({ length: 30 }, (_, idx) => ({ id: `v-${idx}`, title: `Virtual ${idx}` }));
    const virtualView = render(ItemList, {
      props: {
        items: manyItems,
        virtual: true,
        itemHeight: 40,
        viewportHeight: 160,
      },
    });
    expect(virtualView.container.querySelector('[data-list-virtual="true"]')).toBeTruthy();
    expect(virtualView.container.querySelectorAll('[data-list-item-id]').length).toBeLessThan(30);
  });
});
