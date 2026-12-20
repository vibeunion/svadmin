import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { getColorTheme } from '@svadmin/core';
import DrawerForm from './components/DrawerForm.svelte';
import ModalForm from './components/ModalForm.svelte';
import ThemeSettingsDrawer from './components/ThemeSettingsDrawer.svelte';
import { importUiPreferencesSnapshot } from './ui-preferences-snapshot.js';
import {
  resetUiPreferences,
  shouldUseNativeInvokerForTarget,
  synthesizeActiveUiBrandTheme,
  uiPreferences,
  updateUiPreferences,
} from './index.js';

describe('V6 deep integrations: Global OKLCH ThemeSettingsDrawer, Invoker sentinel routing & confirmDirtyDiff forms', () => {
  afterEach(() => {
    resetUiPreferences();
    document.body.innerHTML = '';
  });

  it('wires OKLCH 10-step palette, WCAG AA auto-remediation, neutralTint, density geometry vars, and DTCG seed import into ThemeSettingsDrawer', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const instance = mount(ThemeSettingsDrawer, {
      target: host,
      props: { open: true, showTrigger: false },
    });
    flushSync();

    const oklchStrip = document.querySelector('[data-testid="oklch-live-strip"]');
    expect(oklchStrip).not.toBeNull();

    const amberBtn = document.querySelector<HTMLButtonElement>('[data-testid="oklch-seed-amber"]');
    expect(amberBtn).not.toBeNull();
    amberBtn?.click();
    flushSync();

    expect(getColorTheme()).toBe('custom');
    expect(uiPreferences.customBrandColor.toUpperCase()).toBe('#FFD60A');

    const amberTheme = synthesizeActiveUiBrandTheme(uiPreferences);
    expect(amberTheme.primaryScale).toHaveLength(10);
    expect(amberTheme.allPairsPassAA).toBe(true);
    const lightPrimary = amberTheme.contrastReport.find((p) => p.id === 'light-primary');
    expect(lightPrimary?.ratio).toBeGreaterThanOrEqual(4.5);

    updateUiPreferences({ customBrandColor: '#3B82F6', highContrast: true, neutralTint: 0.02, densityPreset: 'compact' });
    flushSync();
    const aaaTheme = synthesizeActiveUiBrandTheme(uiPreferences);
    expect(aaaTheme.contrastReport.some((p) => p.remediated)).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--svadmin-control-height')).toBe('31px');

    const dtcgImport = importUiPreferencesSnapshot(
      JSON.stringify({
        $schema: 'https://tr.designtokens.org/format/',
        $extensions: { 'svadmin.neutralTint': 0.022 },
        color: {
          seed: { $type: 'color', $value: '#722ED1' },
        },
        spacing: {
          density: { $type: 'string', $value: 'comfortable' },
        },
      }),
    );
    expect(dtcgImport.ok).toBe(true);
    expect(uiPreferences.customBrandColor).toBe('#722ED1');
    expect(uiPreferences.neutralTint).toBe(0.022);
    expect(document.documentElement.style.getPropertyValue('--svadmin-control-height')).toBe('40px');

    unmount(instance);
  });

  it('distinguishes native <dialog>/[popover] invoker targets from SVAdmin [data-svadmin-invoker-target] sentinels', () => {
    const sentinel = document.createElement('span');
    sentinel.id = 'svadmin-modal-sentinel';
    sentinel.setAttribute('data-svadmin-invoker-target', 'Modal');
    document.body.appendChild(sentinel);

    expect(shouldUseNativeInvokerForTarget('svadmin-modal-sentinel', 'show-modal', document)).toBe(false);
  });

  it('intercepts ModalForm & DrawerForm submission when confirmDirtyDiff is enabled, supports per-field revert, and submits on confirmation', async () => {
    const submittedPayloads: Array<Record<string, unknown>> = [];
    let formApi: { setFieldValue: (name: string, val: unknown) => void; submit: () => Promise<void> } | undefined;

    const host = document.createElement('div');
    document.body.appendChild(host);
    const modal = mount(ModalForm, {
      target: host,
      props: {
        open: true,
        title: 'Gateway Audit Modal',
        initialValues: { routeCluster: 'sg-core-01', ownerTeam: 'platform-sre' },
        confirmDirtyDiff: {
          fieldLabels: { routeCluster: 'Route Cluster', ownerTeam: 'Owner Team' },
        },
        formRef: (api) => {
          formApi = api;
        },
        onFinish: (values) => {
          submittedPayloads.push(values);
        },
      },
    });
    flushSync();

    formApi?.setFieldValue('routeCluster', 'sg-core-02-ha');
    formApi?.setFieldValue('ownerTeam', 'edge-ops-team');
    flushSync();

    await formApi?.submit();
    flushSync();

    // Submission should be paused by FormDirtyDiffModal
    expect(submittedPayloads).toHaveLength(0);
    const diffBody = document.querySelector('[data-testid="form-dirty-diff-modal-body"]');
    expect(diffBody).not.toBeNull();
    expect(diffBody?.textContent).toContain('sg-core-02-ha');
    expect(diffBody?.textContent).toContain('edge-ops-team');

    // Revert ownerTeam via per-field revert button
    const revertBtn = document.querySelector<HTMLButtonElement>('[data-testid="dirty-diff-revert-ownerTeam"]');
    expect(revertBtn).not.toBeNull();
    revertBtn?.click();
    flushSync();

    expect(document.querySelector('[data-testid="dirty-diff-row-ownerTeam"]')).toBeNull();

    // Click Confirm & Submit inside FormDirtyDiffModal
    const confirmBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      /Confirm & Submit|确认并提交/.test(b.textContent ?? ''),
    );
    expect(confirmBtn).not.toBeUndefined();
    confirmBtn?.click();
    await Promise.resolve();
    await Promise.resolve();
    flushSync();

    expect(submittedPayloads).toHaveLength(1);
    expect(submittedPayloads[0]).toEqual({
      routeCluster: 'sg-core-02-ha',
      ownerTeam: 'platform-sre',
    });

    unmount(modal);

    // Verify DrawerForm confirmDirtyDiff parity as well
    const drawerSubmitted: Array<Record<string, unknown>> = [];
    let drawerApi: { setFieldValue: (name: string, val: unknown) => void; submit: () => Promise<void> } | undefined;
    const drawer = mount(DrawerForm, {
      target: host,
      props: {
        open: true,
        title: 'Gateway Audit Drawer',
        initialValues: { maxQps: 5000 },
        confirmDirtyDiff: true,
        formRef: (api) => {
          drawerApi = api;
        },
        onFinish: (vals) => {
          drawerSubmitted.push(vals);
        },
      },
    });
    flushSync();

    drawerApi?.setFieldValue('maxQps', 9000);
    flushSync();
    await drawerApi?.submit();
    flushSync();
    expect(drawerSubmitted).toHaveLength(0);
    expect(document.querySelector('[data-testid="dirty-diff-row-maxQps"]')).not.toBeNull();

    const drawerConfirm = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      /Confirm & Submit|确认并提交/.test(b.textContent ?? ''),
    );
    drawerConfirm?.click();
    await Promise.resolve();
    await Promise.resolve();
    flushSync();
    expect(drawerSubmitted).toEqual([{ maxQps: 9000 }]);

    unmount(drawer);
  });
});
