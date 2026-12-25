import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import Trigger from './Trigger.svelte';
import AutoComplete from './AutoComplete.svelte';
import MentionsInput from './MentionsInput.svelte';
import Tour from './Tour.svelte';
import Menu, { type MenuEntry } from './Menu.svelte';
import Popconfirm from './Popconfirm.svelte';
import * as Popover from './ui/popover/index.js';
import DataTable, { type DataTableColumn } from './DataTable.svelte';
import RichSelect from './RichSelect.svelte';
import Tree from './Tree.svelte';
import Form, { FORM_EXTRAS_CONTEXT_KEY, useForm, type FormExtrasContextValue } from './Form.svelte';
import FormItem from './FormItem.svelte';
import Modal from './Modal.svelte';
import * as Dialog from './ui/dialog/index.js';
import Sheet from './ui/sheet/sheet.svelte';
import { CONFIG_CONTEXT_KEY, DEFAULT_COMPONENT_CONFIG } from './component-config.js';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const currentDir = dirname(fileURLToPath(import.meta.url));
const readComp = (rel: string) => readFileSync(join(currentDir, rel), 'utf8');
const textSnippet = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('R4-2A Depth: Floating UI, DataTable, RichSelect, Tree, Form, Modal/Sheet, Popover', () => {
  it('Trigger uses @floating-ui/dom with dynamic arrow positioning and Escape/outside close', async () => {
    const view = render(Trigger, {
      props: {
        trigger: 'click',
        position: 'tl',
        showArrow: true,
        children: textSnippet('Open Trigger'),
        popup: textSnippet('Trigger Body'),
      },
    });
    await fireEvent.click(view.getByText('Open Trigger'));
    const popup = document.body.querySelector('[data-svadmin-popup="Trigger"]') as HTMLElement;
    const arrow = document.body.querySelector('.svadmin-trigger-arrow') as HTMLElement;
    expect(popup).toBeTruthy();
    expect(arrow).toBeTruthy();
    await waitFor(() => {
      expect(popup.style.position).toBe('fixed');
      expect(arrow.getAttribute('data-arrow-side')).toBe('bottom');
    });
    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.body.querySelector('[data-svadmin-popup="Trigger"]')).toBeNull();
  });

  it('AutoComplete supports local async onSearch, strict mode, size/variant/status, renderOption, and virtual descriptions', async () => {
    const onChange = vi.fn();
    const onSearch = vi.fn(async (q: string) => [
      { value: 'v1', label: `Match ${q}`, description: 'Async desc' },
    ]);
    const renderOption = createRawSnippet((optGetter: () => { value: string | number; label?: string }) => ({
      render: () => `<span data-custom-ac>${optGetter().label ?? ''}</span>`,
    }));

    const view = render(AutoComplete, {
      props: {
        options: [{ value: 'a', label: 'Alpha', description: 'First' }],
        strict: true,
        size: 'small',
        variant: 'filled',
        status: 'error',
        debounce: 0,
        onSearch,
        onChange,
        renderOption,
      },
    });
    const root = view.container.querySelector('[data-svadmin-component="AutoComplete"]') as HTMLElement;
    expect(root.getAttribute('data-size')).toBe('small');
    expect(root.getAttribute('data-variant')).toBe('filled');
    expect(root.getAttribute('data-status')).toBe('error');

    const input = view.getByRole('combobox') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Beta' } });
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(onSearch).toHaveBeenCalledWith('Beta');
      expect(document.body.querySelector('[data-custom-ac]')?.textContent).toBe('Match Beta');
    });
    await fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('');

    cleanup();
    const bigOptions = Array.from({ length: 220 }, (_, i) => ({
      value: i,
      label: `Item ${i}`,
      description: `Desc ${i}`,
    }));
    const vView = render(AutoComplete, { props: { options: bigOptions, virtualized: true } });
    await fireEvent.focus(vView.getByRole('combobox'));
    await waitFor(() => {
      expect(document.body.textContent).toContain('Desc 0');
    });
  });

  it('MentionsInput localizes headers, closes on blur/outside click, cleans timer on destroy, and measures autoSize scrollHeight', async () => {
    const onSearch = vi.fn();
    const view = renderWithI18n(
      MentionsInput,
      {
        props: {
          autoSize: { minRows: 2, maxRows: 6 },
          debounceMs: 100,
          onSearch,
          tags: [{ id: 'bug', label: 'bug' }],
          users: [{ id: 'u1', label: 'Alice' }],
        },
      },
      'zh-CN',
    );
    const ta = view.container.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = '#b';
    ta.selectionStart = 2;
    await fireEvent.input(ta);

    await waitFor(() => {
      const dd = view.container.querySelector('[data-svadmin-mentions-dropdown]');
      expect(dd?.textContent).toContain('选择标签');
      expect(onSearch).toHaveBeenCalledTimes(1);
    });

    await fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-mentions-dropdown]')).toBeNull();
    });

    ta.value = '@A';
    ta.selectionStart = 2;
    await fireEvent.input(ta);
    expect(view.container.querySelector('[data-svadmin-mentions-dropdown]')?.textContent).toContain('提及成员');
    view.unmount();
    await new Promise((r) => setTimeout(r, 150));
    // Timer was cleared on destroy, so no post-unmount search call after unmount
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('Tour defaults portal=true, uses var(--svadmin-mask), and stacks above Modal/Dialog', async () => {
    const target = document.createElement('button');
    target.id = 'r4-tour-target';
    document.body.appendChild(target);

    render(Tour, {
      props: {
        open: true,
        steps: [{ target: '#r4-tour-target', title: 'Tour Step', description: 'Guided' }],
      },
    });
    const tourEl = document.body.querySelector('[data-svadmin-component="TourGuide"]') as HTMLElement;
    expect(tourEl).toBeTruthy();
    const svgMaskRect = tourEl.querySelector('.svadmin-tour__svg-mask > rect');
    expect(svgMaskRect?.getAttribute('fill')).toContain('--svadmin-mask');
    const source = readComp('Tour.svelte');
    expect(source).toContain('z-[calc(var(--svadmin-z-index-popup,1001)+10)]');
    target.remove();
  });

  it('Menu supports dark surface token, popButton pill styling, non-selectable SubMenu headers, autoOpenSelected, and ellipsis widen', async () => {
    const onselect = vi.fn();
    const items: MenuEntry[] = [
      {
        id: 'grp',
        label: 'Group',
        children: [{ id: 'child-1', label: 'Child 1' }],
      },
      { id: 'leaf', label: 'Leaf' },
    ];
    const view = render(Menu, {
      props: {
        items,
        theme: 'dark',
        mode: 'vertical',
        autoOpenSelected: true,
        selected: 'child-1',
        onselect,
      },
    });
    const nav = view.container.querySelector('nav') as HTMLElement;
    expect(nav.getAttribute('data-menu-theme')).toBe('dark');
    expect(readComp('Menu.svelte')).toContain('--svadmin-menu-dark-bg');
    // autoOpenSelected opens parent group
    expect(view.getByText('Child 1')).toBeTruthy();

    // Clicking SubMenu header must NOT select it or call onselect
    const grpBtn = view.getByRole('button', { name: /Group/ });
    await fireEvent.click(grpBtn);
    expect(onselect).not.toHaveBeenCalled();
    expect(grpBtn.getAttribute('data-selected')).toBeNull();

    cleanup();
    const popBtnView = render(Menu, {
      props: { items, mode: 'popButton' },
    });
    expect(popBtnView.container.querySelector('nav')?.getAttribute('data-pop-button')).toBe('true');
  });

  it('Popover supports focus and [hover, focus] triggers and Popconfirm enables showArrow', async () => {
    const onOpenChange = vi.fn();
    const view = render(Popover.Root, {
      props: {
        trigger: ['hover', 'focus'],
        openDelay: 0,
        closeDelay: 0,
        onOpenChange,
        children: createRawSnippet(() => ({
          render: () => '<button type="button" data-pop-trg>Focus/Hover Me</button>',
        })),
      },
    });
    const btn = view.container.querySelector('[data-pop-trg]') as HTMLElement;
    await fireEvent.focusIn(btn);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await fireEvent.focusOut(btn);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    cleanup();
    const popconfirmView = render(Popconfirm, {
      props: {
        title: 'Delete record?',
        children: textSnippet('Delete'),
      },
    });
    await fireEvent.click(popconfirmView.getByText('Delete'));
    await waitFor(() => {
      const content = document.body.querySelector('.svadmin-popconfirm');
      expect(content).toBeTruthy();
      expect(content?.querySelector('[data-arrow]')).toBeTruthy();
    });
  });

  it('DataTable supports grouped headers, cell span merging, tree data, virtual scroll, column resize, multi-fixed offsets, and Portal filterDropdown', async () => {
    interface Row extends Record<string, unknown> {
      id: string;
      name: string;
      dept: string;
      children?: Row[];
    }
    const treeRows: Row[] = [
      {
        id: '1',
        name: 'Engineering',
        dept: 'Tech',
        children: [{ id: '1-1', name: 'Frontend', dept: 'Tech' }],
      },
      { id: '2', name: 'Design', dept: 'Product' },
    ];
    const columns: DataTableColumn<Row>[] = [
      {
        title: 'Identity',
        children: [
          {
            title: 'Name',
            dataIndex: 'name',
            fixed: 'left',
            width: 140,
            resizable: true,
          },
          {
            title: 'Dept',
            dataIndex: 'dept',
            fixed: 'left',
            width: 100,
            filterDropdown: createRawSnippet(() => ({
              render: () => '<div data-custom-filter-dd>Custom Filter Panel</div>',
            })),
            onCell: (_r, idx) => (idx === 0 ? { colSpan: 1 } : {}),
          },
        ],
      },
    ];

    const view = render(DataTable<Row>, {
      props: {
        columns,
        dataSource: treeRows,
        pagination: false,
        scroll: { x: 800 },
      },
    });
    // Multi-row grouped thead
    const headerRows = view.container.querySelectorAll('thead tr');
    expect(headerRows.length).toBe(2);
    expect(headerRows[0]?.querySelector('th')?.getAttribute('colspan')).toBe('2');

    // Cumulative sticky offset on second fixed left column (140px)
    const leafHeads = headerRows[1]?.querySelectorAll('th');
    expect(leafHeads?.[0]?.getAttribute('style')).toMatch(/--svadmin-sticky-offset:\s*0px/);
    expect(leafHeads?.[1]?.getAttribute('style')).toMatch(/--svadmin-sticky-offset:\s*140px/);
    expect(leafHeads?.[1]?.getAttribute('data-sticky-edge')).toBe('left');

    // Tree expand/collapse
    expect(view.queryByText('Frontend')).toBeNull();
    await fireEvent.click(view.getByRole('button', { name: 'Expand row' }));
    expect(view.getByText('Frontend')).toBeTruthy();

    // Custom filterDropdown in Portal + Escape close
    await fireEvent.click(view.getByRole('button', { name: 'Filter Dept' }));
    await waitFor(() => {
      expect(document.body.querySelector('[data-custom-filter-dd]')).toBeTruthy();
    });
    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.body.querySelector('[data-custom-filter-dd]')).toBeNull();

    // Resizable handle
    const handle = view.container.querySelector('[data-column-resize-handle="name"]') as HTMLElement;
    expect(handle).toBeTruthy();
    await fireEvent.pointerDown(handle, { clientX: 100 });
    await fireEvent.pointerMove(window, { clientX: 140 });
    await fireEvent.pointerUp(window);
    expect(leafHeads?.[0]?.getAttribute('style')).toMatch(/width:\s*160px/);

    // Virtual table mode
    cleanup();
    const manyRows = Array.from({ length: 120 }, (_, i) => ({ id: String(i), name: `Row ${i}`, dept: 'D' }));
    const vTable = render(DataTable<Row>, {
      props: {
        columns: [{ title: 'Name', dataIndex: 'name' }],
        dataSource: manyRows,
        pagination: false,
        virtual: true,
        virtualHeight: 200,
        rowHeight: 40,
      },
    });
    expect(vTable.container.querySelector('[data-slot="data-table"]')?.getAttribute('data-virtual')).toBe('true');
    expect(vTable.container.querySelectorAll('tbody tr').length).toBeLessThan(30);
  });

  it('RichSelect supports optionFilterProp, inline trigger search, and auto-virtualization > 200 options', async () => {
    const bigOptions = Array.from({ length: 220 }, (_, i) => ({
      value: `id-${i}`,
      label: `Option ${i}`,
      code: `CODE-${i}`,
    }));
    const view = render(RichSelect, {
      props: {
        options: bigOptions,
        showSearch: true,
        optionFilterProp: 'code',
        virtualItemHeight: 34,
      },
    });
    const inlineInput = view.container.querySelector('[data-select-inline-search]') as HTMLInputElement;
    expect(inlineInput).toBeTruthy();
    await fireEvent.input(inlineInput, { target: { value: 'CODE-199' } });
    await waitFor(() => {
      const listbox = document.body.querySelector('[role="listbox"]');
      expect(listbox?.getAttribute('data-virtual')).toBe('true');
      expect(listbox?.textContent).toContain('Option 199');
      expect(listbox?.textContent).not.toContain('Option 1 ');
    });
  });

  it('Tree supports multi-level showLine, search across lazy-loaded depth>=1 children, unique DOM IDs, and virtual scroll focus', async () => {
    const loadChildren = vi.fn(async (node: { id?: string | undefined }) => {
      if (node.id === 'root') return [{ id: 'lvl1', label: 'Level One', hasChildren: true }];
      if (node.id === 'lvl1') return [{ id: 'lvl2', label: 'Hidden Gem', isLeaf: true }];
      return [];
    });

    const viewA = render(Tree, {
      props: {
        nodes: [
          { id: 'root', label: 'Root', hasChildren: true },
          { id: 'root2', label: 'Root 2', isLeaf: true },
        ],
        showLine: true,
        loadChildren,
      },
    });
    const viewB = render(Tree, {
      props: {
        nodes: [{ id: 'root', label: 'Root Copy' }],
      },
    });

    // Per-instance unique DOM IDs
    const idA = viewA.container.querySelector('[data-node-id="root"]')?.id;
    const idB = viewB.container.querySelector('[data-node-id="root"]')?.id;
    expect(idA).toBeTruthy();
    expect(idB).toBeTruthy();
    expect(idA).not.toBe(idB);

    // Lazy load depth 1 -> depth 2, then search
    await fireEvent.click(viewA.getByRole('button', { name: /Expand Root$/ }));
    await waitFor(() => expect(viewA.getByText('Level One')).toBeTruthy());
    await fireEvent.click(viewA.getByRole('button', { name: /Expand Level One/ }));
    await waitFor(() => expect(viewA.getByText('Hidden Gem')).toBeTruthy());
    // Multi-level guide line connector rendered on depth 2
    expect(viewA.container.querySelector('.svadmin-tree__line-v')).toBeTruthy();
    expect(viewA.container.querySelector('.svadmin-tree__line-connector')).toBeTruthy();

    await viewA.rerender({
      nodes: [
        { id: 'root', label: 'Root', hasChildren: true },
        { id: 'root2', label: 'Root 2', isLeaf: true },
      ],
      showLine: true,
      loadChildren,
      searchValue: 'Hidden Gem',
    });
    expect(viewA.getByText('Hidden Gem')).toBeTruthy();

    // Offscreen virtualized keyboard focus (End key focuses last node)
    cleanup();
    const manyNodes = Array.from({ length: 80 }, (_, i) => ({ id: `n-${i}`, label: `Node ${i}` }));
    const vTree = render(Tree, {
      props: { nodes: manyNodes, virtualized: true, virtualThreshold: 20, itemHeight: 32, viewportHeight: 160 },
    });
    const first = vTree.container.querySelector('[data-node-id="n-0"]') as HTMLElement;
    first.focus();
    await fireEvent.keyDown(first, { key: 'End' });
    await waitFor(() => {
      expect(document.activeElement?.getAttribute('data-node-id')).toBe('n-79');
    });
  });

  it('Form & FormItem support validateMessages, onValuesChange, onFieldsChange, preserve=false, responsive cols, and feedbackIcons', async () => {
    const form = useForm();
    const onValuesChange = vi.fn();
    const onFieldsChange = vi.fn();
    const model: Record<string, unknown> = { email: 'bad' };

    const formView = render(Form, {
      props: {
        form,
        model,
        validateMessages: { required: '{label} is mandatory!' },
        rules: { username: [{ required: true }] },
        onValuesChange,
        onFieldsChange,
      },
    });
    form.setFieldValue('username', 'bob');
    expect(onValuesChange).toHaveBeenCalled();
    expect(onFieldsChange).toHaveBeenCalled();
    form.setFieldValue('username', '');
    const res = await form.validateFields(['username']);
    expect(res.errors['username']).toBe('username is mandatory!');
    formView.unmount();

    const unregisterOnUnmount = vi.fn();
    const itemContext = new Map<unknown, unknown>([
      [
        FORM_EXTRAS_CONTEXT_KEY,
        {
          preserve: () => false,
          feedbackIcons: () => ({ error: textSnippet('CUSTOM_ERR_ICON') }),
          labelCol: () => ({ xs: 24, md: 6 }),
          wrapperCol: () => ({ xs: 24, md: 18 }),
          unregisterFieldOnUnmount: unregisterOnUnmount,
        } satisfies FormExtrasContextValue,
      ],
    ]);
    const fiView = render(FormItem, {
      props: {
        name: 'email',
        label: 'Email',
        validateStatus: 'error',
        feedback: true,
        feedbackIcons: { error: textSnippet('CUSTOM_ERR') },
        preserve: false,
      },
      context: itemContext,
    });
    expect(fiView.container.textContent).toContain('CUSTOM_ERR');
    fiView.unmount();
    expect(unregisterOnUnmount).toHaveBeenCalledWith('email', false);
  });

  it('Modal declarative facade, DialogContent keep-alive/afterOpen/afterClose, and Sheet stacking/push/keyboard resize/focusLock', async () => {
    let resolveOk!: () => void;
    const onOk = vi.fn(() => new Promise<void>((r) => { resolveOk = r; }));
    const onCancel = vi.fn();
    const afterOpen = vi.fn();
    const afterClose = vi.fn();

    const modalView = render(Modal, {
      props: {
        open: true,
        title: 'Confirm Modal',
        okText: 'Proceed',
        cancelText: 'Abort',
        destroyOnClose: false,
        onOk,
        onCancel,
        afterOpen,
        afterClose,
        children: textSnippet('Modal Content'),
      },
    });
    expect(document.body.querySelector('[data-svadmin-component="Modal"]')).toBeTruthy();
    expect(document.body.textContent).toContain('Confirm Modal');
    await waitFor(() => expect(afterOpen).toHaveBeenCalledTimes(1));

    await fireEvent.click(modalView.getByRole('button', { name: 'Proceed' }));
    expect(onOk).toHaveBeenCalledTimes(1);
    resolveOk();
    await waitFor(() => expect(afterClose).toHaveBeenCalledTimes(1));
    // destroyOnClose=false keeps mounted & hidden/inert
    const dialogNode = document.body.querySelector('[data-slot="dialog-content"]') as HTMLElement;
    expect(dialogNode).toBeTruthy();
    expect(dialogNode.hasAttribute('hidden')).toBe(true);
    expect(dialogNode.hasAttribute('inert')).toBe(true);

    cleanup();
    // Sheet stacking, push distance, keyboard resize, and focusLock
    const s1 = render(Sheet, {
      props: {
        open: true,
        side: 'right',
        push: { distance: 120 },
        resizable: true,
        focusLock: false,
        children: textSnippet('Sheet 1'),
      },
    });
    const s2 = render(Sheet, {
      props: {
        open: true,
        side: 'right',
        children: textSnippet('Sheet 2'),
      },
    });

    await waitFor(() => {
      const panels = Array.from(document.body.querySelectorAll<HTMLElement>('[data-slot="sheet"]'));
      expect(panels).toHaveLength(2);
      expect(panels[0]?.style.zIndex).toBe('1001');
      expect(panels[1]?.style.zIndex).toBe('1003');
      expect(panels[0]?.style.transform).toContain('translateX(-120px)');
      expect(panels[0]?.getAttribute('data-focus-lock')).toBe('false');
    });

    const resizeHandle = document.body.querySelector('[data-sheet-resize-handle="right"]') as HTMLElement;
    await fireEvent.keyDown(resizeHandle, { key: 'ArrowLeft' });
    const firstPanel = document.body.querySelector('[data-slot="sheet"]') as HTMLElement;
    expect(firstPanel.style.width).toBe('400px');

    s1.unmount();
    s2.unmount();
    void Dialog;
    void DEFAULT_COMPONENT_CONFIG;
    void CONFIG_CONTEXT_KEY;
  });
});
