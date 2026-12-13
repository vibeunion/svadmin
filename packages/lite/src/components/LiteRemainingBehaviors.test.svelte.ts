import { cleanup, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteRelationField from './fields/LiteRelationField.svelte';
import LiteEmailField from './fields/LiteEmailField.svelte';
import LiteFileField from './fields/LiteFileField.svelte';
import LiteArrayField from './LiteArrayField.svelte';
import LiteJsonField from './fields/LiteJsonField.svelte';
import LiteListButton from './buttons/LiteListButton.svelte';
import LiteCreateButton from './buttons/LiteCreateButton.svelte';
import LiteEditButton from './buttons/LiteEditButton.svelte';
import LiteShowButton from './buttons/LiteShowButton.svelte';
import LiteCloneButton from './buttons/LiteCloneButton.svelte';
import LiteSaveButton from './buttons/LiteSaveButton.svelte';
import LiteRegisterPage from './pages/LiteRegisterPage.svelte';
import LiteForgotPasswordPage from './pages/LiteForgotPasswordPage.svelte';
import LiteUpdatePasswordPage from './pages/LiteUpdatePasswordPage.svelte';
import LiteProfilePage from './pages/LiteProfilePage.svelte';
import LiteHeader from './layout/LiteHeader.svelte';
import LiteCanAccess from './layout/LiteCanAccess.svelte';
import LiteErrorBoundary from './layout/LiteErrorBoundary.svelte';
import LiteBarChart from './widgets/LiteBarChart.svelte';
import LiteLineChart from './widgets/LiteLineChart.svelte';
import LitePieChart from './widgets/LitePieChart.svelte';
import LiteInlineEdit from './advanced/LiteInlineEdit.svelte';
import LiteToast from './advanced/LiteToast.svelte';
import LiteUndoableNotification from './advanced/LiteUndoableNotification.svelte';
import LiteFormulaField from './LiteFormulaField.svelte';
import LiteDataScreenContainer from './LiteDataScreenContainer.svelte';
import LiteThreadedCommentDrawer from './LiteThreadedCommentDrawer.svelte';
import LiteEmptyState from './LiteEmptyState.svelte';
import LiteShowField from './LiteShowField.svelte';
import LiteAlert from './LiteAlert.svelte';

function snippet(html: string) {
  return createRawSnippet(() => ({ render: () => html }));
}

afterEach(() => {
  cleanup();
});

describe('Lite SSR behavioral parity for fields, buttons, auth pages, charts, and fallbacks', () => {
  it('renders LiteRelationField in show and edit modes with native inputs/selects', () => {
    const field = {
      key: 'authorId',
      label: 'Author',
      type: 'relation' as const,
      resource: 'users',
      options: [
        { label: 'Alice', value: 'u1' },
        { label: 'Bob', value: 'u2' },
      ],
    };
    const showView = render(LiteRelationField, { field, value: { id: 'u1', name: 'Alice' }, mode: 'show' });
    expect(showView.container.textContent).toContain('Alice');
    showView.unmount();

    const editView = render(LiteRelationField, { field, value: 'u2', mode: 'edit' });
    const control = editView.container.querySelector<HTMLElement>('[name="authorId"]');
    expect(control).not.toBeNull();
    expect(editView.container.textContent).toContain('Bob');
  });

  it('renders LiteEmailField mailto link in show mode and native email input in edit mode', () => {
    const field = { key: 'email', label: 'Contact Email', type: 'email' as const, required: true };
    const showView = render(LiteEmailField, { field, value: 'ops@example.test', mode: 'show' });
    const link = showView.container.querySelector('a');
    expect(link?.getAttribute('href')).toBe('mailto:ops@example.test');
    expect(link?.textContent).toBe('ops@example.test');
    showView.unmount();

    const editView = render(LiteEmailField, { field, value: 'ops@example.test', error: ['Invalid email'], mode: 'edit' });
    const input = editView.container.querySelector<HTMLInputElement>('input[type="email"]');
    expect(input?.getAttribute('name')).toBe('email');
    expect(input?.hasAttribute('required')).toBe(true);
    expect(input?.classList.contains('lite-input-error')).toBe(true);
  });

  it('renders LiteFileField safe download links in show mode and file input in edit mode', () => {
    const field = { key: 'attachments', label: 'Attachments', type: 'file' as const };
    const showView = render(LiteFileField, {
      field,
      value: ['https://files.example.test/spec.pdf'],
      mode: 'show',
    });
    const link = showView.container.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://files.example.test/spec.pdf');
    showView.unmount();

    const editView = render(LiteFileField, { field, mode: 'edit' });
    const fileInput = editView.container.querySelector('input[type="file"]');
    expect(fileInput).not.toBeNull();
    expect(fileInput?.getAttribute('name')).toBe('attachments');
  });

  it('renders LiteArrayField indexed server sub-form rows', () => {
    const field = {
      key: 'items',
      label: 'Line Items',
      type: 'array' as const,
      subFields: [
        { key: 'sku', label: 'SKU', type: 'text' as const },
        { key: 'qty', label: 'Qty', type: 'number' as const },
      ],
    };
    const view = render(LiteArrayField, {
      field,
      values: [{ sku: 'SKU-100', qty: 3 }],
      mode: 'edit',
    });
    expect(view.container.textContent).toContain('Line Items');
    const skuInput = view.container.querySelector<HTMLInputElement>('input[name="items[0][sku]"]');
    expect(skuInput?.value).toBe('SKU-100');
    expect(view.container.querySelector('button[name="items[0][_delete]"]')).not.toBeNull();
  });

  it('renders LiteJsonField formatted JSON block in show mode and textarea in edit mode', () => {
    const field = { key: 'payload', label: 'Payload', type: 'json' as const };
    const showView = render(LiteJsonField, { field, value: { env: 'prod', retries: 2 }, mode: 'show' });
    const pre = showView.container.querySelector('pre');
    expect(pre?.textContent).toContain('"env": "prod"');
    expect(pre?.textContent).toContain('"retries": 2');
    showView.unmount();

    const editView = render(LiteJsonField, { field, value: { env: 'prod' }, mode: 'edit' });
    const textarea = editView.container.querySelector<HTMLTextAreaElement>('textarea[name="payload"]');
    expect(textarea).not.toBeNull();
    expect(textarea?.value ?? textarea?.textContent).toContain('"env": "prod"');
  });

  it('renders server-navigable action links and submit button across Lite CRUD buttons', () => {
    const listBtn = render(LiteListButton, { resource: 'orders', basePath: '/lite' });
    expect(listBtn.container.querySelector('a')?.getAttribute('href')).toBe('/lite/orders');
    expect(listBtn.container.querySelector('a')?.hasAttribute('data-svadmin-button')).toBe(true);
    listBtn.unmount();

    const createBtn = render(LiteCreateButton, { resource: 'orders', basePath: '/lite' });
    expect(createBtn.container.querySelector('a')?.getAttribute('href')).toBe('/lite/orders/create');
    expect(createBtn.container.querySelector('a')?.classList.contains('lite-btn-primary')).toBe(true);
    createBtn.unmount();

    const editBtn = render(LiteEditButton, { resource: 'orders', recordItemId: 42, basePath: '/lite' });
    expect(editBtn.container.querySelector('a')?.getAttribute('href')).toBe('/lite/orders/edit/42');
    expect(editBtn.container.querySelector('a')?.getAttribute('data-size')).toBe('default');
    editBtn.unmount();

    const showBtn = render(LiteShowButton, { resource: 'orders', recordItemId: 'ord-9', basePath: '/lite' });
    expect(showBtn.container.querySelector('a')?.getAttribute('href')).toBe('/lite/orders/show/ord-9');
    expect(showBtn.container.querySelector('a')?.classList.contains('lite-btn')).toBe(true);
    showBtn.unmount();

    const cloneBtn = render(LiteCloneButton, { resource: 'orders', recordItemId: 7, hideText: true });
    expect(cloneBtn.container.querySelector('a')?.getAttribute('href')).toBe('/lite/orders/clone/7');
    expect(cloneBtn.container.querySelector('span')).toBeNull();
    cloneBtn.unmount();

    const saveBtn = render(LiteSaveButton, { size: 'sm', class: 'host-save' });
    const btn = saveBtn.container.querySelector('button');
    expect(btn?.getAttribute('type')).toBe('submit');
    expect(btn?.classList.contains('lite-btn-sm')).toBe(true);
    expect(btn?.classList.contains('host-save')).toBe(true);
  });

  it('renders native POST forms and validation messages on Lite auth and profile pages', () => {
    const reg = render(LiteRegisterPage, {
      title: 'Create Operator Account',
      action: '?/register',
      loginUrl: '/lite/login',
      errors: ['Email already registered'],
    });
    expect(reg.container.querySelector('form')?.getAttribute('method')?.toUpperCase()).toBe('POST');
    expect(reg.container.querySelector('form')?.getAttribute('action')).toBe('?/register');
    expect(reg.container.textContent).toContain('Email already registered');
    expect(reg.container.querySelector('a[href="/lite/login"]')).not.toBeNull();
    reg.unmount();

    const forgot = render(LiteForgotPasswordPage, {
      action: '?/forgot_password',
      successMessage: 'Reset link sent',
    });
    expect(forgot.container.querySelector('form')?.getAttribute('action')).toBe('?/forgot_password');
    expect(forgot.container.textContent).toContain('Reset link sent');
    expect(forgot.container.querySelector('input[type="email"]')).not.toBeNull();
    forgot.unmount();

    const update = render(LiteUpdatePasswordPage, {
      action: '?/update_password',
      errors: ['Password too short'],
    });
    expect(update.container.querySelector('form')?.getAttribute('action')).toBe('?/update_password');
    expect(update.container.textContent).toContain('Password too short');
    expect(update.container.querySelectorAll('input[type="password"]').length).toBeGreaterThanOrEqual(1);
    update.unmount();

    const profile = render(LiteProfilePage, {
      user: { id: 'u1', name: 'Operator Jane', email: 'jane@example.test' },
      successMessage: 'Profile updated',
    });
    expect(profile.container.querySelector('form')?.getAttribute('action')).toBe('?/update_profile');
    expect(profile.container.querySelector<HTMLInputElement>('input[name="name"]')?.value).toBe('Operator Jane');
    expect(profile.container.textContent).toContain('Profile updated');
  });

  it('renders LiteHeader, LiteCanAccess, and LiteErrorBoundary server layout primitives', () => {
    const header = render(LiteHeader, {
      title: 'Dispatch Console',
      class: 'host-header',
      children: snippet('<a href="/lite/logout">Sign out</a>'),
    });
    expect(header.container.querySelector('header')?.classList.contains('host-header')).toBe(true);
    expect(header.container.querySelector('h2')?.textContent).toBe('Dispatch Console');
    expect(header.container.querySelector('a[href="/lite/logout"]')).not.toBeNull();
    header.unmount();

    const allowed = render(LiteCanAccess, {
      allowed: true,
      children: snippet('<span data-secret>Authorized Payload</span>'),
    });
    expect(allowed.container.querySelector('[data-secret]')?.textContent).toBe('Authorized Payload');
    allowed.unmount();

    const denied = render(LiteCanAccess, {
      allowed: false,
      children: snippet('<span data-secret>Authorized Payload</span>'),
    });
    expect(denied.container.querySelector('[data-secret]')).toBeNull();
    expect(denied.container.textContent).toContain('Access Denied');
    denied.unmount();

    const boundary = render(LiteErrorBoundary, {
      children: snippet('<section data-ssr-slot>Healthy</section>'),
    });
    expect(boundary.container.querySelector('[data-ssr-slot]')?.textContent).toBe('Healthy');
    expect(boundary.container.children.length).toBe(1);
  });

  it('renders zero-JS SSR data visualizations for LiteBarChart, LiteLineChart, and LitePieChart', () => {
    const sample = [
      { label: 'North', value: 120 },
      { label: 'South', value: 80 },
    ];

    const bar = render(LiteBarChart, { title: 'Regional Volume', data: sample });
    expect(bar.container.textContent).toContain('Regional Volume');
    expect(bar.container.textContent).toContain('North');
    expect(bar.container.textContent).toContain('120');
    bar.unmount();

    const line = render(LiteLineChart, { title: 'Latency Trend', data: sample, valueLabel: 'ms' });
    expect(line.container.textContent).toContain('Latency Trend');
    expect(line.container.querySelector('svg')).not.toBeNull();
    expect(line.container.textContent).toContain('South');
    line.unmount();

    const pie = render(LitePieChart, { title: 'Traffic Share', data: sample });
    expect(pie.container.textContent).toContain('Traffic Share');
    expect(pie.container.querySelector('svg')).not.toBeNull();
    expect(pie.container.textContent).toContain('North');
  });

  it('renders SSR fallback contracts for LiteInlineEdit, LiteToast, and LiteUndoableNotification', () => {
    const inlineEdit = render(LiteInlineEdit, {
      field: { key: 'title', label: 'Title', type: 'text' },
      value: 'Quarterly Plan',
      editUrl: '/lite/plans/edit/4',
    });
    expect(inlineEdit.container.textContent).toContain('Quarterly Plan');
    expect(inlineEdit.container.querySelector('a')?.getAttribute('href')).toBe('/lite/plans/edit/4');
    inlineEdit.unmount();

    const toast = render(LiteToast, {
      message: 'Record archived',
      type: 'success',
      dismissUrl: '/lite/plans',
    });
    expect(toast.container.textContent).toContain('Record archived');
    expect(toast.container.querySelector('a')?.getAttribute('href')).toBe('/lite/plans');
    toast.unmount();

    const undo = render(LiteUndoableNotification, {
      message: 'Deleted 1 invoice',
      undoUrl: '/lite/invoices/undo/88',
    });
    expect(undo.container.querySelector('[role="alert"]')?.textContent).toContain('Deleted 1 invoice');
    expect(undo.container.querySelector('a')?.getAttribute('href')).toBe('/lite/invoices/undo/88');
  });

  it('renders LiteFormulaField, LiteDataScreenContainer, and LiteThreadedCommentDrawer snapshots', () => {
    const formula = render(LiteFormulaField, {
      label: 'Net Total',
      formula: 'price * qty',
      prefix: '¥',
      value: '1,280.00',
      class: 'host-formula',
    });
    const formulaRoot = formula.container.querySelector('[data-svadmin-component="LiteFormulaField"]');
    expect(formulaRoot?.classList.contains('host-formula')).toBe(true);
    expect(formulaRoot?.textContent).toContain('f(x): price * qty');
    expect(formulaRoot?.textContent).toContain('1,280.00');
    formula.unmount();

    const screen = render(LiteDataScreenContainer, {
      title: 'NOC Command Wall',
      class: 'host-screen',
      children: snippet('<div data-kpi>99.98%</div>'),
    });
    const screenRoot = screen.container.querySelector('[data-svadmin-component="LiteDataScreenContainer"]');
    expect(screenRoot?.classList.contains('host-screen')).toBe(true);
    expect(screenRoot?.querySelector('h2')?.textContent).toBe('NOC Command Wall');
    expect(screenRoot?.querySelector('[data-kpi]')?.textContent).toBe('99.98%');
    screen.unmount();

    const thread = render(LiteThreadedCommentDrawer, {
      title: 'Review Notes',
      action: '/lite/comments/post',
      comments: [{ id: 'c1', author: 'Lin', content: 'Approved for release', createdAt: '2026-12-12' }],
    });
    const threadRoot = thread.container.querySelector('[data-svadmin-component="LiteThreadedCommentDrawer"]');
    expect(threadRoot?.textContent).toContain('Review Notes');
    expect(threadRoot?.textContent).toContain('Approved for release');
    expect(threadRoot?.querySelector('form')?.getAttribute('action')).toBe('/lite/comments/post');
  });

  it('renders LiteEmptyState, LiteShowField, and LiteAlert server feedback surfaces', () => {
    const empty = render(LiteEmptyState, {
      title: 'No matching deployments',
      description: 'Adjust filters or create a deployment',
      actionLabel: 'Create deployment',
      actionUrl: '/lite/deployments/create',
      class: 'host-empty',
    });
    const emptyRoot = empty.container.querySelector('.lite-empty-state');
    expect(emptyRoot?.classList.contains('host-empty')).toBe(true);
    expect(emptyRoot?.textContent).toContain('No matching deployments');
    expect(emptyRoot?.querySelector('a')?.getAttribute('href')).toBe('/lite/deployments/create');
    empty.unmount();

    const showBool = render(LiteShowField, {
      field: { key: 'enabled', label: 'Enabled', type: 'boolean' },
      value: true,
    });
    expect(showBool.container.querySelector('.lite-bool-true')).not.toBeNull();
    expect(showBool.container.textContent).toContain('Yes');
    showBool.unmount();

    const showRel = render(LiteShowField, {
      field: { key: 'teamId', label: 'Team', type: 'relation', resource: 'teams' },
      value: 't-7',
      basePath: '/lite',
    });
    expect(showRel.container.querySelector('a')?.getAttribute('href')).toBe('/lite/teams/show/t-7');
    showRel.unmount();

    const alert = render(LiteAlert, {
      type: 'success',
      message: 'Changes saved',
      class: 'host-alert',
    });
    const alertEl = alert.container.querySelector('.lite-alert');
    expect(alertEl?.classList.contains('lite-alert-success')).toBe(true);
    expect(alertEl?.classList.contains('host-alert')).toBe(true);
    expect(alertEl?.textContent).toContain('Changes saved');
  });
});
