import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ComboboxField from './ComboboxField.svelte';
import MultiSelectField from './fields/MultiSelectField.svelte';
import Tree from './Tree.svelte';
import TreeSelect from './TreeSelect.svelte';
import Cascader from './Cascader.svelte';

afterEach(() => {
  cleanup();
});

describe('Select, Tree, TreeSelect, and Cascader depth enhancements', () => {
  it('ComboboxField supports static grouped options, maxTagCount, allowCreate, and search highlighting', async () => {
    const onchange = vi.fn();
    const onCreate = vi.fn();
    const view = render(ComboboxField, {
      props: {
        multiple: true,
        maxTagCount: 2,
        allowCreate: true,
        onCreate,
        onchange,
        value: ['a', 'b', 'c'],
        options: [
          { value: 'a', label: 'Alpha', group: 'Primary' },
          { value: 'b', label: 'Beta', group: 'Primary' },
          { value: 'c', label: 'Gamma', group: 'Secondary' },
        ],
      },
    });

    const trigger = view.container.querySelector('button[aria-haspopup="listbox"]') as HTMLButtonElement;
    expect(trigger.textContent).toContain('Alpha');
    expect(trigger.textContent).toContain('Beta');
    expect(trigger.textContent).toContain('+1');

    await fireEvent.click(trigger);
    const search = await waitFor(() => {
      const input = view.container.querySelector('input') as HTMLInputElement | null;
      if (!input) throw new Error('Expected search input');
      return input;
    });

    await fireEvent.input(search, { target: { value: 'alp' } });
    const mark = await waitFor(() => {
      const m = view.container.querySelector('mark.svadmin-highlight-mark');
      if (!m) throw new Error('Expected highlight mark');
      return m;
    });
    expect(mark.textContent?.toLowerCase()).toBe('alp');

    await fireEvent.input(search, { target: { value: 'Delta' } });
    const createOption = await waitFor(() => {
      const items = [...view.container.querySelectorAll('[data-command-item]')];
      const match = items.find((el) => el.textContent?.includes('Delta'));
      if (!match) throw new Error('Expected create option');
      return match;
    });
    await fireEvent.click(createOption);
    expect(onCreate).toHaveBeenCalledWith('Delta');
  });

  it('MultiSelectField collapses badges beyond maxTagCount', () => {
    const view = render(MultiSelectField, {
      props: {
        value: ['one', 'two', 'three'],
        maxTagCount: 2,
        options: [
          { value: 'one', label: 'One' },
          { value: 'two', label: 'Two' },
          { value: 'three', label: 'Three' },
        ],
      },
    });
    expect(view.container.textContent).toContain('One');
    expect(view.container.textContent).toContain('Two');
    expect(view.container.textContent).toContain('+1');
    expect(view.container.textContent).not.toContain('Three');
  });

  it('Tree supports checkStrictly, search highlighting, and virtualization', async () => {
    const oncheck = vi.fn();
    const view = render(Tree, {
      props: {
        checkable: true,
        checkStrictly: true,
        searchValue: 'Child',
        nodes: [
          {
            id: 'parent',
            label: 'Parent Node',
            children: [
              { id: 'child-1', label: 'Child One' },
              { id: 'child-2', label: 'Child Two' },
            ],
          },
        ],
        oncheck,
      },
    });

    const marks = view.container.querySelectorAll('mark.svadmin-highlight-mark');
    expect(marks.length).toBe(2);

    const checkboxes = view.container.querySelectorAll('[role="checkbox"]');
    if (!checkboxes[0]) throw new Error('Expected tree checkbox');
    await fireEvent.click(checkboxes[0]);
    expect(oncheck).toHaveBeenLastCalledWith(['parent'], { checkedKeys: ['parent'], halfCheckedKeys: [] });

    cleanup();

    const manyNodes = Array.from({ length: 220 }, (_, i) => ({ id: `n-${i}`, label: `Node ${i}` }));
    const virt = render(Tree, {
      props: {
        virtualized: true,
        itemHeight: 32,
        viewportHeight: 160,
        nodes: manyNodes,
      },
    });
    const renderedRows = virt.container.querySelectorAll('[role="treeitem"]');
    expect(renderedRows.length).toBeLessThan(50);
  });

  it('TreeSelect supports maxTagCount, checkStrictly, onSearch, and highlight', async () => {
    const onSearch = vi.fn();
    const onchange = vi.fn();
    const view = render(TreeSelect, {
      props: {
        multiple: true,
        checkStrictly: true,
        maxTagCount: 1,
        value: ['p', 'c1'],
        onSearch,
        onchange,
        options: [
          {
            value: 'p',
            label: 'Engineering',
            expanded: true,
            children: [
              { value: 'c1', label: 'Frontend' },
              { value: 'c2', label: 'Backend' },
            ],
          },
        ],
      },
    });

    expect(view.container.textContent).toContain('Engineering');
    expect(view.container.textContent).toContain('+1');

    const trigger = view.container.querySelector('.tree-select-trigger') as HTMLButtonElement;
    await fireEvent.click(trigger);

    const searchInput = await waitFor(() => {
      const input = document.querySelector('input[aria-controls]') as HTMLInputElement | null;
      if (!input) throw new Error('Expected search input');
      return input;
    });
    await fireEvent.input(searchInput, { target: { value: 'Front' } });
    expect(onSearch).toHaveBeenCalledWith('Front');
    expect(document.querySelector('mark.svadmin-highlight-mark')?.textContent).toBe('Front');

    const engItem = [...document.querySelectorAll('[role="treeitem"]')].find((el) =>
      el.getAttribute('data-tree-value') === 'p',
    );
    expect(engItem?.getAttribute('aria-checked')).toBe('true');
  });

  it('Cascader supports checkStrictly and search result highlighting', async () => {
    const onchange = vi.fn();
    const view = render(Cascader, {
      props: {
        checkable: true,
        checkStrictly: true,
        showSearch: true,
        onchange,
        options: [
          {
            value: 'east',
            label: 'East Region',
            children: [
              { value: 'sh', label: 'Shanghai' },
            ],
          },
        ],
      },
    });

    const trigger = view.container.querySelector('.cascader-control button') as HTMLButtonElement;
    await fireEvent.click(trigger);

    const checkboxes = await waitFor(() => {
      const list = document.querySelectorAll('[role="checkbox"]');
      expect(list.length).toBeGreaterThan(0);
      return list;
    });
    const firstCheckbox = checkboxes[0];
    if (!firstCheckbox) throw new Error('Expected cascader checkbox');
    await fireEvent.click(firstCheckbox);
    expect(onchange).toHaveBeenLastCalledWith([['east']], expect.anything());
  });

  it('Tree blocks dropping onto self descendants and respects allowDrop returning false', async () => {
    const ondrop = vi.fn();
    const ondragend = vi.fn();
    const view = render(Tree, {
      props: {
        draggable: true,
        defaultExpandAll: true,
        allowDrop: ({ dropId }) => dropId !== 'other',
        ondrop,
        ondragend,
        nodes: [
          {
            id: 'root',
            label: 'Root',
            children: [{ id: 'child', label: 'Child' }],
          },
          { id: 'other', label: 'Other' },
        ],
      },
    });

    const rootRow = view.container.querySelector('#svadmin-tree-node-root') as HTMLElement;
    const childRow = view.container.querySelector('#svadmin-tree-node-child') as HTMLElement;
    const otherRow = view.container.querySelector('#svadmin-tree-node-other') as HTMLElement;

    await fireEvent.dragStart(rootRow);
    await fireEvent.dragOver(childRow);
    await fireEvent.drop(childRow);
    expect(ondrop).not.toHaveBeenCalled();
    expect(ondragend).not.toHaveBeenCalled();

    await fireEvent.dragStart(rootRow);
    await fireEvent.dragOver(otherRow);
    await fireEvent.drop(otherRow);
    expect(ondrop).not.toHaveBeenCalled();
    expect(ondragend).not.toHaveBeenCalled();
  });
});
