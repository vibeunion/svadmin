import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { renderWithI18n as render } from '../test/fixtures/render-with-i18n';
import EcosystemV5Harness from '../test/fixtures/EcosystemV5Harness.svelte';
import NumericInput from './components/NumericInput.svelte';
import VirtualTable from './components/VirtualTable.svelte';
import Tour from './components/Tour.svelte';
import Modal from './components/Modal.svelte';
import Drawer from './components/Drawer.svelte';
import type { AdminFeedbackScopeSnapshot } from './admin-feedback.svelte.js';

describe('UI Ecosystem Gap Closure V5 (Lossless BigDecimal NumericInput, VirtualTable Tree + Sticky Summary, Non-Modal Tour, Scoped useAppFeedback, Interest Invokers & closedBy)', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
    });
  });

  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
    vi.useRealTimers();
  });

  it('steps and clamps >64-bit Snowflake & high-scale decimals losslessly in NumericInput stringMode', async () => {
    const changes: Array<string | null> = [];
    const view = render(NumericInput, {
      stringMode: true,
      stringValue: '90071992547409931234.000000000000000005',
      stepString: '0.000000000000000002',
      maxString: '90071992547409931234.000000000000000008',
      minString: '90071992547409931234.000000000000000000',
      controls: true,
      onstringchange: (v) => changes.push(v),
    });

    const incBtn = view.container.querySelector<HTMLButtonElement>('button[data-numeric-step="up"]');
    expect(incBtn).not.toBeNull();
    if (incBtn) {
      await fireEvent.click(incBtn);
      await tick();
      expect(changes.at(-1)).toBe('90071992547409931234.000000000000000007');

      // 再次步进将精确钳制在 maxString 上，绝不发生 IEEE-754 截断
      await fireEvent.click(incBtn);
      await tick();
      expect(changes.at(-1)).toBe('90071992547409931234.000000000000000008');
    }
  });

  it('expands/collapses hierarchical tree rows and renders horizontally synchronized sticky summary in VirtualTable', async () => {
    const expandedSnapshots: Array<(string | number)[]> = [];
    const treeItems = [
      {
        id: 'dept-core',
        name: 'Core Platform',
        budget: 1200,
        children: [
          {
            id: 'team-runtime',
            name: 'Runtime Kernel',
            budget: 700,
            children: [{ id: 'pod-bigint', name: 'BigDecimal Pod', budget: 300 }],
          },
          { id: 'team-grid', name: 'Virtual Grid', budget: 500 },
        ],
      },
      { id: 'dept-ai', name: 'AI Copilot', budget: 800 },
    ];

    const view = render(VirtualTable, {
      items: treeItems,
      columns: [
        { key: 'name', label: 'Unit', width: '220px', fixed: 'left' },
        { key: 'budget', label: 'Budget ($k)', width: '160px', align: 'right', sortable: true },
      ],
      onExpandedRowsChange: (keys) => expandedSnapshots.push(keys),
      summary: (rows) => ({
        name: `Total (${rows.length} depts)`,
        budget: rows.reduce((sum, r) => sum + Number(r['budget'] ?? 0), 0),
      }),
    });

    // 初始折叠态：仅 2 行顶层部门可见，吸底汇总显示 2000
    expect(view.container.querySelectorAll('[data-virtual-row-index]').length).toBe(2);
    const summaryRow = view.getByTestId('virtual-table-summary-row');
    expect(summaryRow.textContent).toContain('Total (2 depts)');
    expect(summaryRow.textContent).toContain('2000');

    // 点击展开 dept-core -> 显示 4 行
    const toggleCore = view.container.querySelector<HTMLButtonElement>('button[data-virtual-tree-toggle="dept-core"]');
    expect(toggleCore).not.toBeNull();
    if (toggleCore) {
      await fireEvent.click(toggleCore);
      await tick();
      expect(expandedSnapshots.at(-1)).toEqual(['dept-core']);
      expect(view.container.querySelectorAll('[data-virtual-row-index]').length).toBe(4);
    }

    // 展开二级子节点 team-runtime -> 显示 5 行，且第三级带 data-tree-depth="2"
    const toggleRuntime = view.container.querySelector<HTMLButtonElement>('button[data-virtual-tree-toggle="team-runtime"]');
    expect(toggleRuntime).not.toBeNull();
    if (toggleRuntime) {
      await fireEvent.click(toggleRuntime);
      await tick();
      expect(view.container.querySelectorAll('[data-virtual-row-index]').length).toBe(5);
      expect(view.container.querySelector('[data-tree-depth="2"]')?.textContent).toContain('BigDecimal Pod');
    }
  });

  it('keeps body unlocked and aria-modal=false on non-modal Tour (mask={false})', async () => {
    const targetInput = document.createElement('input');
    targetInput.id = 'v5-tour-live-input';
    document.body.appendChild(targetInput);

    try {
      render(Tour, {
        open: true,
        mask: false,
        portal: false,
        steps: [
          {
            target: '#v5-tour-live-input',
            title: 'Live Interactive Step',
            description: 'Type into the field while guided tour stays afloat.',
          },
        ],
      });
      await tick();

      const dialog = document.querySelector<HTMLElement>('.svadmin-tour__panel');
      expect(dialog).not.toBeNull();
      expect(dialog?.getAttribute('aria-modal')).toBe('false');
      expect(dialog?.getAttribute('data-non-modal')).toBe('true');
      expect(document.querySelector('.svadmin-tour__dismiss')).toBeNull();
      expect(document.body.style.overflow).not.toBe('hidden');
    } finally {
      targetInput.remove();
    }
  });

  it('propagates nested ConfigProvider scope via useAppFeedback and supports Interest Invoker Alt+ArrowUp + Modal/Drawer closedBy', async () => {
    let capturedScope: AdminFeedbackScopeSnapshot | undefined;
    let confirmOutcome: boolean | undefined;

    const harness = render(EcosystemV5Harness, {
      onScopeCaptured: (s) => {
        capturedScope = s;
      },
      onConfirmResult: (ok) => {
        confirmOutcome = ok;
      },
    });

    expect(capturedScope).toMatchObject({
      hasProvider: true,
      theme: 'dark',
      colorPreset: 'emerald',
      density: 'compact',
      direction: 'rtl',
      locale: 'zh-CN',
      scopedContainer: true,
    });

    await fireEvent.click(harness.getByTestId('v5-scoped-confirm-btn'));
    await tick();
    expect(document.body.textContent).toContain('Scoped Subtree Action');
    // ConfirmDialogHost 内部嵌套了继承 direction="rtl" 的 ConfigProvider
    expect(document.body.querySelector('[dir="rtl"]')).not.toBeNull();

    // 关闭确认弹窗
    const cancelBtns = [...document.body.querySelectorAll('button')].filter((b) =>
      /取消|Cancel/iu.test(b.textContent ?? ''),
    );
    if (cancelBtns[0]) {
      await fireEvent.click(cancelBtns[0]);
      await tick();
      expect(confirmOutcome).toBe(false);
    }

    // 验证 W3C Interest Invoker 键盘 Alt+ArrowUp 无焦点抢夺预览与 Escape 收起
    const interestBtn = harness.getByTestId('v5-interest-trigger');
    interestBtn.focus();
    await fireEvent.keyDown(interestBtn, { key: 'ArrowUp', altKey: true });
    await tick();

    const interestPopup = document.body.querySelector<HTMLElement>('[data-interest-popup="true"]');
    expect(interestPopup).not.toBeNull();
    expect(interestPopup?.getAttribute('data-popover-mode')).toBe('hint');
    expect(document.activeElement).toBe(interestBtn);

    await fireEvent.keyDown(interestBtn, { key: 'Escape' });
    await tick();
    expect(document.body.querySelector('[data-interest-popup="true"]')).toBeNull();
    cleanup();

    // 验证 Modal 与 Drawer 的 W3C closedBy 映射
    render(Modal, {
      open: true,
      title: 'Locked Review Modal',
      closedBy: 'none',
    });
    await tick();
    const dialogEl = document.body.querySelector<HTMLElement>('[data-slot="dialog-content"]');
    expect(dialogEl?.getAttribute('data-closedby')).toBe('none');
    expect(dialogEl?.getAttribute('data-close-on-overlay')).toBe('false');
    cleanup();

    render(Drawer, {
      open: true,
      title: 'CloseRequest Drawer',
      closedBy: 'closerequest',
    });
    await tick();
    const sheetEl = document.body.querySelector<HTMLElement>('[data-slot="sheet"]');
    expect(sheetEl?.getAttribute('data-closedby')).toBe('closerequest');
  });
});
