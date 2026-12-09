import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requireValue } from '../../../../scripts/test-assertions';
import InputPair from './InputPair.svelte';
import InputGroup from './InputGroup.svelte';
import { ScrollArea } from './ui/scroll-area/index.js';
import DataTable, { type DataTableColumn } from './DataTable.svelte';
import Cascader from './Cascader.svelte';
import CascaderPanel from './CascaderPanel.svelte';
import TreeTransfer from './TreeTransfer.svelte';
import SkeletonImage from './SkeletonImage.svelte';
import SkeletonNode from './SkeletonNode.svelte';
import DeclarativeHost from './missing-primitives-parity.test-host.svelte';

afterEach(() => cleanup());

describe('InputPair', () => {
  it('renders .svadmin-input-wrapper with dual .svadmin-input controls, separator, status, variant and clear', async () => {
    const onchange = vi.fn();
    const onclear = vi.fn();
    const { container } = render(InputPair, {
      defaultValue: ['10', '20'],
      separator: 'to',
      placeholder: ['Min', 'Max'],
      size: 'small',
      status: 'warning',
      variant: 'filled',
      allowClear: true,
      prefix: '$',
      suffix: 'USD',
      onchange,
      onclear,
    });

    const wrapper = container.querySelector('.svadmin-input-wrapper');
    expect(wrapper).toBeTruthy();
    expect(wrapper?.getAttribute('data-size')).toBe('compact');
    expect(wrapper?.getAttribute('data-variant')).toBe('filled');
    expect(wrapper?.getAttribute('data-input-state')).toBe('warning');
    expect(container.querySelector('.svadmin-input-prefix')?.textContent).toBe('$');
    expect(container.querySelector('.svadmin-input-suffix')?.textContent).toBe('USD');
    expect(container.querySelector('.svadmin-input-pair__separator')?.textContent).toBe('to');

    const inputs = container.querySelectorAll<HTMLInputElement>('input.svadmin-input');
    expect(inputs).toHaveLength(2);
    expect(inputs[0]?.value).toBe('10');
    expect(inputs[1]?.value).toBe('20');
    expect(inputs[0]?.placeholder).toBe('Min');
    expect(inputs[1]?.placeholder).toBe('Max');

    await fireEvent.input(requireValue(inputs[0]), { target: { value: '15' } });
    expect(onchange).toHaveBeenCalledWith(['15', '20']);

    const clearBtn = requireValue(container.querySelector<HTMLButtonElement>('.svadmin-input-clear'));
    expect(clearBtn).toBeTruthy();
    await fireEvent.click(clearBtn);
    expect(onclear).toHaveBeenCalledOnce();
    expect(onchange).toHaveBeenLastCalledWith(['', '']);
  });

  it('supports tuple disabled [true, false] preserving the disabled input value on clear', async () => {
    const onchange = vi.fn();
    const { container } = render(InputPair, {
      values: ['fixed', 'editable'],
      disabled: [true, false],
      allowClear: true,
      onchange,
    });
    const inputs = container.querySelectorAll<HTMLInputElement>('input.svadmin-input');
    expect(inputs[0]?.disabled).toBe(true);
    expect(inputs[1]?.disabled).toBe(false);

    const clearBtn = requireValue(container.querySelector<HTMLButtonElement>('.svadmin-input-clear'));
    await fireEvent.click(clearBtn);
    expect(onchange).toHaveBeenCalledWith(['fixed', '']);
  });
});

