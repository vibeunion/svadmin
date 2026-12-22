import { render, fireEvent } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import {
  MINI_DENSITY_METRICS,
  resolveMiniDensityStyleVars,
  resolveSemanticAnatomy,
} from '../semantic-anatomy.js';
import TooltipSingletonGroup from './TooltipSingletonGroup.svelte';
import { createTooltipSingletonController } from './tooltip-singleton.svelte.js';
import Modal from './Modal.svelte';
import ModalContextHolder from './ModalContextHolder.svelte';
import { clampModalDragOffsetToViewport, resolveOverlayMaskConfig, useModal } from './use-modal.svelte.js';
import NumericInput from './NumericInput.svelte';
import SplitGroup from './SplitGroup.svelte';
import DataTable from './DataTable.svelte';

describe('Horizon-11 P2 (h11-8 & h11-9): Semantic anatomy expansion, 24px mini density, TooltipSingleton, Modal/Drawer mask+drag+useModal, and NumericInput spinner', () => {
  it('h11-8: supports new semantic anatomy slots (SplitGroup, TreeTable, TooltipSingleton) and 24px mini density contract', () => {
    expect(MINI_DENSITY_METRICS.controlHeightPx).toBe(24);
    expect(MINI_DENSITY_METRICS.tableCellVerticalPaddingPx).toBe(2);
    expect(resolveMiniDensityStyleVars(true)).toContain('--svadmin-control-height-mini:24px');
    expect(resolveMiniDensityStyleVars(true)).toContain('--svadmin-table-cell-py-mini:2px');

    const resolved = resolveSemanticAnatomy({
      component: 'SplitGroup',
      props: { direction: 'horizontal' },
      classNames: ({ props }) => ({
        root: props['direction'] === 'horizontal' ? 'custom-split-h' : 'custom-split-v',
        resizer: 'custom-resizer',
      }),
    });
    expect(resolved.classes.root).toBe('custom-split-h');
    expect(resolved.classes.resizer).toBe('custom-resizer');

    const sg = render(SplitGroup, {
      props: {
        direction: 'horizontal',
        classNames: { root: 'split-semantic-test' },
      },
    });
    expect(sg.container.querySelector('.split-semantic-test')).toBeTruthy();

    const dt = render(DataTable, {
      props: {
        size: 'mini',
        columns: [{ key: 'sku', title: 'SKU', dataIndex: 'sku' }],
        data: [{ id: 1, sku: 'WAFER-01' }],
      },
    });
    const td = dt.container.querySelector('tbody td');
    expect(td?.className).toContain('py-[2px]');
  });

  it('h11-9: TooltipSingletonController & TooltipSingletonGroup pan smoothly across adjacent triggers without re-entry flicker', () => {
    const ctrl = createTooltipSingletonController({ openDelayMs: 0, closeDelayMs: 100, warmGraceMs: 300 });
    ctrl.activate({ id: 'btn-a', content: 'Bold', rect: { left: 20, top: 40, width: 32, height: 32 } }, 1000);
    expect(ctrl.open).toBe(true);
    expect(ctrl.panning).toBe(false);
    expect(ctrl.active?.id).toBe('btn-a');

    // Moving immediately to adjacent trigger transitions coordinates with panning=true
    ctrl.activate({ id: 'btn-b', content: 'Italic', rect: { left: 60, top: 40, width: 32, height: 32 } }, 1050);
    expect(ctrl.open).toBe(true);
    expect(ctrl.panning).toBe(true);
    expect(ctrl.active?.id).toBe('btn-b');
    expect(ctrl.coords.x).toBe(76);
    ctrl.dispose();

    const grp = render(TooltipSingletonGroup, { props: { openDelayMs: 0 } });
    expect(grp.container.querySelector('[data-svadmin-component="TooltipSingletonGroup"]')).toBeTruthy();
  });

  it('h11-9: Modal mask: { blur, closable }, viewport-clamped drag utility, and useModal() imperative async confirmation work end-to-end', async () => {
    const maskCfg = resolveOverlayMaskConfig({ blur: true, closable: false }, undefined);
    expect(maskCfg).toEqual({ visible: true, blur: true, maskClosable: false });

    const clamped = clampModalDragOffsetToViewport({
      deltaX: 900,
      deltaY: -600,
      initialRect: { left: 300, top: 200, width: 400, height: 260 },
      viewportWidth: 1024,
      viewportHeight: 768,
      minMarginPx: 12,
    });
    expect(clamped.x).toBe(312); // 1024 - 12 - 700
    expect(clamped.y).toBe(-188); // 12 - 200

    const modalCtrl = useModal();
    const holder = render(ModalContextHolder, { props: { controller: modalCtrl } });
    const promise = modalCtrl.confirm({
      title: 'Purge stale cache?',
      content: 'This will evict 42 regional shards.',
      mask: { blur: true, closable: false },
    });

    await Promise.resolve();
    expect(modalCtrl.items).toHaveLength(1);
    const firstModal = modalCtrl.items[0];
    if (!firstModal) throw new Error('Expected active modal item');
    modalCtrl.settle(firstModal.key, true);
    await expect(promise).resolves.toBe(true);
    holder.unmount();
    void Modal;
  });

  it('h11-9: NumericInput supports mode="spinner" symmetric flanking [ - | value | + ] stepper layout', async () => {
    const onChange = vi.fn();
    const { container } = render(NumericInput, {
      props: {
        value: 10,
        step: 5,
        mode: 'spinner',
        onchange: onChange,
      },
    });
    const decBtn = container.querySelector('[data-numeric-step="down"]') as HTMLButtonElement | null;
    const incBtn = container.querySelector('[data-numeric-step="up"]') as HTMLButtonElement | null;
    if (!decBtn || !incBtn) throw new Error('Expected spinner buttons');

    await fireEvent.click(incBtn);
    expect(onChange).toHaveBeenCalledWith(15);
    await fireEvent.click(decBtn);
    expect(onChange).toHaveBeenCalledWith(10);
  });
});
