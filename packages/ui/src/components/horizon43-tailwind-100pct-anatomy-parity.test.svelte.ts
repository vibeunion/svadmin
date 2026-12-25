import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BadgeRibbon,
  CronInput,
  DEFAULT_CRON_PRESETS,
  KeyValueInput,
  ProFormCron,
  ProFormKeyValue,
  ProFormSecret,
  Ribbon,
  SecretInput,
  Segmented,
  SegmentedControl,
  TagInput,
  TagsInput,
  maskSecretPreview,
  validatePosixCron5,
} from '../index.js';
import {
  BadgeRibbon as ProBadgeRibbon,
  CronInput as ProCronInput,
  KeyValueInput as ProKeyValueInput,
  ProFormCron as ProSubpathFormCron,
  ProFormKeyValue as ProSubpathFormKeyValue,
  ProFormSecret as ProSubpathFormSecret,
  SecretInput as ProSecretInput,
  Segmented as ProSegmented,
  TagInput as ProTagInput,
} from '../pro/index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-43 Wave 1: 100% (7/7) @svadmin/ui Anatomy Stylesheet Convergence <= 800L, Zero Bare --color-* in inputs-and-dialogs.css & Enterprise ProForm Parity', () => {
  it('converges ALL 7/7 @svadmin/ui anatomy stylesheets <= 800L and eliminates bare --color-*, #hex, and rgb() in inputs-and-dialogs.css', () => {
    const anatomyFiles = [
      'packages/ui/src/styles/anatomy/actions-and-badges.css',
      'packages/ui/src/styles/anatomy/content-and-metrics.css',
      'packages/ui/src/styles/anatomy/activity-and-auth.css',
      'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      'packages/ui/src/styles/anatomy/shell-and-panels.css',
      'packages/ui/src/styles/anatomy/selection-and-menus.css',
      'packages/ui/src/styles/anatomy/inputs-and-dialogs.css',
    ];

    for (const rel of anatomyFiles) {
      const css = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(css.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
    }

    const inputsDialogsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsDialogsCss).not.toContain('var(--color-');
    expect(inputsDialogsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(inputsDialogsCss).not.toMatch(/^\s*\.svadmin-dialog-header\s*\{/mu);
    expect(inputsDialogsCss).not.toMatch(/^\s*\.svadmin-dialog-footer\s*\{/mu);
    expect(inputsDialogsCss).not.toMatch(/^\s*\.svadmin-sheet-header\s*\{/mu);
    expect(inputsDialogsCss).not.toMatch(/^\s*\.svadmin-sheet-footer\s*\{/mu);
    expect(inputsDialogsCss).not.toContain('.svadmin-avatar-fallback');
    expect(inputsDialogsCss).not.toContain('.svadmin-field-renderer');

    const tokensCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/tokens.css'),
      'utf8',
    );
    expect(tokensCss).toContain('--svadmin-tooltip-bg:');

    for (const rel of [
      'packages/ui/src/recipes.ts',
      'packages/ui/src/components/ui/avatar/avatar-variants.ts',
      'packages/ui/src/components/ui/label/label.svelte',
      'packages/ui/src/components/ui/dialog/dialog-overlay.svelte',
      'packages/ui/src/components/ui/dialog/dialog-header.svelte',
      'packages/ui/src/components/ui/dialog/dialog-footer.svelte',
      'packages/ui/src/components/ui/alert-dialog/alert-dialog-overlay.svelte',
      'packages/ui/src/components/ui/alert-dialog/alert-dialog-content.svelte',
      'packages/ui/src/components/ui/sheet/sheet-header.svelte',
      'packages/ui/src/components/ui/sheet/sheet-footer.svelte',
      'packages/ui/src/components/ui/table/table-row.svelte',
      'packages/ui/src/components/ui/table/table-cell.svelte',
      'packages/ui/src/components/ui/input/input.svelte',
      'packages/ui/src/components/ui/textarea/textarea.svelte',
      'packages/ui/src/components/DetailDrawer.svelte',
      'packages/ui/src/components/Modal.svelte',
      'packages/ui/src/components/FieldRenderer.svelte',
      'packages/ui/src/components/ModalForm.svelte',
      'packages/ui/src/components/Slider.svelte',
      'packages/ui/src/components/RangeSlider.svelte',
      'packages/ui/src/components/SecretInput.svelte',
      'packages/ui/src/components/KeyValueInput.svelte',
      'packages/ui/src/components/CronInput.svelte',
      'packages/ui/src/components/pro-form/ProFormSecret.svelte',
      'packages/ui/src/components/pro-form/ProFormKeyValue.svelte',
      'packages/ui/src/components/pro-form/ProFormCron.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero hex/rgb`).not.toMatch(HEX_OR_RGB_RE);
      expect(src, `${rel} zero bare --color-*`).not.toContain('var(--color-');
    }
  });

  it('exports SecretInput, KeyValueInput, CronInput, ProFormSecret, ProFormKeyValue, ProFormCron & Segmented/BadgeRibbon/TagInput aliases with interactive parity', async () => {
    expect(SecretInput).toBe(ProSecretInput);
    expect(KeyValueInput).toBe(ProKeyValueInput);
    expect(CronInput).toBe(ProCronInput);
    expect(ProFormSecret).toBe(ProSubpathFormSecret);
    expect(ProFormKeyValue).toBe(ProSubpathFormKeyValue);
    expect(ProFormCron).toBe(ProSubpathFormCron);
    expect(Segmented).toBe(SegmentedControl);
    expect(ProSegmented).toBe(SegmentedControl);
    expect(BadgeRibbon).toBe(Ribbon);
    expect(ProBadgeRibbon).toBe(Ribbon);
    expect(TagInput).toBe(TagsInput);
    expect(ProTagInput).toBe(TagsInput);

    expect(maskSecretPreview('sk_live_9876543210abcdef', 4, 4)).toContain('sk_l');
    expect(maskSecretPreview('sk_live_9876543210abcdef', 4, 4)).toContain('cdef');
    expect(validatePosixCron5('*/15 * * * *').valid).toBe(true);
    expect(validatePosixCron5('99 * * * *').valid).toBe(false);
    expect(DEFAULT_CRON_PRESETS.length).toBeGreaterThanOrEqual(4);

    const onRegenerate = vi.fn();
    const secretView = render(SecretInput, {
      props: {
        value: 'whsec_2026_prod_9988776655',
        allowReveal: true,
        allowCopy: true,
        regenerateLabel: 'Rotate Key',
        onregenerate: onRegenerate,
      },
    });
    const secretField = secretView.getByTestId('svadmin-secret-input-field') as HTMLInputElement;
    expect(secretField.type).toBe('password');
    await fireEvent.click(secretView.getByTestId('svadmin-secret-reveal-toggle'));
    expect(secretField.type).toBe('text');
    await fireEvent.click(secretView.getByTestId('svadmin-secret-regenerate-btn'));
    expect(onRegenerate).toHaveBeenCalledTimes(1);
    secretView.unmount();

    const onKvChange = vi.fn();
    const kvView = render(KeyValueInput, {
      props: {
        entries: [
          { key: 'X-Tenant-Tier', value: 'enterprise' },
          { key: '__proto__', value: 'polluted' },
        ],
        onchange: onKvChange,
      },
    });
    await fireEvent.click(kvView.getByTestId('svadmin-kv-add-btn'));
    expect(onKvChange).toHaveBeenCalled();
    const [, emittedRecord] = onKvChange.mock.calls[0] as [
      readonly { key: string; value: string }[],
      Record<string, string>,
    ];
    expect(emittedRecord['X-Tenant-Tier']).toBe('enterprise');
    expect(Object.prototype.hasOwnProperty.call(emittedRecord, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    kvView.unmount();

    const onCronChange = vi.fn();
    const cronView = render(CronInput, {
      props: {
        value: '0 * * * *',
        onchange: onCronChange,
      },
    });
    expect(cronView.getByTestId('svadmin-cron-validity-badge')).toBeTruthy();
    const firstPreset = DEFAULT_CRON_PRESETS[0];
    if (!firstPreset) throw new Error('Expected default cron preset');
    await fireEvent.click(cronView.getByTestId(`svadmin-cron-preset-${firstPreset.label}`));
    expect(onCronChange).toHaveBeenCalledWith(
      firstPreset.expression,
      expect.objectContaining({ valid: true }),
    );
    cronView.unmount();

    const proSecretView = render(ProFormSecret, {
      props: {
        name: 'webhookSigningKey',
        label: 'Webhook Signing Secret',
        value: 'whsec_live_abcdef123456',
      },
    });
    expect(proSecretView.getByText('Webhook Signing Secret')).toBeTruthy();
    proSecretView.unmount();

    const proKvView = render(ProFormKeyValue, {
      props: {
        name: 'upstreamHeaders',
        label: 'Upstream Forwarding Headers',
        valueFormat: 'entries',
        value: [{ key: 'X-Region', value: 'ap-northeast-1' }],
      },
    });
    expect(proKvView.getByText('Upstream Forwarding Headers')).toBeTruthy();
    proKvView.unmount();

    const proCronView = render(ProFormCron, {
      props: {
        name: 'snapshotSchedule',
        label: 'Snapshot Schedule (UTC)',
        value: '0 2 * * *',
      },
    });
    expect(proCronView.getByText('Snapshot Schedule (UTC)')).toBeTruthy();
    proCronView.unmount();
  });
});
