import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import R7Host from './pro-form/r7-4b-pro-form.test-host.svelte';
import BetaSchemaForm from './BetaSchemaForm.svelte';
import SearchTableTemplate from './templates/SearchTableTemplate.svelte';
import TemplatePageShell from './templates/TemplatePageShell.svelte';
import type { BetaSchemaColumn } from './beta-schema-columns.js';
import type { ProFormInstance } from './pro-form/pro-form-context.svelte.js';

describe('Wave R7-4B ProForm, StepsForm, FieldSet, Dependency, Modal/Drawer & BetaSchemaForm', () => {
  afterEach(() => {
    cleanup();
  });

  it('keeps inactive step rules, convertValue, transforms, and progressbar aria-label in StepsForm', async () => {
    const onFinish = vi.fn();
    const view = render(R7Host, {
      props: { scenario: 'steps-inactive-rules', onFinish },
    });

    const progress = view.container.querySelector('[role="progressbar"]');
    expect(progress?.getAttribute('aria-label')).toBeTruthy();

    // Inactive steps remain mounted (hidden) when destroyInactiveStep defaults to false
    const stepTwoEl = view.container.querySelector('[data-step-name="s2"]');
    const stepThreeEl = view.container.querySelector('[data-step-name="s3"]');
    expect(stepTwoEl?.hasAttribute('hidden')).toBe(true);
    expect(stepThreeEl?.hasAttribute('hidden')).toBe(true);

    // ProFormDependency inside StepsForm receives current values
    expect(view.getByTestId('step-dep-value').textContent).toBe('DepFirst:ok');

    // convertValue ran on Step 3 even while Step 3 was inactive
    const thirdInput = view.container.querySelector<HTMLInputElement>('input[name="third"]');
    expect(thirdInput?.value).toBe('raw');

    // Attempting to skip from Step 1 to Step 3 validates Step 2 and stops on Step 2
    const stepButtons = view.container.querySelectorAll<HTMLButtonElement>('[aria-current], button');
    const step3Btn = Array.from(stepButtons).find((btn) => btn.textContent?.includes('Step 3'));
    if (!step3Btn) throw new Error('Expected Step 3 button');
    await fireEvent.click(step3Btn);

    await waitFor(() => {
      const s2 = view.container.querySelector('[data-step-name="s2"]');
      expect(s2?.hasAttribute('hidden')).toBe(false);
    });
    expect(view.container.textContent).toContain('Second is required');

    // Fill Step 2 and advance to Step 3, then submit: transforms run on all steps
    const secondInput = view.container.querySelector<HTMLInputElement>('input[name="second"]');
    if (!secondInput) throw new Error('Expected second input');
    await fireEvent.input(secondInput, { target: { value: '  beta  ' } });

    await fireEvent.click(step3Btn);
    await waitFor(() => {
      const s3 = view.container.querySelector('[data-step-name="s3"]');
      expect(s3?.hasAttribute('hidden')).toBe(false);
    });

    const saveBtn = view.getByRole('button', { name: /Save|保存/i });
    await fireEvent.click(saveBtn);
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toEqual({
      first: 'ok',
      second: 'BETA',
      third: 'done:raw',
    });
  });

  it('unmounts inactive steps when destroyInactiveStep={true}', () => {
    const view = render(R7Host, { props: { scenario: 'steps-destroy-inactive' } });
    expect(view.container.querySelector('[data-step-name="a"]')).toBeTruthy();
    expect(view.container.querySelector('[data-step-name="b"]')).toBeNull();
  });

  it('strips prefix in ProFormFieldSet errors and forwards layout + path accessors', async () => {
    let formApi: ProFormInstance | undefined;
    const view = render(R7Host, {
      props: {
        scenario: 'fieldset-errors-layout',
        onFormRef: (api: ProFormInstance) => {
          formApi = api;
        },
      },
    });

    const fieldset = view.container.querySelector('[data-svadmin-component="ProFormFieldSet"]');
    expect(fieldset?.getAttribute('data-name')).toBe('nested.range');
    const firstLabel = view.container.querySelector<HTMLLabelElement>('label');
    expect(firstLabel?.getAttribute('style')).toContain('120px');
    expect(firstLabel?.className).toContain('sm:text-end');

    const submitBtn = view.getByRole('button', { name: /Submit|提交/i });
    await fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(view.container.textContent).toContain('Slot 0 missing');
      expect(view.container.textContent).toContain('Slot 1 missing');
    });

    formApi?.setFieldValue(['nested', 'range'], ['min-a', 'max-b']);
    expect(formApi?.getFieldValue(['nested', 'range'])).toEqual(['min-a', 'max-b']);
  });

  it('scopes FormDependency inside ProFormList rows and supports nested NamePath dependencies', async () => {
    const remoteCitySpy = vi.fn(async (params?: Record<string, unknown>) => [
      { label: `City-${String(params?.['user.role'] ?? '')}`, value: `c-${String(params?.['user.role'] ?? '')}` },
    ]);

    const listView = render(R7Host, { props: { scenario: 'list-dependency-row' } });
    expect(listView.getByTestId('row-dep-0').textContent).toBe('local');
    expect(listView.getByTestId('row-dep-1').textContent).toBe('remote');
    listView.unmount();

    const nestedView = render(R7Host, {
      props: { scenario: 'nested-namepath-dep', onRemoteCityRequest: remoteCitySpy },
    });
    expect(nestedView.getByTestId('dep-array-path').textContent).toBe('ArrayRole:viewer');
    expect(nestedView.getByTestId('dep-dot-path').textContent).toBe('DotRole:viewer');
    await waitFor(() => expect(remoteCitySpy).toHaveBeenCalledWith({ 'user.role': 'viewer' }));
  });

  it('resets reactive values/errors on reopen when resetOnOpen={true} & destroyOnClose={false} and syncs initialValues', async () => {
    let modalForm: ProFormInstance | undefined;
    const modalView = render(R7Host, {
      props: {
        scenario: 'modal-reset-sync',
        open: true,
        initialValues: { title: 'Initial Modal' },
        onFormRef: (inst: ProFormInstance) => { modalForm = inst; },
      },
    });

    const modalInput = document.body.querySelector<HTMLInputElement>('[data-slot="dialog-content"] input[name="title"]');
    if (!modalInput) throw new Error('Expected modal title input');
    await fireEvent.input(modalInput, { target: { value: '' } });
    const submitModalBtn = document.body.querySelector<HTMLButtonElement>('[data-slot="dialog-content"] button[type="submit"]');
    if (!submitModalBtn) throw new Error('Expected modal submit');
    await fireEvent.click(submitModalBtn);
    await waitFor(() => expect(document.body.textContent).toContain('Modal Title is required'));

    await modalView.rerender({
      scenario: 'modal-reset-sync',
      open: false,
      initialValues: { title: 'Initial Modal' },
      onFormRef: (inst: ProFormInstance) => { modalForm = inst; },
    });
    await modalView.rerender({
      scenario: 'modal-reset-sync',
      open: true,
      initialValues: { title: 'Synced Modal' },
      onFormRef: (inst: ProFormInstance) => { modalForm = inst; },
    });

    await waitFor(() => {
      expect(modalForm?.getFieldValue('title')).toBe('Synced Modal');
      expect(document.body.textContent).not.toContain('Modal Title is required');
    });
    modalView.unmount();

    let drawerForm: ProFormInstance | undefined;
    const drawerView = render(R7Host, {
      props: {
        scenario: 'drawer-reset-sync',
        open: true,
        initialValues: { title: 'Initial Drawer' },
        onFormRef: (inst: ProFormInstance) => { drawerForm = inst; },
      },
    });
    const drawerInput = document.body.querySelector<HTMLInputElement>('[data-slot="sheet-content"] input[name="title"]');
    if (!drawerInput) throw new Error('Expected drawer title input');
    await fireEvent.input(drawerInput, { target: { value: 'Dirty Drawer' } });
    await drawerView.rerender({
      scenario: 'drawer-reset-sync',
      open: false,
      initialValues: { title: 'Initial Drawer' },
      onFormRef: (inst: ProFormInstance) => { drawerForm = inst; },
    });
    await drawerView.rerender({
      scenario: 'drawer-reset-sync',
      open: true,
      initialValues: { title: 'Initial Drawer' },
      onFormRef: (inst: ProFormInstance) => { drawerForm = inst; },
    });
    await waitFor(() => expect(drawerForm?.getFieldValue('title')).toBe('Initial Drawer'));
  });

  it('supports dependency name filtering, QueryFilter colSize/groupMeta, StepsForm subTitle/current/stepsRender, and ProFormList in BetaSchemaForm', async () => {
    const depModeSpy = vi.fn((vals: Record<string, unknown>) =>
      vals['mode'] === 'vip' ? [{ title: 'VIP Code', dataIndex: 'vipCode', valueType: 'text' }] : [],
    );

    const depColumns: BetaSchemaColumn[] = [
      { title: 'Mode', dataIndex: 'mode', valueType: 'text', initialValue: 'std' },
      { title: 'Unrelated', dataIndex: 'unrelated', valueType: 'text', initialValue: 'x' },
      { valueType: 'dependency', name: ['mode'], columns: depModeSpy },
      {
        title: 'Items',
        dataIndex: 'items',
        valueType: 'formList',
        alwaysShowItemLabel: true,
        creatorButtonProps: { creatorButtonText: 'Add Line' },
        initialValue: [{ sku: 'SKU-1' }],
        columns: [{ title: 'SKU', dataIndex: 'sku', valueType: 'text' }],
      },
    ];

    const schemaView = render(BetaSchemaForm, {
      props: { layoutType: 'Form', columns: depColumns },
    });
    const initialCalls = depModeSpy.mock.calls.length;

    const unrelatedInput = schemaView.container.querySelector<HTMLInputElement>('input[name="unrelated"]');
    if (!unrelatedInput) throw new Error('Expected unrelated input');
    await fireEvent.input(unrelatedInput, { target: { value: 'y' } });
    expect(depModeSpy).toHaveBeenCalledTimes(initialCalls);

    const modeInput = schemaView.container.querySelector<HTMLInputElement>('input[name="mode"]');
    if (!modeInput) throw new Error('Expected mode input');
    await fireEvent.input(modeInput, { target: { value: 'vip' } });
    await waitFor(() => expect(depModeSpy.mock.calls.length).toBeGreaterThan(initialCalls));
    expect(schemaView.container.querySelector('input[name="vipCode"]')).toBeTruthy();

    // formList supports ProFormList features (drag handle, duplicate, alwaysShowItemLabel, creatorButtonProps)
    expect(schemaView.container.querySelector('[data-svadmin-component="ProFormList"]')).toBeTruthy();
    expect(schemaView.container.querySelector('[data-drag-handle]')).toBeTruthy();
    expect(schemaView.container.querySelector('[data-always-show-label-text="true"]')).toBeTruthy();
    expect(schemaView.getByRole('button', { name: 'Add Line' })).toBeTruthy();
    schemaView.unmount();

    // QueryFilter forwards colSize, groupMeta, and colProps
    const qfView = render(BetaSchemaForm, {
      props: {
        layoutType: 'QueryFilter',
        cols: 3,
        columns: [
          {
            key: 'filters-group',
            title: 'Filters',
            valueType: 'group',
            colProps: { span: 16 },
            columns: [
              { title: 'Keyword', dataIndex: 'kw', valueType: 'text', colSize: 2 },
            ],
          },
        ],
      },
    });
    const qfItem = qfView.container.querySelector('[data-svadmin-query-field-item="kw"]');
    expect(qfItem?.getAttribute('data-col-size')).toBe('2');
    expect(qfItem?.getAttribute('data-group-key')).toBe('filters-group');
    expect(qfItem?.getAttribute('data-col-props')).toContain('"span":16');
    qfView.unmount();

    // StepsForm forwards subTitle, current, onStepChange, and stepsRender
    const onStepChange = vi.fn();
    const stepsView = render(BetaSchemaForm, {
      props: {
        layoutType: 'StepsForm',
        current: 0,
        onStepChange,
        steps: [
          { title: 'Step A', subTitle: 'Account info' },
          { title: 'Step B', subTitle: 'Confirm info' },
        ],
        columns: [
          [{ title: 'User', dataIndex: 'user', valueType: 'text' }],
          [{ title: 'Note', dataIndex: 'note', valueType: 'text' }],
        ],
      },
    });
    expect(stepsView.container.querySelector('[data-step-subtitle]')?.textContent).toBe('Account info');
    await fireEvent.click(stepsView.getByRole('button', { name: /Next|下一步/i }));
    await waitFor(() => expect(onStepChange).toHaveBeenCalledWith(1));
  });

  it('clears SearchTableTemplate QueryFilter draft values on reset and composes TemplatePageShell features', async () => {
    const searchView = render(SearchTableTemplate, {
      props: {
        title: 'Search Reset Test',
        filterMode: 'query',
        columns: [{ key: 'name', label: 'Name' }],
        rows: [{ id: '1', name: 'Alpha' }, { id: '2', name: 'Beta' }],
        filterItems: [{ key: 'name', label: 'Name', type: 'input' }],
      },
    });

    const input = searchView.container.querySelector<HTMLInputElement>('input[name="name"]');
    if (!input) throw new Error('Expected filter name input');
    await fireEvent.input(input, { target: { value: 'Alpha' } });
    expect(input.value).toBe('Alpha');

    const resetBtn = searchView.container.querySelector<HTMLButtonElement>('.svadmin-btn-reset');
    if (!resetBtn) throw new Error('Expected reset button');
    await fireEvent.click(resetBtn);
    await waitFor(() => {
      expect(input.value).toBe('');
    });
    searchView.unmount();

    const onTabChange = vi.fn();
    const shellView = render(TemplatePageShell, {
      props: {
        title: 'Shell Features',
        breadcrumbs: [{ label: 'Home', href: '#/' }, { label: 'Details' }],
        tabs: [{ key: 't1', label: 'Tab One' }, { key: 't2', label: 'Tab Two' }],
        onTabChange,
        ghost: 'auto',
        stickyFooter: true,
        watermark: { content: 'PREVIEW' },
        primary: createRawSnippet(() => ({ render: () => '<p>Body</p>' })),
        footer: createRawSnippet(() => ({ render: () => '<button type="button">Save</button>' })),
      },
    });

    expect(shellView.container.querySelector('[aria-label="Breadcrumb"]')).toBeTruthy();
    expect(shellView.container.querySelector('[data-ghost="auto"]')).toBeTruthy();
    expect(shellView.container.querySelector('[data-svadmin-component="FooterToolbar"]')).toBeTruthy();
    expect(shellView.container.querySelector('[data-svadmin-watermark]')).toBeTruthy();

    await fireEvent.click(shellView.getByRole('tab', { name: 'Tab Two' }));
    expect(onTabChange).toHaveBeenCalledWith('t2');
  });
});
