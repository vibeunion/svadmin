import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import R8Host from './pro-form/r8-4b-pro-form.test-host.svelte';
import { applyProFormTransforms, type ProFormFieldName, type ProFormInstance, type ProFormValueHook } from './pro-form/pro-form-context.svelte.js';
import BetaSchemaForm from './BetaSchemaForm.svelte';
import FieldRenderer from './FieldRenderer.svelte';
import QueryFilter from './QueryFilter.svelte';
import LoginForm from './LoginForm.svelte';
import StepFormTemplate from './templates/StepFormTemplate.svelte';
import SearchListTemplate from './templates/SearchListTemplate.svelte';
import MenuManagementTemplate, { type MenuManagementItem } from './templates/MenuManagementTemplate.svelte';
import type { BetaSchemaColumn } from './beta-schema-columns.js';
import { createRawSnippet } from 'svelte';

describe('Wave R8-4B ProForm, BetaSchemaForm, Templates & Controls', () => {
  afterEach(() => {
    cleanup();
  });

  it('scopes object transform results to parent path inside nested and list paths', () => {
    const registry = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>([
      ['user.period', {
        path: ['user', 'period'],
        fn: (v) => {
          const [start, end] = Array.isArray(v) ? v : [null, null];
          return { startAt: start, endAt: end };
        },
      }],
      ['rows.0.range', {
        path: 'rows.0.range',
        fn: (v) => {
          const [min, max] = Array.isArray(v) ? v : [0, 0];
          return { minVal: min, maxVal: max };
        },
      }],
    ]);

    const result = applyProFormTransforms(
      {
        user: { name: 'Ada', period: ['2026-01-01', '2026-01-05'] },
        rows: [{ label: 'Tier 1', range: [10, 50] }],
      },
      registry,
    );

    expect(result['startAt']).toBeUndefined();
    expect(result['minVal']).toBeUndefined();
    expect(result['user']).toEqual({ name: 'Ada', startAt: '2026-01-01', endAt: '2026-01-05' });
    expect(result['rows']).toEqual([{ label: 'Tier 1', minVal: 10, maxVal: 50 }]);
  });

  it('runs convertValue on imperative setFieldValue/setFieldsValue and formats DateRange/DateTimeRange', async () => {
    const onFinish = vi.fn();
    let formApi: ProFormInstance | undefined;
    const view = render(R8Host, {
      props: {
        scenario: 'imperative-convert-and-range',
        onFinish,
        onFormRef: (inst) => { formApi = inst; },
      },
    });

    await waitFor(() => expect(formApi?.getFieldValue('code')).toBe('INIT'));

    formApi?.setFieldValue('code', '  beta  ');
    expect(formApi?.getFieldValue('code')).toBe('BETA');

    formApi?.setFieldsValue({ code: '  gamma  ' });
    expect(formApi?.getFieldValue('code')).toBe('GAMMA');

    await fireEvent.click(view.getByRole('button', { name: /Submit|提交/i }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));

    expect(onFinish.mock.calls[0]?.[0]).toEqual({
      code: 'GAMMA',
      startDate: '2026/01/01',
      endDate: '2026/01/10',
      window: ['2026-02-01 08:30', '2026-02-02 17:45'],
    });
  });

  it('supports symmetric convertValue and transform on ProFormFieldSet', async () => {
    const onFinish = vi.fn();
    const view = render(R8Host, {
      props: { scenario: 'fieldset-convert-transform', onFinish },
    });

    await tick();
    const inputs = view.container.querySelectorAll<HTMLInputElement>('input');
    expect(inputs[0]?.value).toBe('10');
    expect(inputs[1]?.value).toBe('20');

    await fireEvent.click(view.getByRole('button', { name: /Submit|提交/i }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ coords: '10:20' }));
  });

  it('enforces validateStep + onFinish in formMapRef.gotoStep, renders stepsProps/stepProps, and forwards ModalStepsForm props', async () => {
    let formMapRefApi:
      | { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; reset: () => void; gotoStep: (step: number) => Promise<boolean> }
      | undefined;
    const onStep1Finish = vi.fn(async () => false);

    const view = render(R8Host, {
      props: {
        scenario: 'steps-goto-and-props',
        onFormMapRef: (ref) => { formMapRefApi = ref; },
        onStep1Finish,
      },
    });

    await tick();
    const indicatorEl = view.container.querySelector('[data-steps-direction="vertical"][data-steps-size="small"]');
    expect(indicatorEl).toBeTruthy();
    expect(view.container.querySelector('[data-step-disabled="true"]')).toBeTruthy();

    // Missing required field blocks gotoStep(1)
    expect(await formMapRefApi?.gotoStep(1)).toBe(false);
    expect(view.container.textContent).toContain('Title is required');

    // Fill required field, then step1 onFinish returning false still blocks gotoStep(1)
    formMapRefApi?.setValues({ title: 'Valid Title' });
    expect(await formMapRefApi?.gotoStep(1)).toBe(false);
    expect(onStep1Finish).toHaveBeenCalledTimes(1);
    view.unmount();

    // ModalStepsForm forwards layout, grid, destroyInactiveStep, and formMapRef
    let modalMapRef: typeof formMapRefApi;
    render(R8Host, {
      props: {
        scenario: 'modal-steps-forward',
        open: true,
        onFormMapRef: (ref) => { modalMapRef = ref; },
      },
    });
    await waitFor(() => {
      expect(document.body.querySelector('[data-svadmin-component="StepsFormStepForm"][data-step-name="ms1"]')).toBeTruthy();
    });
    expect(document.body.querySelector('[data-step-name="ms2"]')).toBeNull();
    expect(modalMapRef).toBeDefined();
  });

  it('supports BetaSchemaColumn convertValue/transform, row-relative list dependency, derived formSet items, and layout forwarding', async () => {
    const onFinish = vi.fn();
    const columns: BetaSchemaColumn[] = [
      {
        title: 'Alias',
        dataIndex: 'alias',
        valueType: 'text',
        convertValue: (v) => String(v ?? '').trim(),
        transform: (v) => String(v ?? '').toUpperCase(),
      },
      {
        title: 'Bounds',
        dataIndex: 'bounds',
        valueType: 'formSet',
        columns: [
          { title: 'Min', valueType: 'digit' },
          { title: 'Max', valueType: 'digit' },
        ],
      },
      {
        title: 'Endpoints',
        dataIndex: 'endpoints',
        valueType: 'formList',
        columns: [
          {
            title: 'Kind',
            dataIndex: 'kind',
            valueType: 'select',
            options: [{ label: 'Local', value: 'local' }, { label: 'Remote', value: 'remote' }],
          },
          {
            valueType: 'dependency',
            name: ['kind'],
            columns: (vals) =>
              vals['kind'] === 'remote'
                ? [{ title: 'Remote URL', dataIndex: 'remoteUrl', valueType: 'text' }]
                : [{ title: 'Local Path', dataIndex: 'localPath', valueType: 'text' }],
          },
        ],
      },
    ];

    const view = render(BetaSchemaForm, {
      props: {
        columns,
        initialValues: {
          alias: '  gateway  ',
          bounds: [5, 25],
          endpoints: [
            { kind: 'local', localPath: '/var/run/sock' },
            { kind: 'remote', remoteUrl: 'https://api.example' },
          ],
        },
        size: 'small',
        validateTrigger: ['change', 'blur'],
        autoFocusFirstInput: true,
        labelCol: { span: 6 },
        wrapperCol: { span: 18 },
        onFinish,
      },
    });

    await waitFor(() => {
      const aliasInput = view.container.querySelector<HTMLInputElement>('input[id$="_alias"]');
      expect(aliasInput?.value).toBe('gateway');
    });
    const formEl = view.container.querySelector('[data-testid="json-schema-form"]');
    expect(formEl?.getAttribute('data-size')).toBe('small');

    // Row 0 has Local Path, Row 1 has Remote URL (row-relative dependency)
    expect(view.container.textContent).toContain('Local Path');
    expect(view.container.textContent).toContain('Remote URL');

    await fireEvent.click(view.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({
      alias: 'GATEWAY',
      bounds: [5, 25],
      endpoints: [
        { kind: 'local', localPath: '/var/run/sock' },
        { kind: 'remote', remoteUrl: 'https://api.example' },
      ],
    });
  });

  it('lazy-loads CodeEditor/JsonEditor for code/jsonCode and uses DateTimeInput for fromNow edit', async () => {
    const onChangeFromNow = vi.fn();
    const view = render(FieldRenderer, {
      props: {
        field: { key: 'ts', label: 'Timestamp', type: 'fromNow' },
        value: '2026-06-01T12:00',
        onchange: onChangeFromNow,
      },
    });
    const dtInput = view.container.querySelector<HTMLInputElement>('input[type="datetime-local"]');
    expect(dtInput).toBeTruthy();
    view.unmount();

    const codeView = render(FieldRenderer, {
      props: {
        field: { key: 'cfg', label: 'Config', type: 'jsonCode' },
        value: '{"port":8080}',
        onchange: vi.fn(),
      },
    });
    await waitFor(() => {
      expect(codeView.container.querySelector('[data-slot="json-editor"], textarea')).toBeTruthy();
    });
  });

  it('integrates PhoneInput and SliderCaptcha in LoginForm and supports smooth QueryFilter collapse', async () => {
    const onFinish = vi.fn();
    const loginView = render(LoginForm, {
      props: {
        tabs: true,
        sliderCaptcha: true,
        onFinish,
      },
    });

    expect(loginView.container.querySelector('[data-svadmin-component="slider-captcha"], .svadmin-slider-captcha, canvas')).toBeTruthy();
    const phoneTab = loginView.container.querySelector<HTMLButtonElement>('[data-login-tab="phone"]');
    if (!phoneTab) throw new Error('Expected phone tab');
    await fireEvent.click(phoneTab);
    expect(loginView.container.querySelector('[data-slot="phone-input"]')).toBeTruthy();
    loginView.unmount();

    const qfView = render(QueryFilter, {
      props: {
        cols: 3,
        defaultCollapsed: true,
        children: createRawSnippet(() => ({
          render: () => '<div><label>A<input /></label><label>B<input /></label><label>C<input /></label></div>',
        })),
      },
    });
    const hiddenEl = qfView.container.querySelector('[data-qf-hidden="true"]');
    expect(hiddenEl?.getAttribute('aria-hidden')).toBe('true');
    expect(hiddenEl?.hasAttribute('inert')).toBe(true);
  });

  it('upgrades StepFormTemplate to StepsForm, adds server request pagination to SearchListTemplate, and renders MenuManagementTemplate', async () => {
    const sfView = render(StepFormTemplate, {
      props: {
        title: 'Provision Cluster',
        steps: [{ title: 'Basics' }, { title: 'Confirm' }],
        stepFields: [[{ key: 'name', label: 'Cluster Name', required: true }], [{ key: 'note', label: 'Note' }]],
      },
    });
    expect(sfView.container.querySelector('[data-svadmin-component="StepsForm"]')).toBeTruthy();
    expect(sfView.container.querySelector('[data-svadmin-component="StepsFormStepForm"]')).toBeTruthy();
    sfView.unmount();

    const requestSpy = vi.fn(async ({ current, keyword }: { current: number; keyword: string }) => ({
      data: [{ id: `art-${current}`, title: `Page ${current} Item (${keyword || 'all'})` }],
      total: 25,
    }));
    const onParamsChange = vi.fn();
    const slView = render(SearchListTemplate, {
      props: {
        title: 'Server Search List',
        request: requestSpy,
        pagination: { pageSize: 10 },
        onParamsChange,
      },
    });
    await waitFor(() => expect(requestSpy).toHaveBeenCalled());
    await waitFor(() => expect(slView.container.textContent).toContain('Page 1 Item'));
    await fireEvent.click(slView.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(requestSpy).toHaveBeenCalledWith(expect.objectContaining({ current: 2 })));
    expect(onParamsChange).toHaveBeenCalledWith(expect.objectContaining({ current: 2 }));
    slView.unmount();

    const onSave = vi.fn();
    const onToggleVisible = vi.fn();
    const initialMenus: MenuManagementItem[] = [
      {
        id: 'root-1',
        title: 'Operations',
        path: '/ops',
        permission: 'ops:view',
        visible: true,
        children: [{ id: 'child-1', parentId: 'root-1', title: 'Audit Log', path: '/ops/audit', permission: 'ops:audit', visible: true }],
      },
    ];
    const mmView = render(MenuManagementTemplate, {
      props: {
        items: initialMenus,
        onSave,
        onToggleVisible,
      },
    });
    expect(mmView.container.querySelector('[data-svadmin-component="MenuManagementTemplate"]')).toBeTruthy();
    expect(mmView.container.textContent).toContain('Operations');
    expect(mmView.container.textContent).toContain('Audit Log');

    await fireEvent.click(mmView.container.querySelector('[data-menu-add-root]') as HTMLButtonElement);
    const titleInput = await waitFor(() => {
      const el = document.body.querySelector<HTMLInputElement>('#menu-form-title');
      if (!el) throw new Error('waiting');
      return el;
    });
    const pathInput = document.body.querySelector<HTMLInputElement>('#menu-form-path');
    if (!pathInput) throw new Error('Expected #menu-form-path');
    await fireEvent.input(titleInput, { target: { value: 'Reports' } });
    await fireEvent.input(pathInput, { target: { value: '/reports' } });
    await fireEvent.click(document.body.querySelector('button[type="submit"]') as HTMLButtonElement);
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  });
});
