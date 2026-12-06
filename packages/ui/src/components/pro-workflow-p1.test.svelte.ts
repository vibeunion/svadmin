import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ItemList from './ItemList.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import EditableTable from './EditableTable.svelte';
import FooterToolbar from './FooterToolbar.svelte';
import LoginPage from './LoginPage.svelte';
import ThemeSettingsDrawer from './ThemeSettingsDrawer.svelte';
import AutoTableProHarness from '../../test/fixtures/AutoTableProHarness.svelte';
import { resetUiPreferences, uiPreferences } from '../ui-preferences.svelte.js';

describe('Wave 9 P1 Pro components & Theme tokens', () => {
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
    resetUiPreferences();
  });

  it('upgrades ItemList (ProList) with meta, selection, expand, grid, and pagination', async () => {
    const onSelectionChange = vi.fn();
    const view = render(ItemList, {
      props: {
        bordered: true,
        selectable: true,
        expandable: true,
        grid: { cols: 2 },
        pagination: { pageSize: 2 },
        items: [
          { id: '1', title: 'Service A', subTitle: 'v2.1', description: 'API Gateway', tags: ['prod'], extra: 'Healthy' },
          { id: '2', title: 'Service B', subTitle: 'v1.4', description: 'Worker', tags: ['beta'], extra: 'Idle' },
          { id: '3', title: 'Service C', description: 'Page 2 item' },
        ],
        onSelectionChange,
      },
    });

    expect(view.container.querySelector('[data-svadmin-component="ProList"]')).toBeTruthy();
    expect(view.container.textContent).toContain('Service A');
    expect(view.container.textContent).toContain('Service B');
    expect(view.container.textContent).not.toContain('Service C');

    const expandBtn = view.container.querySelector<HTMLButtonElement>('[data-list-item-id="1"] button[aria-expanded]');
    if (!expandBtn) throw new Error('Expected expand button');
    await fireEvent.click(expandBtn);
    expect(view.container.querySelector('[data-list-expanded="1"]')).toBeTruthy();

    const checkbox = view.container.querySelector<HTMLElement>('[data-list-item-id="1"] [role="checkbox"]');
    if (!checkbox) throw new Error('Expected selection checkbox');
    await fireEvent.click(checkbox);
    expect(onSelectionChange).toHaveBeenCalledWith(['1']);
  });

  it('supports ProDescriptions rich formatting (currency, percent, boolean, url, copyable) & FooterToolbar', () => {
    const view = render(ProDescriptions, {
      props: {
        title: 'Account Summary',
        columns: 2,
        items: [
          { key: 'revenue', label: 'Revenue', type: 'currency', value: 12800, currency: 'USD' },
          { key: 'rate', label: 'Margin', type: 'percent', value: 0.42 },
          { key: 'verified', label: 'Verified', type: 'boolean', value: true },
          { key: 'site', label: 'Website', type: 'url', value: 'https://svadmin.dev', copyable: true },
        ],
      },
    });

    expect(view.container.textContent).toContain('12,800');
    expect(view.container.textContent).toContain('42%');
    expect(view.container.querySelector('a[href="https://svadmin.dev"]')).toBeTruthy();

    const toolbar = render(FooterToolbar, { props: { fixed: true } });
    const toolbarEl = toolbar.container.querySelector('[data-svadmin-component="FooterToolbar"]');
    expect(toolbarEl).toBeTruthy();
    expect(toolbarEl?.getAttribute('data-fixed')).toBe('true');
  });

  it('supports EditableTable controlled single-row editing, cancel rollback, top creator, and AutoTable filterMode="light"', async () => {
    const onRowSave = vi.fn();
    const onchange = vi.fn();
    const view = render(EditableTable, {
      props: {
        editableMode: 'single',
        recordCreatorProps: { position: 'top', text: 'New Entry' },
        draggableRows: true,
        columns: [
          { key: 'title', label: 'Title', type: 'text', required: true },
          { key: 'amount', label: 'Amount', type: 'currency' },
        ],
        data: [
          { id: 'r1', title: 'Initial Row', amount: 100 },
        ],
        onRowSave,
        onchange,
      },
    });

    expect(view.container.textContent).toContain('New Entry');
    expect(view.container.querySelector('tr[data-editable-row-id="r1"] input')).toBeNull();

    const editBtn = view.container.querySelector<HTMLButtonElement>('tr[data-editable-row-id="r1"] button[aria-label*="Edit" i], tr[data-editable-row-id="r1"] button[aria-label*="编辑"]');
    if (!editBtn) throw new Error('Expected row edit button');
    await fireEvent.click(editBtn);

    const rowInput = view.container.querySelector<HTMLInputElement>('tr[data-editable-row-id="r1"] input[type="text"]');
    if (!rowInput) throw new Error('Expected inline row input');
    await fireEvent.input(rowInput, { target: { value: 'Edited Row' } });

    const cancelBtn = view.container.querySelector<HTMLButtonElement>('tr[data-editable-row-id="r1"] button[aria-label*="Cancel" i], tr[data-editable-row-id="r1"] button[aria-label*="取消"]');
    if (!cancelBtn) throw new Error('Expected row cancel button');
    await fireEvent.click(cancelBtn);
    await waitFor(() => {
      expect(view.container.textContent).toContain('Initial Row');
    });

    // Re-open edit and save
    const editBtnAgain = view.container.querySelector<HTMLButtonElement>('tr[data-editable-row-id="r1"] button[aria-label*="Edit" i], tr[data-editable-row-id="r1"] button[aria-label*="编辑"]');
    if (!editBtnAgain) throw new Error('Expected row edit button after cancel');
    await fireEvent.click(editBtnAgain);
    const saveBtn = view.container.querySelector<HTMLButtonElement>('tr[data-editable-row-id="r1"] button[aria-label*="Save" i], tr[data-editable-row-id="r1"] button[aria-label*="保存"]');
    if (!saveBtn) throw new Error('Expected row save button');
    await fireEvent.click(saveBtn);
    expect(onRowSave).toHaveBeenCalled();

    // AutoTable filterMode="light"
    const tableView = render(AutoTableProHarness, {
      props: { filterMode: 'light' },
    });
    await waitFor(() => {
      expect(tableView.container.querySelector('[data-svadmin-component="LightFilter"]')).toBeTruthy();
    });
  });

  it('supports LoginPage multi-mode (account / phone OTP / qrcode) and split layout + Theme tokens', async () => {
    const onSendCode = vi.fn();
    const onPhoneLogin = vi.fn();
    const view = render(LoginPage, {
      props: {
        title: 'SVAdmin Cloud',
        layout: 'split',
        brandTitle: 'Enterprise Console',
        brandDescription: 'Unified operations workspace',
        modes: ['account', 'phone', 'qrcode'],
        showRememberMe: true,
        forgotPasswordHref: '#/reset',
        registerHref: '#/signup',
        onSendCode,
        onPhoneLogin,
      },
    });

    expect(view.container.querySelector('[data-svadmin-login-brand]')).toBeTruthy();
    expect(view.container.querySelector('a[href="#/reset"]')).toBeTruthy();
    expect(view.container.querySelector('a[href="#/signup"]')).toBeTruthy();

    const phoneTab = view.container.querySelector<HTMLButtonElement>('[data-login-tab="phone"]');
    if (!phoneTab) throw new Error('Expected phone tab');
    await fireEvent.click(phoneTab);

    const phoneInput = view.container.querySelector<HTMLInputElement>('[data-svadmin-login-phone]');
    const otpInput = view.container.querySelector<HTMLInputElement>('[data-svadmin-login-otp]');
    const sendBtn = view.container.querySelector<HTMLButtonElement>('[data-svadmin-send-otp]');
    if (!phoneInput || !otpInput || !sendBtn) throw new Error('Expected phone/otp controls');

    await fireEvent.input(phoneInput, { target: { value: '13800138000' } });
    await fireEvent.click(sendBtn);
    expect(onSendCode).toHaveBeenCalledWith('13800138000');

    await fireEvent.input(otpInput, { target: { value: '654321' } });
    const form = view.container.querySelector<HTMLFormElement>('[data-svadmin-login-form]');
    if (!form) throw new Error('Expected login form');
    await fireEvent.submit(form);
    expect(onPhoneLogin).toHaveBeenCalledWith({ phone: '13800138000', code: '654321', rememberMe: false });

    const qrTab = view.container.querySelector<HTMLButtonElement>('[data-login-tab="qrcode"]');
    if (!qrTab) throw new Error('Expected qrcode tab');
    await fireEvent.click(qrTab);
    expect(view.container.querySelector('[data-svadmin-login-qr]')).toBeTruthy();

    // ThemeSettingsDrawer tokens (borderRadiusPx, fontSizePx, grayMode, highContrast)
    render(ThemeSettingsDrawer, { props: { open: true, showTrigger: false } });
    await waitFor(() => {
      expect(document.body.querySelector('[data-theme-border-radius]')).toBeTruthy();
    });
    const radiusSelect = document.body.querySelector<HTMLSelectElement>('[data-theme-border-radius]');
    const fontSelect = document.body.querySelector<HTMLSelectElement>('[data-theme-font-size]');
    if (!radiusSelect || !fontSelect) throw new Error('Expected radius and fontSize selects');
    await fireEvent.change(radiusSelect, { target: { value: '8' } });
    await fireEvent.change(fontSelect, { target: { value: '16' } });
    expect(uiPreferences.borderRadiusPx).toBe(8);
    expect(uiPreferences.fontSizePx).toBe(16);
    expect(document.documentElement.style.getPropertyValue('--radius')).toBe('8px');
    expect(document.documentElement.style.getPropertyValue('--svadmin-font-size-base')).toBe('16px');
  });
});
