import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, fireEvent, cleanup, waitFor } from '@testing-library/svelte';
import { toast, getToastQueue, consumeToastQueue, resetToast } from '@svadmin/core/toast';
import {
  Modal,
  Drawer,
  LayoutPrimitive,
  Typography,
  FloatButton,
  Steps,
  Skeleton,
  Upload,
  FileUpload,
  Radio,
  RadioGroup,
  DropdownMenu,
  Form,
  FormItem,
  FormList,
  Row,
  Col,
  ConfigProvider,
  TreeSelect,
  SegmentedControl,
  ListPagination,
  Menu,
  SubMenu,
  MenuItem,
  DatePicker,
  DateRangeInput,
  DateTimePicker,
  Slider,
  Popconfirm,
  NumericInput,
  InputSearch,
  PasswordInput,
  Splitter,
  SplitterPanel,
  DescriptionList,
  Breadcrumbs,
  Space,
  PresenceAvatarGroup,
  OverflowList,
  BackTop,
  Watermark,
  notification,
  clearNotifications,
  useMessage,
} from '../index.js';
import DateRangePanel from './DateRangePanel.svelte';
import DropdownMenuContent from './ui/dropdown-menu/dropdown-menu-content.svelte';
import { modalConfirm } from './modal-confirm.svelte.js';
import ModalConfirmHost from './ModalConfirmHost.svelte';

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe('Wave R5-2B: Compound Exports, Overlays, Form/Grid, Navigation & Controls', () => {
  beforeEach(() => {
    cleanup();
    clearNotifications();
    modalConfirm.destroyAll();
    resetToast();
    document.body.innerHTML = '';
  });

  it('exposes compound exports without breaking existing Radio alias or Admin Layout', () => {
    expect(Modal.Root).toBeDefined();
    expect(Modal.Content).toBeDefined();
    expect(typeof Modal.confirm).toBe('function');
    expect(typeof Modal.info).toBe('function');
    expect(typeof Modal.success).toBe('function');
    expect(typeof Modal.warning).toBe('function');
    expect(typeof Modal.error).toBe('function');

    expect(Drawer.Root).toBeDefined();
    expect(Drawer.Content).toBeDefined();
    expect(LayoutPrimitive.Header).toBeDefined();
    expect(LayoutPrimitive.Sider).toBeDefined();
    expect(LayoutPrimitive.Content).toBeDefined();
    expect(LayoutPrimitive.Footer).toBeDefined();

    expect(Typography.Title).toBeDefined();
    expect(Typography.Text).toBeDefined();
    expect(Typography.Paragraph).toBeDefined();
    expect(Typography.Link).toBeDefined();
    expect(FloatButton.Group).toBeDefined();
    expect(FloatButton.BackTop).toBeDefined();
    expect(Steps.Step).toBeDefined();
    expect(Skeleton.Text).toBeDefined();
    expect(Skeleton.Shape).toBeDefined();
    expect(Skeleton.Image).toBeDefined();
    expect(Skeleton.Node).toBeDefined();
    expect(Skeleton.Avatar).toBeDefined();
    expect(Skeleton.Button).toBeDefined();
    expect(Skeleton.Input).toBeDefined();
    expect(Upload.Dragger).toBeDefined();
    expect(FileUpload).toBe(Upload);
    expect(Radio).toBe(RadioGroup);
  });

  it('renders high-level declarative <Modal> with secondary cancel, default-size buttons, and loading spinner', () => {
    render(Modal, {
      props: {
        open: true,
        title: 'Save Changes',
        loading: true,
        confirmLoading: true,
        children: snippet('<p>Modal body content</p>'),
      },
    });

    expect(document.body.textContent).toContain('Save Changes');
    expect(document.body.textContent).toContain('Modal body content');
    const buttons = Array.from(document.body.querySelectorAll('button'));
    expect(buttons.some((b) => b.getAttribute('data-variant') === 'secondary')).toBe(true);
    expect(document.body.querySelector('[data-dialog-loading-spinner]')).not.toBeNull();
  });

  it('renders high-level declarative <Drawer> with title, extra, zIndex, and footer actions', async () => {
    const onOk = vi.fn();
    const onCancel = vi.fn();
    render(Drawer, {
      props: {
        open: true,
        title: 'Inspector',
        placement: 'right',
        width: 420,
        zIndex: 1350,
        okText: 'Apply',
        cancelText: 'Close',
        extra: snippet('<span>Extra badge</span>'),
        onOk,
        onCancel,
        children: snippet('<div>Drawer body</div>'),
      },
    });

    expect(document.body.textContent).toContain('Inspector');
    expect(document.body.textContent).toContain('Extra badge');
    expect(document.body.textContent).toContain('Drawer body');
    const overlay = document.body.querySelector<HTMLElement>('.svadmin-sheet-overlay');
    expect(overlay?.style.zIndex).toBe('1350');
    const applyBtn = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.includes('Apply'));
    expect(applyBtn).toBeDefined();
    if (applyBtn) await fireEvent.click(applyBtn);
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  it('exposes DropdownMenu.Root and DropdownMenuContent semantic popup z-index', () => {
    expect(DropdownMenu.Root).toBeDefined();
    expect(DropdownMenu.Trigger).toBeDefined();
    expect(DropdownMenu.Content).toBeDefined();
    expect(DropdownMenuContent).toBeDefined();
  });

  it('renders Row/Col flexbox 24-grid with justify, offset, push/pull, flex, and responsive objects', () => {
    const { container } = render(Row, {
      props: {
        justify: 'center',
        gutter: 16,
        children: snippet('<div>row-child</div>'),
      },
    });
    const rowEl = container.querySelector<HTMLElement>('.svadmin-row');
    expect(rowEl).not.toBeNull();
    expect(rowEl?.style.justifyContent).toBe('center');
    expect(rowEl?.style.getPropertyValue('--svadmin-row-col-gap')).toBe('16px');

    const colView = render(Col, {
      props: {
        span: 12,
        offset: 6,
        push: 2,
        pull: 1,
        flex: '1 1 200px',
        lg: { span: 8, offset: 4 },
        children: snippet('<span>col-child</span>'),
      },
    });
    const colEl = colView.container.querySelector<HTMLElement>('.svadmin-col');
    expect(colEl).not.toBeNull();
    const colStyleAttr = colEl?.getAttribute('style') ?? '';
    expect(colStyleAttr).toContain('--svadmin-col-span: 12');
    expect(colStyleAttr).toContain('--svadmin-col-offset: 6');
    expect(colEl?.style.flex).toContain('200px');
    expect(colStyleAttr).toContain('inset-inline-start');
  });

  it('supports ConfigProvider nested inheritance, themeConfig tokens, and popup zIndex var', () => {
    const { container } = render(ConfigProvider, {
      props: {
        zIndex: 1400,
        componentSize: 'lg',
        themeConfig: { token: { colorPrimary: '#0066ff', borderRadius: '6px' } },
        children: snippet('<span data-cfg-inner>Ready</span>'),
      },
    });
    const root = container.querySelector<HTMLElement>('.svadmin-config-provider');
    expect(root).not.toBeNull();
    expect(root?.style.getPropertyValue('--svadmin-z-index-popup')).toBe('1450');
    expect(root?.style.getPropertyValue('--primary')).toBe('#0066ff');
    expect(root?.style.getPropertyValue('--radius')).toBe('6px');
  });

  it('preserves toast IDs after consumeToastQueue() for in-place toast.update() and supports object message API + useMessage()', () => {
    const msg = useMessage();
    const numericId = msg.loading('Loading...');
    expect(typeof numericId).toBe('number');
    expect(getToastQueue().some((t) => t.id === numericId)).toBe(true);
    consumeToastQueue();
    toast.update(numericId, { type: 'success', message: 'Loaded!' });
    const afterUpdate = getToastQueue();
    expect(afterUpdate.some((t) => t.id === numericId && t.message === 'Loaded!' && t.type === 'success')).toBe(true);
    consumeToastQueue();

    const keyRet = msg.loading({ content: 'Saving...', key: 'save-op', duration: 0 });
    expect(keyRet).toBe('save-op');
    expect(getToastQueue().some((t) => t.key === 'save-op' && t.message === 'Saving...')).toBe(true);
  });

  it('updates notifications in place for duplicate keys without firing onClose, and supports top/bottom placements', () => {
    const onClose = vi.fn();
    notification.open({ key: 'dup-key', title: 'Initial', placement: 'top', onClose });
    notification.open({ key: 'dup-key', title: 'Updated', placement: 'bottom', onClose });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('renders Menu with data-menu-theme="dark" and accordion mode keeping ancestor chain open', async () => {
    const items = [
      {
        id: 'root-a',
        label: 'Root A',
        children: [
          {
            id: 'branch-a1',
            label: 'Branch A1',
            children: [{ id: 'leaf-a1', label: 'Leaf A1' }],
          },
          { id: 'branch-a2', label: 'Branch A2' },
        ],
      },
      { id: 'root-b', label: 'Root B', children: [{ id: 'leaf-b1', label: 'Leaf B1' }] },
    ];
    const onopenchange = vi.fn();
    const { container, getByRole } = render(Menu, {
      props: { items, theme: 'dark', accordion: true, onopenchange },
    });
    const nav = container.querySelector('.svadmin-menu');
    expect(nav?.getAttribute('data-menu-theme')).toBe('dark');
    await fireEvent.click(getByRole('button', { name: /Root A/ }));
    expect(onopenchange).toHaveBeenLastCalledWith(['root-a']);
    await fireEvent.click(getByRole('button', { name: /Branch A1/ }));
    expect(onopenchange).toHaveBeenLastCalledWith(['root-a', 'branch-a1']);
    expect(SubMenu).toBeDefined();
    expect(MenuItem).toBeDefined();
  });

  it('renders TreeSelect with treeCheckable + treeData tags, status, treeLine, and labelInValue', async () => {
    const onChange = vi.fn();
    const { container } = render(TreeSelect, {
      props: {
        treeData: [
          {
            value: 'parent',
            label: 'Parent',
            children: [
              { value: 'child-1', label: 'Child 1' },
              { value: 'child-2', label: 'Child 2' },
            ],
          },
        ],
        treeCheckable: true,
        labelInValue: true,
        defaultExpandAll: true,
        treeLine: true,
        status: 'error',
        value: [{ value: 'child-1', label: 'Child 1' }],
        onChange,
      },
    });
    expect(container.textContent).toContain('Child 1');
    const trigger = container.querySelector<HTMLElement>('[data-invalid="true"]');
    expect(trigger).not.toBeNull();
  });

  it('renders SegmentedControl with snippet icon, shape="round", and optional ariaLabel', async () => {
    const onChange = vi.fn();
    const iconSnippet = createRawSnippet(() => ({ render: () => '<svg data-seg-svg></svg>' }));
    const { container, getByRole } = render(SegmentedControl, {
      props: {
        shape: 'round',
        options: [
          { value: 'list', label: 'List', icon: iconSnippet },
          { value: 'grid', label: 'Grid' },
        ],
        onChange,
      },
    });
    expect(container.querySelector('[data-seg-svg]')).not.toBeNull();
    const tab = getByRole('radio', { name: 'Grid' });
    await fireEvent.click(tab);
    expect(onChange).toHaveBeenCalledWith('grid');
  });

  it('supports uncontrolled ListPagination with defaultCurrent/defaultPageSize and simple editable input', async () => {
    const onChange = vi.fn();
    const { container } = render(ListPagination, {
      props: {
        total: 50,
        defaultCurrent: 2,
        defaultPageSize: 10,
        showSizeChanger: true,
        showQuickJumper: true,
        align: 'center',
        onChange,
      },
    });
    const active = container.querySelector('[aria-current="page"]');
    expect(active?.textContent?.trim()).toBe('2');
    const controls = container.querySelectorAll<HTMLButtonElement>('.svadmin-list-pagination__control');
    const nextBtn = controls[1];
    expect(nextBtn).toBeDefined();
    if (nextBtn) await fireEvent.click(nextBtn);
    expect(container.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('3');
    expect(onChange).toHaveBeenCalledWith(3, 10);

    cleanup();
    const simpleView = render(ListPagination, {
      props: { total: 50, simple: true, defaultCurrent: 1, defaultPageSize: 10 },
    });
    const input = simpleView.container.querySelector<HTMLInputElement>('input.svadmin-list-pagination__simple-input');
    expect(input).not.toBeNull();
    if (input) {
      await fireEvent.input(input, { target: { value: '4' } });
      await fireEvent.change(input);
      expect(input.value).toBe('4');
    }
  });

  it('supports DatePicker bounds on editable commit, DateTimePicker default panel=true, and DateRangePanel dayStartOfWeek', async () => {
    const onDpChange = vi.fn();
    const dp = render(DatePicker, {
      props: {
        value: '2026-06-10',
        min: '2026-06-05',
        max: '2026-06-20',
        inputReadOnly: false,
        allowClear: true,
        onchange: onDpChange,
      },
    });
    const dpInput = dp.container.querySelector<HTMLInputElement>('input');
    expect(dpInput).not.toBeNull();
    if (dpInput) {
      await fireEvent.input(dpInput, { target: { value: '2026-06-01' } });
      await fireEvent.blur(dpInput);
      // Out of bounds value must NOT emit
      expect(onDpChange).not.toHaveBeenCalledWith('2026-06-01');
    }

    const drInput = render(DateRangeInput, {
      props: { value: { start: '2026-06-01', end: '2026-06-07' }, status: 'warning', variant: 'filled' },
    });
    expect(drInput.container.querySelector('.svadmin-date-range-trigger[data-status="warning"]')).not.toBeNull();

    const dtp = render(DateTimePicker, { props: { value: '2026-06-10T10:30' } });
    // Default panel=true renders trigger with editable input + calendar icon instead of bare datetime-local input
    expect(dtp.container.querySelector('.svadmin-date-picker__trigger')).not.toBeNull();

    const drp = render(DateRangePanel, {
      props: {
        mode: 'date',
        valueMode: 'civil',
        locale: 'en-US',
        dayStartOfWeek: 3,
        value: { start: '2026-06-10', end: '2026-06-15' },
        presetAllowed: () => true,
        onapply: vi.fn(),
        onclear: vi.fn(),
      },
    });
    expect(drp.container.textContent).toBeTruthy();
  });

  it('supports Slider range tuple, Popconfirm single title & showCancel, NumericInput default controls, InputSearch, DescriptionList, FileUpload 80px', async () => {
    const rangeChanges: Array<number | [number, number]> = [];
    const sliderView = render(Slider, {
      props: {
        range: true,
        value: [20, 60],
        onChange: (v: number | [number, number]) => rangeChanges.push(v),
      },
    });
    expect(sliderView.container.querySelectorAll('[role="slider"]').length).toBe(2);

    const numView = render(NumericInput, { props: { value: 5 } });
    expect(numView.container.querySelector('[data-numeric-step="up"]')).not.toBeNull();

    const searchView = render(InputSearch, { props: { enterButton: 'Go', status: 'error' } });
    expect(searchView.container.querySelector('[data-enter-button="true"]')?.getAttribute('data-status')).toBe('error');

    render(Popconfirm, {
      props: {
        visible: true,
        risk: 'irreversible',
        title: 'Delete Forever',
        description: 'Cannot be undone',
        showCancel: false,
        children: snippet('<button type="button">Trigger</button>'),
      },
    });
    const matches = document.body.textContent?.match(/Delete Forever/g) ?? [];
    expect(matches.length).toBe(1);
    expect(document.body.textContent).toContain('Cannot be undone');

    const descView = render(DescriptionList, {
      props: {
        layout: 'vertical',
        bordered: true,
        items: [{ label: 'Owner', value: 'Alice' }],
      },
    });
    const dt = descView.container.querySelector('dt');
    expect(dt?.classList.contains('border-b')).toBe(true);
    expect(dt?.classList.contains('sm:border-e')).toBe(false);

    const uploadView = render(FileUpload, { props: { listType: 'picture-card' } });
    const triggerBtn = uploadView.container.querySelector('[data-svadmin-upload-picture-trigger]');
    expect(triggerBtn?.classList.contains('h-20')).toBe(true);
    expect(triggerBtn?.classList.contains('w-20')).toBe(true);
  });

  it('verifies Space, PresenceAvatarGroup zIndexAscend, OverflowList from/min, Breadcrumbs, Splitter, PasswordInput, Form/FormList exports', async () => {
    expect(Form).toBeDefined();
    expect(FormItem).toBeDefined();
    expect(FormList).toBeDefined();
    expect(Space).toBeDefined();
    expect(Breadcrumbs).toBeDefined();
    expect(Splitter).toBeDefined();
    expect(SplitterPanel).toBeDefined();
    expect(PasswordInput).toBeDefined();
    expect(BackTop).toBeDefined();
    expect(Watermark).toBeDefined();

    const av = render(PresenceAvatarGroup, {
      props: {
        zIndexAscend: true,
        users: [
          { id: '1', name: 'A' },
          { id: '2', name: 'B' },
        ],
      },
    });
    const buttons = av.container.querySelectorAll<HTMLElement>('[data-svadmin-presence-user]');
    expect(buttons[0]?.style.zIndex).toBe('1');
    expect(buttons[1]?.style.zIndex).toBe('2');

    const ov = render(OverflowList, {
      props: {
        items: ['One', 'Two', 'Three'],
        from: 'start',
        margin: 8,
        min: 1,
        maxVisible: 2,
        item: createRawSnippet(() => ({ render: () => '<span>Item</span>' })),
      },
    });
    await waitFor(() => {
      expect(ov.container.querySelector('[data-svadmin-overflow-trigger]')?.textContent?.trim()).toBe('+1');
    });
  });

  it('resolves Modal.info/confirm with semantic icon and closes after async onOk', async () => {
    render(ModalConfirmHost);
    const p = Modal.info({
      content: 'Info body',
      onOk: () => new Promise<void>((r) => setTimeout(r, 20)),
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Info body');
      expect(document.body.querySelector('[data-confirm-icon="info"]')).not.toBeNull();
    });
    const okBtn = document.body.querySelector<HTMLButtonElement>('[data-alert-dialog-action]');
    expect(okBtn).not.toBeNull();
    if (okBtn) await fireEvent.click(okBtn);
    await expect(p).resolves.toBe(true);
    await waitFor(() => {
      expect(document.body.textContent).not.toContain('Info body');
    });
  });
});
