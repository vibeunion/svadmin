import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Batch2Host from './batch2-components-depth.test-host.svelte';
import Trigger from './Trigger.svelte';
import TableTransfer from './TableTransfer.svelte';
import Transfer from './Transfer.svelte';
import { Button } from './ui/button/index.js';
import Slider from './Slider.svelte';
import { Input } from './ui/input/index.js';
import { Switch } from './ui/switch/index.js';
import MentionsInput from './MentionsInput.svelte';
import OtpInput from './OtpInput.svelte';
import Menu from './Menu.svelte';
import RichSelect from './RichSelect.svelte';
import Cascader from './Cascader.svelte';
import TreeSelect from './TreeSelect.svelte';
import DatePicker from './DatePicker.svelte';
import QRCode from './QRCode.svelte';
import { Sheet } from './ui/sheet/index.js';
import { Avatar } from './ui/avatar/index.js';
import * as Modal from './ui/dialog/index.js';
import { toast } from '@svadmin/core';

afterEach(() => {
  cleanup();
  Modal.destroyAll();
  vi.useRealTimers();
});

const textSnippet = (value: string) =>
  createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('batch 2 component depth and fixes', () => {
  it('supports Trigger click and popup arrow', async () => {
    const view = render(Trigger, {
      props: {
        trigger: 'click',
        showArrow: true,
        children: textSnippet('Open Trigger'),
        popup: textSnippet('Popup Body'),
      },
    });
    expect(document.body.textContent).not.toContain('Popup Body');
    await fireEvent.click(screen.getByText('Open Trigger'));
    expect(document.body.querySelector('[data-svadmin-popup="Trigger"]')).toBeTruthy();
    expect(document.body.querySelector('.svadmin-trigger-arrow')).toBeTruthy();
    expect(document.body.textContent).toContain('Popup Body');
    view.unmount();
  });

  it('isolates Modal.useModal queues across separate App hosts and exposes Modal namespace methods', async () => {
    expect(typeof Modal.confirm).toBe('function');
    expect(typeof Modal.info).toBe('function');
    expect(typeof Modal.useModal).toBe('function');
    const view = render(Batch2Host, { props: { scenario: 'modal-isolation' } });
    await fireEvent.click(view.getByTestId('open-app-one-modal'));
    await waitFor(() => {
      expect(document.body.textContent).toContain('App One Only');
      expect(document.body.textContent).not.toContain('App Two Only');
    });
  });

  it('renders composable Grid collapsedRows and cell offset startCol', () => {
    const collapsedView = render(Batch2Host, { props: { scenario: 'grid-collapsed' } });
    const cells = Array.from(collapsedView.container.querySelectorAll('[data-svadmin-component="GridCell"]'));
    expect(cells.length).toBe(5);
    expect(cells.slice(0, 4).every((el) => el.getAttribute('data-grid-hidden') !== 'true')).toBe(true);
    expect(cells[4]?.getAttribute('data-grid-hidden')).toBe('true');

    cleanup();
    const offsetView = render(Batch2Host, { props: { scenario: 'grid-offset' } });
    const shifted = offsetView.getByTestId('offset-cell').closest('[data-svadmin-component="GridCell"]') as HTMLElement;
    expect(shifted.style.gridColumn).toContain('3');
  });

  it('synchronizes CheckboxGroup context with composable Checkbox children', async () => {
    const changes: string[][] = [];
    const view = render(Batch2Host, {
      props: {
        scenario: 'checkbox-group',
        onCheckboxChange: (vals) => changes.push(vals),
      },
    });
    const cbB = view.getByText('OptB').closest('label')?.querySelector('[role="checkbox"]') as HTMLElement;
    expect(cbB).toBeTruthy();
    await fireEvent.click(cbB);
    expect(changes.at(-1)).toEqual(['a', 'b']);
  });

  it('supports Form feedback icons, colon, autoLabelWidth, and dependencies validation', async () => {
    const view = render(Batch2Host, { props: { scenario: 'form-depth' } });
    expect(view.container.querySelector('.svadmin-form-item__colon')).toBeTruthy();
    expect(view.container.querySelector('.svadmin-form-item__feedback')).toBeTruthy();
    const pwdInput = view.container.querySelectorAll('input')[0] as HTMLInputElement;
    await fireEvent.input(pwdInput, { target: { value: '456' } });
    await waitFor(() => {
      expect(view.container.textContent).toContain('Passwords do not match');
    });
  });

  it('renders ListItem, ListItemMeta, and Transfer simple + TableTransfer', async () => {
    const listView = render(Batch2Host, { props: { scenario: 'list-composable' } });
    expect(listView.container.querySelectorAll('[data-svadmin-component="ListItem"]').length).toBe(2);
    expect(listView.container.textContent).toContain('Alpha Item');

    cleanup();
    let latestTarget: (string | number)[] = [];
    const simpleTransfer = render(Transfer, {
      props: {
        simple: true,
        dataSource: [{ key: '1', title: 'Row 1' }, { key: '2', title: 'Row 2' }],
        targetKeys: [],
        onChange: (next) => { latestTarget = next; },
      },
    });
    await fireEvent.click(simpleTransfer.getByText('Row 1'));
    expect(latestTarget).toEqual(['1']);

    cleanup();
    const tt = render(TableTransfer, {
      props: {
        dataSource: [{ key: 'k1', title: 'Node A', description: 'Desc A' }],
        columns: [
          { dataIndex: 'title', title: 'Name' },
          { dataIndex: 'description', title: 'Info' },
        ],
      },
    });
    expect(tt.container.querySelector('[data-svadmin-component="TableTransfer"]')).toBeTruthy();
    expect(tt.container.textContent).toContain('Desc A');
  });

  it('fixes Button loadingFixedWidth, Input maxLength/onclear, Switch pending loading, OtpInput 3-3 split, Mentions multi-char prefix', async () => {
    const btnView = render(Button, { props: { loading: true, loadingFixedWidth: true, children: textSnippet('Save') } });
    expect((btnView.container.querySelector('[data-slot="button"]') as HTMLElement).getAttribute('data-loading-fixed-width')).toBe('true');

    cleanup();
    const onclear = vi.fn();
    const inputView = render(Input, {
      props: {
        value: 'hello',
        maxLength: 5,
        showWordLimit: true,
        allowClear: true,
        prepend: 'https://',
        onclear,
      },
    });
    const inputEl = inputView.container.querySelector('input') as HTMLInputElement;
    expect(inputEl.getAttribute('maxlength')).toBe('5');
    expect(inputView.container.textContent).toContain('5/5');
    expect(inputView.container.textContent).toContain('https://');
    await fireEvent.click(inputView.getByLabelText('Clear input'));
    expect(onclear).toHaveBeenCalledTimes(1);

    cleanup();
    let resolveToggle!: (v: boolean) => void;
    const swView = render(Switch, {
      props: {
        beforeChange: () => new Promise<boolean>((resolve) => { resolveToggle = resolve; }),
      },
    });
    await fireEvent.click(swView.getByRole('switch'));
    expect(swView.container.querySelector('[data-loading="true"] svg')).toBeTruthy();
    resolveToggle(false);

    cleanup();
    const otpView = render(OtpInput, { props: { length: 6, separator: '-' } });
    const otpChildren = Array.from((otpView.container.querySelector('[data-svadmin-component="OtpInput"]') as HTMLElement).children);
    const sepIndex = otpChildren.findIndex((el) => el.classList.contains('svadmin-otp-separator'));
    expect(sepIndex).toBe(3);

    cleanup();
    const mentions = render(MentionsInput, {
      props: {
        prefix: ['@@'],
        prefixOptions: { '@@': [{ id: 'alice', label: 'Alice' }] },
      },
    });
    const ta = mentions.container.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = '@@Al';
    ta.selectionStart = 4;
    await fireEvent.input(ta);
    expect(mentions.container.textContent).toContain('Alice');
  });

  it('renders vertical Slider, Avatar corner button, AvatarGroup maxCount composable truncation, Menu pop mode, QRCode canvas, and Sheet escToClose', async () => {
    const slider = render(Slider, { props: { vertical: true, value: 40, ariaLabel: 'Vertical slider' } });
    expect(slider.container.querySelector('.svadmin-slider--vertical')).toBeTruthy();

    cleanup();
    const onTriggerClick = vi.fn();
    const av = render(Avatar, {
      props: {
        alt: 'Demo',
        triggerType: 'button',
        triggerIcon: textSnippet('+'),
        onTriggerClick,
      },
    });
    const triggerBtn = av.container.querySelector('button[data-slot="avatar-trigger"]') as HTMLButtonElement;
    expect(triggerBtn).toBeTruthy();
    await fireEvent.click(triggerBtn);
    expect(onTriggerClick).toHaveBeenCalledTimes(1);

    cleanup();
    const ag = render(Batch2Host, { props: { scenario: 'avatar-group-max' } });
    expect(ag.container.querySelector('[data-svadmin-presence-overflow="1"]')).toBeTruthy();

    cleanup();
    const menuView = render(Menu, {
      props: {
        mode: 'pop',
        autoScrollIntoView: true,
        items: [{ id: 'p', label: 'Parent', children: [{ id: 'c1', label: 'Child 1' }] }],
      },
    });
    expect((menuView.container.querySelector('[data-svadmin-component="Menu"], nav') as HTMLElement).getAttribute('data-mode')).toBe('pop');

    cleanup();
    const qr = render(QRCode, { props: { value: 'https://svadmin.dev', type: 'canvas' } });
    expect(qr.container.querySelector('canvas')).toBeTruthy();

    cleanup();
    let isOpen = true;
    render(Sheet, {
      props: {
        open: isOpen,
        escToClose: false,
        onClose: () => { isOpen = false; },
        children: textSnippet('Locked Sheet'),
      },
    });
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(isOpen).toBe(true);

    toast.loading('Step 1', 0, { key: 'job-1' });
    toast.update('job-1', { type: 'success', message: 'Step 2', closable: false });
  });

  it('supports RichSelect labelInValue/virtual, Cascader tag removal, TreeSelect treeCheckable, DatePicker disabledTime', async () => {
    let emitted: unknown;
    const rs = render(RichSelect, {
      props: {
        labelInValue: true,
        virtual: true,
        options: [{ value: 'u1', label: 'User One' }],
        onChange: (val) => { emitted = val; },
      },
    });
    await fireEvent.click(rs.getByRole('combobox'));
    await fireEvent.click(screen.getByRole('option', { name: /User One/i }));
    expect(emitted).toEqual({ value: 'u1', label: 'User One' });

    cleanup();
    let nextPaths: unknown;
    const casc = render(Cascader, {
      props: {
        multiple: true,
        expandTrigger: 'hover',
        options: [{ value: 'zhejiang', label: 'Zhejiang', children: [{ value: 'hangzhou', label: 'Hangzhou' }] }],
        value: [['zhejiang', 'hangzhou']],
        onChange: (v) => { nextPaths = v; },
      },
    });
    await fireEvent.click(casc.container.querySelector('[data-cascader-tag-remove]') as HTMLElement);
    expect(nextPaths).toEqual([]);

    cleanup();
    const ts = render(TreeSelect, {
      props: {
        treeCheckable: true,
        options: [{ value: 'n1', label: 'Node One' }],
      },
    });
    await fireEvent.click(ts.container.querySelector('.tree-select-trigger') as HTMLElement);
    expect(document.body.querySelector('[role="checkbox"]')).toBeTruthy();

    cleanup();
    const dp = render(DatePicker, {
      props: {
        panel: true,
        showTime: { showSecond: true },
        disabledTime: () => ({ disabledHours: () => [0, 1] }),
      },
    });
    const dpTrigger = dp.container.querySelector('.svadmin-date-picker__trigger') as HTMLElement;
    if (dpTrigger) await fireEvent.click(dpTrigger);
    expect(document.body.querySelector('[data-date-picker-time-panel]')).toBeTruthy();
  });
});
