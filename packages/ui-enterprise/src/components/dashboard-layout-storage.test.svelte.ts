import { describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import DashboardLayoutStorage from './DashboardLayoutStorage.svelte';

describe('DashboardLayoutStorage component suite', () => {
  it('renders presets in EN and ZH and handles selection', async () => {
    const onSelect = vi.fn();
    const { getByText, getAllByText, container, unmount } = renderWithI18n(DashboardLayoutStorage, {
      onSelectPreset: onSelect,
    }, 'en');

    expect(getByText('Dashboard Layout Presets')).toBeTruthy();
    expect(getByText('Executive Overview')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="dashboard-layout-storage"]')).toBeTruthy();

    const applyBtns = getAllByText('Apply Layout');
    expect(applyBtns.length).toBeGreaterThan(0);
    if (applyBtns[0]) await fireEvent.click(applyBtns[0]);
    expect(onSelect).toHaveBeenCalled();
    unmount();

    const zhView = renderWithI18n(DashboardLayoutStorage, {}, 'zh-CN');
    expect(zhView.getByText('大屏排版预设方案库')).toBeTruthy();
    expect(zhView.getByText('高管经营全景大屏')).toBeTruthy();
  });

  it('saves new preset through inline form and supports JSON export/import', async () => {
    const onSave = vi.fn();
    const onExport = vi.fn();
    const onImport = vi.fn();
    const { getByText, getAllByText, getByPlaceholderText, container } = renderWithI18n(DashboardLayoutStorage, {
      onSaveCurrentAsPreset: onSave,
      onExportLayout: onExport,
      onImportPresets: onImport,
    }, 'en');

    await fireEvent.click(getByText('Save Preset'));
    const nameInput = getByPlaceholderText('Enter preset name (e.g. Ops Command Center)…');
    await fireEvent.input(nameInput, { target: { value: 'My Ops Board' } });

    const saveBtns = getAllByText('Save Preset');
    const confirmBtn = saveBtns[saveBtns.length - 1];
    if (confirmBtn) await fireEvent.click(confirmBtn);
    expect(onSave).toHaveBeenCalledWith('My Ops Board', '');

    const exportBtn = container.querySelector('[data-layout-export-btn]');
    expect(exportBtn).toBeTruthy();
    if (exportBtn) await fireEvent.click(exportBtn);
    expect(onExport).toHaveBeenCalledTimes(1);

    const importInput = container.querySelector('[data-layout-import-input]') as HTMLInputElement | null;
    expect(importInput).toBeTruthy();
    if (importInput) {
      const importedPayload = JSON.stringify([
        {
          id: 'preset-imported-1',
          name: 'Imported NOC Board',
          items: [{ id: 'w-imp', title: 'Imported KPI', w: 6, h: 2, widgetType: 'kpi' }],
        },
      ]);
      const mockFile = {
        name: 'presets.json',
        text: async () => importedPayload,
      };
      Object.defineProperty(importInput, 'files', {
        value: [mockFile],
        configurable: true,
      });
      await fireEvent.change(importInput);
      await waitFor(() => expect(onImport).toHaveBeenCalledTimes(1));
      expect(getByText('Imported NOC Board')).toBeTruthy();
    }
  });

  it('persists presets and active preset via storageKey in localStorage and reacts to setLocale', async () => {
    const storageKey = 'svadmin-test-dashboard-presets-r7';
    window.localStorage.removeItem(storageKey);

    const view1 = renderWithI18n(DashboardLayoutStorage, { storageKey }, 'en');
    await view1.wrapper.setLocale('zh-CN');
    expect(view1.getByText('大屏排版预设方案库')).toBeTruthy();

    await fireEvent.click(view1.getByText('另存为方案'));
    await fireEvent.input(view1.getByPlaceholderText('输入大屏方案名称 (如：双十一作战指挥大屏)…'), {
      target: { value: 'Persistent Ops View' },
    });
    const saveBtns = view1.getAllByText('保存方案');
    const confirmBtn = saveBtns[saveBtns.length - 1];
    if (confirmBtn) await fireEvent.click(confirmBtn);

    const savedRaw = window.localStorage.getItem(storageKey);
    expect(savedRaw).toContain('Persistent Ops View');
    view1.unmount();

    const view2 = renderWithI18n(DashboardLayoutStorage, { storageKey }, 'en');
    expect(view2.getByText('Persistent Ops View')).toBeTruthy();
    window.localStorage.removeItem(storageKey);
  });
});
