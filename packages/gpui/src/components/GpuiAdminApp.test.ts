import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { defineAdminConfig } from '@svadmin/core';
import { createMockDataProvider } from '@svadmin/core/mock-provider';
import GpuiAdminApp from './GpuiAdminApp.svelte';
import type { GpuixRuntimeAdapter } from '../bridge.js';

function createMockRuntime(): GpuixRuntimeAdapter {
  return {
    isGpuix: true,
    setCssVars: vi.fn(),
    setWindowTitle: vi.fn(),
    onWindowKey: vi.fn(() => () => undefined),
    render: vi.fn(() => ({})),
    renderHot: vi.fn(async () => undefined),
  };
}

describe('GpuiAdminApp', () => {
  it('renders desktop shell, switches resources, searches, creates with validation, and toggles theme via command palette', async () => {
    const provider = createMockDataProvider();
    const runtime = createMockRuntime();
    const config = defineAdminConfig({
      name: 'SVAdmin Studio',
      providers: { dataProvider: provider },
      resources: [
        {
          name: 'users',
          label: 'Users',
          group: 'Directory',
          fields: [
            { key: 'id', label: 'ID', type: 'number', showInCreate: false, showInEdit: false },
            { key: 'name', label: 'Name', type: 'text', required: true },
            { key: 'email', label: 'Email', type: 'email', required: true },
            {
              key: 'role',
              label: 'Role',
              type: 'select',
              defaultValue: 'editor',
              options: [
                { label: 'Admin', value: 'admin' },
                { label: 'Editor', value: 'editor' },
              ],
            },
            { key: 'active', label: 'Active', type: 'boolean', defaultValue: true },
          ],
        },
        {
          name: 'orders',
          label: 'Orders',
          group: 'Commerce',
          fields: [
            { key: 'id', label: 'Order ID', type: 'text', showInCreate: false, showInEdit: false },
            { key: 'customer', label: 'Customer', type: 'text', required: true },
            { key: 'amount', label: 'Amount', type: 'currency', required: true },
            { key: 'status', label: 'Status', type: 'text' },
          ],
        },
      ],
    });

    render(GpuiAdminApp, { config, runtime });

    // Visual grounding & initial native badge
    const shell = screen.getByTestId('gpui-admin-app');
    expect(shell.getAttribute('data-svadmin-component')).toBe('GpuiAdminApp');
    expect(shell.getAttribute('data-svadmin-resource')).toBe('users');
    expect(screen.getByTestId('gpui-target-badge').textContent?.trim()).toBe('GPUI');

    await waitFor(() => {
      expect(screen.getByText('Alice Chen')).toBeTruthy();
    });
    expect(runtime.setCssVars).toHaveBeenCalled();
    expect(runtime.setWindowTitle).toHaveBeenCalledWith('SVAdmin Studio — Users');

    // Switch resource via sidebar
    await fireEvent.click(screen.getByTestId('gpui-nav-orders'));
    await waitFor(() => {
      expect(screen.getByText('Acme Corp')).toBeTruthy();
    });
    expect(runtime.setWindowTitle).toHaveBeenCalledWith('SVAdmin Studio — Orders');

    // Return to users, search, and sort
    await fireEvent.click(screen.getByTestId('gpui-nav-users'));
    await waitFor(() => {
      expect(screen.getByText('Alice Chen')).toBeTruthy();
    });

    const searchInput = screen.getByTestId('gpui-search-input');
    await fireEvent.input(searchInput, { target: { value: 'Bob' } });
    await waitFor(() => {
      expect(screen.getByText('Bob Smith')).toBeTruthy();
      expect(screen.queryByText('Alice Chen')).toBeNull();
    });
    await fireEvent.input(searchInput, { target: { value: '' } });
    await waitFor(() => {
      expect(screen.getByText('Alice Chen')).toBeTruthy();
    });

    await fireEvent.click(screen.getByTestId('gpui-sort-name'));
    await waitFor(() => {
      expect(screen.getByTestId('gpui-sort-name').textContent).toContain('↑');
    });

    // Open Create form, trigger validation, fill fields (input + select pill + boolean switch), and submit
    await fireEvent.click(screen.getByTestId('gpui-create-btn'));
    expect(screen.getByTestId('gpui-auto-form').getAttribute('data-svadmin-component')).toBe('GpuiAutoForm');

    await fireEvent.click(screen.getByTestId('gpui-form-save-btn'));
    expect(screen.getByTestId('gpui-error-name').textContent).toContain('Name is required');
    expect(screen.getByTestId('gpui-error-email').textContent).toContain('Email is required');

    await fireEvent.input(screen.getByTestId('gpui-input-name'), { target: { value: 'Grace Hopper' } });
    await fireEvent.input(screen.getByTestId('gpui-input-email'), { target: { value: 'grace@example.com' } });
    await fireEvent.click(screen.getByTestId('gpui-option-role-admin'));
    await fireEvent.click(screen.getByTestId('gpui-input-active'));
    expect(screen.getByTestId('gpui-input-active').getAttribute('aria-checked')).toBe('false');

    await fireEvent.click(screen.getByTestId('gpui-form-save-btn'));
    await waitFor(() => {
      expect(screen.getByText('Grace Hopper')).toBeTruthy();
    });

    // Open command palette and toggle dark theme
    await fireEvent.click(screen.getByTestId('gpui-palette-trigger'));
    expect(screen.getByTestId('gpui-command-palette')).toBeTruthy();
    await fireEvent.input(screen.getByTestId('gpui-command-input'), { target: { value: 'dark' } });
    await fireEvent.click(screen.getByTestId('gpui-command-item-theme:toggle'));

    await waitFor(() => {
      expect(screen.queryByTestId('gpui-command-palette')).toBeNull();
      expect(screen.getByTestId('gpui-theme-toggle').textContent?.trim()).toBe('Light mode');
    });
    expect(runtime.setCssVars).toHaveBeenCalledWith(
      expect.objectContaining({ 'sv-gpui-bg': '#0B0D12' }),
    );
    // Pressing Escape inside command palette must close palette without discarding active form
    await fireEvent.click(screen.getByTestId('gpui-create-btn'));
    expect(screen.getByTestId('gpui-auto-form')).toBeTruthy();
    await fireEvent.click(screen.getByTestId('gpui-palette-trigger'));
    expect(screen.getByTestId('gpui-command-palette')).toBeTruthy();
    await fireEvent.keyDown(screen.getByTestId('gpui-command-input'), { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('gpui-command-palette')).toBeNull();
    });
    expect(screen.getByTestId('gpui-auto-form')).toBeTruthy();
  });
});