describe('ScrollArea', () => {
  it('calculates overflow thumbs, handles track click, thumb drag, scrollTo, and RTL', async () => {
    const content = createRawSnippet(() => ({
      render: () => '<div style="width:400px;height:500px;">Long content</div>',
    }));
    const onscroll = vi.fn();
    const { container, component } = render(ScrollArea, {
      orientation: 'both',
      type: 'always',
      dir: 'rtl',
      onscroll,
      children: content,
    });

    const root = container.querySelector<HTMLElement>('[data-slot="scroll-area"]');
    const viewport = requireValue(container.querySelector<HTMLDivElement>('[data-slot="scroll-area-viewport"]'));
    expect(root?.getAttribute('data-dir')).toBe('rtl');
    expect(root?.getAttribute('data-type')).toBe('always');

    Object.defineProperty(viewport, 'clientHeight', { value: 100, configurable: true });
    Object.defineProperty(viewport, 'scrollHeight', { value: 500, configurable: true });
    Object.defineProperty(viewport, 'clientWidth', { value: 100, configurable: true });
    Object.defineProperty(viewport, 'scrollWidth', { value: 400, configurable: true });
    Object.defineProperty(viewport, 'scrollTo', {
      configurable: true,
      writable: true,
      value: vi.fn((opts: ScrollToOptions | number, y?: number) => {
        if (typeof opts === 'number') {
          viewport.scrollLeft = opts;
          if (y !== undefined) viewport.scrollTop = y;
        } else {
          if (opts.left !== undefined) viewport.scrollLeft = opts.left;
          if (opts.top !== undefined) viewport.scrollTop = opts.top;
        }
      }),
    });

    await fireEvent.scroll(viewport);
    expect(onscroll).toHaveBeenCalled();

    const vBar = requireValue(container.querySelector<HTMLElement>('[data-scrollbar="vertical"]'));
    const hBar = container.querySelector<HTMLElement>('[data-scrollbar="horizontal"]');
    expect(vBar).toBeTruthy();
    expect(hBar).toBeTruthy();
    expect(vBar.getAttribute('data-visible')).toBe('true');

    component.scrollTo(40, 120);
    const size = component.getScrollSize();
    expect(size.scrollTop).toBe(120);
    expect(size.scrollLeft).toBe(40);

    // Track click on vertical bar
    vi.spyOn(vBar, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      bottom: 100,
      left: 0,
      right: 8,
      width: 8,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    await fireEvent.pointerDown(vBar, { button: 0, clientY: 80 });
    expect(viewport.scrollTop).toBeGreaterThan(120);

    // Thumb drag on vertical thumb
    const vThumb = requireValue(container.querySelector<HTMLElement>('[data-scrollbar-thumb="vertical"]'));
    await fireEvent.pointerDown(vThumb, { button: 0, clientY: 10 });
    expect(vThumb.getAttribute('data-dragging')).toBe('true');
    await fireEvent.pointerMove(window, { clientY: 50 });
    await fireEvent.pointerUp(window);
    expect(vThumb.getAttribute('data-dragging')).toBeNull();
  });
});

describe('InputGroup compact mode', () => {
  it('supports compact joined controls and size variants', () => {
    const { container } = render(DeclarativeHost);
    const group = container.querySelector('.svadmin-input-group');
    expect(group?.getAttribute('data-compact')).toBe('true');
    expect(group?.getAttribute('data-size')).toBe('small');
    expect(group?.classList.contains('svadmin-input-group--compact')).toBe(true);
  });

  it('defaults data-size to compact when compact=true and size omitted', () => {
    const { container } = render(InputGroup, {
      compact: true,
      children: createRawSnippet(() => ({ render: () => '<input class="svadmin-input" />' })),
    });
    const group = container.querySelector('.svadmin-input-group');
    expect(group?.getAttribute('data-compact')).toBe('true');
    expect(group?.getAttribute('data-size')).toBe('compact');
  });
});

describe('DataTable', () => {
  interface UserRow extends Record<string, unknown> {
    id: string;
    name: string;
    age: number;
    role: string;
  }

  const rows: UserRow[] = [
    { id: '1', name: 'Alice', age: 30, role: 'admin' },
    { id: '2', name: 'Bob', age: 24, role: 'user' },
    { id: '3', name: 'Charlie', age: 35, role: 'user' },
  ];

  const columns: DataTableColumn<UserRow>[] = [
    { title: 'Name', dataIndex: 'name', sorter: true },
    {
      title: 'Age',
      dataIndex: 'age',
      sorter: (a, b) => a.age - b.age,
    },
    {
      title: 'Role',
      dataIndex: 'role',
      filters: [
        { text: 'Admin', value: 'admin' },
        { text: 'User', value: 'user' },
      ],
    },
  ];

  it('renders rows, supports sorting, filtering, pagination, selection, and expandable rows', async () => {
    const onSelectChange = vi.fn();
    const onTableChange = vi.fn();
    const onExpand = vi.fn();
    const { container, getByRole, getByText, queryByText } = render(DataTable<UserRow>, {
      columns,
      dataSource: rows,
      bordered: true,
      stripe: true,
      size: 'small',
      pagination: { pageSize: 2 },
      rowSelection: {
        onChange: onSelectChange,
      },
      expandable: {
        expandedRowRender: createRawSnippet((arg: () => { record: UserRow; index: number }) => ({
          render: () => `<div data-expanded-detail>Detail for ${arg().record.name}</div>`,
        })),
        onExpand,
      },
      onChange: onTableChange,
    });

    const root = container.querySelector('[data-slot="data-table"]');
    expect(root?.getAttribute('data-bordered')).toBe('true');
    expect(root?.getAttribute('data-stripe')).toBe('true');

    // Page 1 shows Alice and Bob, not Charlie
    expect(getByText('Alice')).toBeTruthy();
    expect(getByText('Bob')).toBeTruthy();
    expect(queryByText('Charlie')).toBeNull();

    // Sort by Age ascending -> Bob (24) first, Alice (30) second
    await fireEvent.click(getByRole('button', { name: /Age/ }));
    expect(onTableChange).toHaveBeenCalled();

    // Select first row checkbox
    const rowCheckbox = getByRole('checkbox', { name: 'Select row 2' });
    await fireEvent.click(rowCheckbox);
    expect(onSelectChange).toHaveBeenCalledWith(['2'], [expect.objectContaining({ id: '2' })]);

    // Expand row
    const expandBtns = container.querySelectorAll<HTMLButtonElement>('button[aria-label="Expand row"]');
    expect(expandBtns.length).toBeGreaterThan(0);
    await fireEvent.click(requireValue(expandBtns[0]));
    expect(onExpand).toHaveBeenCalled();
    expect(container.querySelector('[data-expanded-detail]')?.textContent).toContain('Detail for Bob');
  });

  it('shows empty locale message and loading spinner when configured', () => {
    const { container, getByText } = render(DataTable, {
      columns: [{ title: 'Name', dataIndex: 'name' }],
      dataSource: [],
      loading: true,
      locale: { emptyText: 'Nothing here' },
    });
    expect(getByText('Nothing here')).toBeTruthy();
    expect(container.querySelector('.svadmin-spin-container .svadmin-spin__icon')).toBeTruthy();
  });
});

describe('CascaderPanel & Cascader mode="panel" & multi-column checkboxes', () => {
  const options = [
    {
      value: 'zj',
      label: 'Zhejiang',
      children: [
        { value: 'hz', label: 'Hangzhou' },
        { value: 'nb', label: 'Ningbo' },
      ],
    },
    {
      value: 'js',
      label: 'Jiangsu',
      children: [{ value: 'nj', label: 'Nanjing' }],
    },
  ];

  it('renders inline CascaderPanel when Cascader mode="panel" with multi-column checkboxes', async () => {
    const onchange = vi.fn();
    const { container, getByRole, queryByRole } = render(Cascader, {
      mode: 'panel',
      options,
      multiple: true,
      showCheckboxes: true,
      onchange,
    });

    // No popover trigger button in inline panel mode
    expect(container.querySelector('.svadmin-cascader-trigger')).toBeNull();
    expect(container.querySelector('[data-slot="cascader-panel"]')).toBeTruthy();

    // Click Zhejiang row button to reveal column 1
    await fireEvent.click(getByRole('button', { name: 'Zhejiang' }));
    expect(getByRole('checkbox', { name: 'Select Hangzhou' })).toBeTruthy();
    expect(queryByRole('checkbox', { name: 'Select Nanjing' })).toBeNull();

    // Check Hangzhou checkbox in multi-column panel
    await fireEvent.click(getByRole('checkbox', { name: 'Select Hangzhou' }));
    expect(onchange).toHaveBeenCalledWith(
      [['zj', 'hz']],
      [[expect.objectContaining({ value: 'zj' }), expect.objectContaining({ value: 'hz' })]],
    );

    // Zhejiang parent checkbox should now reflect indeterminate state
    const zjCheckbox = getByRole('checkbox', { name: 'Select Zhejiang' });
    expect(zjCheckbox.getAttribute('aria-checked')).toBe('mixed');
  });

  it('supports standalone CascaderPanel single selection', async () => {
    const onchange = vi.fn();
    const { getByRole } = render(CascaderPanel, {
      options,
      onchange,
    });

    await fireEvent.click(getByRole('button', { name: 'Jiangsu' }));
    await fireEvent.click(getByRole('button', { name: 'Nanjing' }));
    expect(onchange).toHaveBeenCalledWith(
      ['js', 'nj'],
      [expect.objectContaining({ value: 'js' }), expect.objectContaining({ value: 'nj' })],
    );
  });
});

describe('TreeTransfer', () => {
  const treeData = [
    {
      key: 'group-a',
      title: 'Group A',
      children: [
        { key: 'a-1', title: 'Alpha One' },
        { key: 'a-2', title: 'Alpha Two' },
      ],
    },
    {
      key: 'group-b',
      title: 'Group B',
      children: [{ key: 'b-1', title: 'Beta One' }],
    },
  ];

  it('transfers checked tree leaves right and selected target items back left with search', async () => {
    const onChange = vi.fn();
    const { getByRole, getByLabelText, container } = render(TreeTransfer, {
      dataSource: treeData,
      targetKeys: ['b-1'],
      titles: ['Available', 'Assigned'],
      showSearch: true,
      onChange,
    });

    expect(container.textContent).toContain('Available');
    expect(container.textContent).toContain('Assigned');
    expect(container.querySelector('[data-transfer-target-item="b-1"]')).toBeTruthy();

    // Check Alpha One in left tree and move right
    await fireEvent.click(getByRole('checkbox', { name: 'Select Alpha One' }));
    await fireEvent.click(getByRole('button', { name: 'Move selected to target' }));

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(['b-1', 'a-1'], 'right', ['a-1']);
    });
    expect(container.querySelector('[data-transfer-target-item="a-1"]')).toBeTruthy();

    // Filter right pane using search
    const rightSearch = getByLabelText('Search Assigned');
    await fireEvent.input(rightSearch, { target: { value: 'Beta' } });
    expect(container.querySelector('[data-transfer-target-item="b-1"]')).toBeTruthy();
    expect(container.querySelector('[data-transfer-target-item="a-1"]')).toBeNull();

    // Move Beta One back left
    const rightPane = requireValue(container.querySelector<HTMLElement>('[data-transfer-pane="right"]'));
    await fireEvent.click(within(rightPane).getByRole('checkbox', { name: 'Select Beta One' }));
    await fireEvent.click(getByRole('button', { name: 'Move selected to source' }));
    await waitFor(() => {
      expect(onChange).toHaveBeenLastCalledWith(['a-1'], 'left', ['b-1']);
    });
  });
});

describe('Declarative children & Skeleton primitives', () => {
  it('shares context across Menu/SubMenu/MenuItemGroup/MenuItem, Collapse/CollapseItem, Timeline/TimelineItem, and Anchor/AnchorLink', async () => {
    const onMenuSelect = vi.fn();
    const onAnchorSelect = vi.fn();
    const { container, getByRole, getByText } = render(DeclarativeHost, {
      onMenuSelect,
      onAnchorSelect,
    });

    // Menu declarative children
    expect(getByText('Navigation')).toBeTruthy();
    await fireEvent.click(getByRole('button', { name: 'Settings' }));
    const profileBtn = getByRole('button', { name: 'Profile' });
    await fireEvent.click(profileBtn);
    expect(onMenuSelect).toHaveBeenCalledWith('profile');
    expect(profileBtn.getAttribute('data-selected')).toBe('true');

    // Collapse declarative children + standalone fallback
    const panelTwoBtn = getByRole('button', { name: /Panel Two/ });
    expect(panelTwoBtn.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.click(panelTwoBtn);
    expect(panelTwoBtn.getAttribute('aria-expanded')).toBe('true');

    const standaloneBtn = getByRole('button', { name: 'Standalone Disclosure' });
    expect(standaloneBtn.getAttribute('aria-expanded')).toBe('true');
    await fireEvent.click(standaloneBtn);
    expect(standaloneBtn.getAttribute('aria-expanded')).toBe('false');

    // Timeline declarative + standalone items
    const timelineItems = container.querySelectorAll('.svadmin-timeline .svadmin-timeline__item');
    expect(timelineItems).toHaveLength(2);
    expect(container.querySelector('[data-testid="standalone-timeline-list"] .svadmin-timeline__item')).toBeTruthy();

    // Anchor declarative + nested children
    const detailsLink = getByRole('link', { name: 'Details' });
    await fireEvent.click(detailsLink);
    expect(onAnchorSelect).toHaveBeenCalledWith('details');
    expect(detailsLink.classList.contains('is-active')).toBe(true);
  });

  it('renders SkeletonImage and SkeletonNode with matching animation attributes and data-slots', () => {
    const { container } = render(SkeletonImage, {
      shape: 'circle',
      size: 'large',
      active: false,
    });
    const imgEl = container.querySelector('[data-slot="skeleton-image"]');
    expect(imgEl).toBeTruthy();
    expect(imgEl?.getAttribute('data-shape')).toBe('circle');
    expect(imgEl?.getAttribute('data-animation')).toBe('false');
    expect(imgEl?.classList.contains('svadmin-skeleton')).toBe(true);

    const nodeView = render(SkeletonNode, {
      shape: 'round',
      size: 48,
      animation: true,
      children: createRawSnippet(() => ({ render: () => '<span>Chart</span>' })),
    });
    const nodeEl = nodeView.container.querySelector('[data-slot="skeleton-node"]');
    expect(nodeEl).toBeTruthy();
    expect(nodeEl?.getAttribute('data-animation')).toBe('true');
    expect(nodeEl?.getAttribute('style')).toContain('width: 48px');
    expect(nodeEl?.textContent).toContain('Chart');
  });
});
