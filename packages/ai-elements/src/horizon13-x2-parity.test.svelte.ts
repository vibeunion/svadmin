import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ArtifactWorkspace from './components/ArtifactWorkspace.svelte';
import Bubble from './components/Bubble.svelte';
import BubbleDivider from './components/BubbleDivider.svelte';
import BubbleSystem from './components/BubbleSystem.svelte';
import CopilotReferenceDrawer from './components/CopilotReferenceDrawer.svelte';
import CopilotTurnItem from './components/CopilotTurnItem.svelte';
import Response from './components/Response.svelte';
import Sources from './components/Sources.svelte';
import {
  createConversationBranchTree,
  createSourcesAnchorController,
  forkTurnOnEdit,
  getActiveBranchTranscript,
  getBranchSiblingStatus,
  stabilizeStreamingMathAndTables,
  switchBranchSibling,
  type WorkspaceArtifactVersion,
} from './index.js';

afterEach(() => {
  cleanup();
  document.querySelectorAll('[data-citation-key]').forEach((node) => node.remove());
});

describe('Horizon-13 Wave 4 h13-10: editable branching Bubble + branch tree', () => {
  it('forks an edited turn as a sibling and preserves the original downstream transcript losslessly', () => {
    const tree = createConversationBranchTree([
      { id: 't1', prompt: 'Question 1', content: 'Answer 1' },
      { id: 't2', parentId: 't1', prompt: 'Question 2', content: 'Answer 2' },
      { id: 't3', parentId: 't2', prompt: 'Follow-up 3', content: 'Answer 3' },
    ]);

    expect(getActiveBranchTranscript(tree).map((turn) => turn.id)).toEqual(['t1', 't2', 't3']);
    expect(getBranchSiblingStatus(tree, 't2')).toEqual({
      currentIndex: 0,
      totalSiblings: 1,
      branchIds: ['t2'],
    });

    const fork = forkTurnOnEdit(tree, 't2', 'Question 2 edited', { content: 'Answer 2 edited' });
    expect(fork.parentId).toBe('t1');
    expect(getBranchSiblingStatus(tree, 't2')).toEqual({
      currentIndex: 1,
      totalSiblings: 2,
      branchIds: ['t2', fork.id],
    });
    expect(getActiveBranchTranscript(tree).map((turn) => turn.prompt)).toEqual([
      'Question 1',
      'Question 2 edited',
    ]);

    // Switching back still restores the full original downstream path (t1 -> t2 -> t3).
    const switchedBack = switchBranchSibling(tree, 't2', 'previous');
    expect(switchedBack).toBe('t3');
    expect(getActiveBranchTranscript(tree).map((turn) => turn.id)).toEqual(['t1', 't2', 't3']);
    expect(getBranchSiblingStatus(tree, 't3').currentIndex).toBe(0);

    // Toggling forward returns to the edited sibling branch.
    const switchedForward = switchBranchSibling(tree, 't2', 'next');
    expect(switchedForward).toBe(fork.id);
    expect(getActiveBranchTranscript(tree).map((turn) => turn.id)).toEqual(['t1', fork.id]);
  });

  it('supports Bubble semantic slots, variants, inline edit save/cancel, branch switcher and streaming animation', async () => {
    const footer = createRawSnippet(() => ({ render: () => '<span data-testid="bubble-footer-custom">footer</span>' }));
    const onEditSubmit = vi.fn();
    const onSwitchBranch = vi.fn();

    render(Bubble, {
      props: {
        from: 'user',
        variant: 'outlined',
        shape: 'round',
        text: 'Draft prompt',
        editable: true,
        onEditSubmit,
        siblingCount: 2,
        currentSibling: 0,
        onSwitchBranch,
        streamingAnimation: 'fade',
        classNames: { root: 'custom-bubble-root' },
        styles: { root: 'border-width: 2px' },
        footer,
      },
    });

    const root = document.querySelector('[data-slot="bubble-root"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.getAttribute('data-variant')).toBe('outlined');
    expect(root.getAttribute('data-shape')).toBe('round');
    expect(root.getAttribute('data-streaming-animation')).toBe('fade');
    expect(root.classList.contains('custom-bubble-root')).toBe(true);
    expect(root.getAttribute('style')).toContain('border-width: 2px');
    expect(screen.getByTestId('bubble-footer-custom')).toBeTruthy();

    expect(screen.getByTestId('bubble-branch-switcher').textContent).toContain('1 / 2');
    await fireEvent.click(screen.getByTestId('bubble-branch-next'));
    expect(onSwitchBranch).toHaveBeenCalledWith(1);

    await fireEvent.click(screen.getByTestId('bubble-edit-trigger'));
    const textarea = screen.getByTestId('bubble-edit-textarea') as HTMLTextAreaElement;
    expect(textarea.value).toBe('Draft prompt');
    await fireEvent.input(textarea, { target: { value: 'Refined prompt' } });
    await fireEvent.click(screen.getByTestId('bubble-edit-save'));
    expect(onEditSubmit).toHaveBeenCalledWith('Refined prompt');

    // Cancel edit flow leaves callback untouched.
    await fireEvent.click(screen.getByTestId('bubble-edit-trigger'));
    await fireEvent.click(screen.getByTestId('bubble-edit-cancel'));
    expect(screen.queryByTestId('bubble-edit-textarea')).toBeNull();
  });

  it('renders BubbleSystem status pill and BubbleDivider semantic divider', async () => {
    const onAction = vi.fn();
    render(BubbleSystem, {
      props: {
        tone: 'warning',
        label: 'Context compacted',
        timestamp: '10:30',
        actionLabel: 'Undo',
        onAction,
      },
    });
    expect(document.querySelector('[data-slot="bubble-system"]')?.getAttribute('data-tone')).toBe('warning');
    expect(screen.getByText('Context compacted')).toBeTruthy();
    await fireEvent.click(screen.getByTestId('bubble-system-action'));
    expect(onAction).toHaveBeenCalledTimes(1);

    render(BubbleDivider, {
      props: { kind: 'context-cleared', label: 'Context cleared', badge: 'Stage 2' },
    });
    expect(document.querySelector('[data-slot="bubble-divider"]')?.getAttribute('data-divider-kind')).toBe('context-cleared');
    expect(screen.getByTestId('bubble-divider-badge').textContent).toBe('Stage 2');
  });

  it('wires optional branch switcher props into CopilotTurnItem', async () => {
    const onSwitchBranch = vi.fn();
    render(CopilotTurnItem, {
      props: {
        turn: {
          id: 'turn-1',
          attachments: [],
          activeBranchIndex: 0,
          branches: [
            {
              branchId: 'b1',
              requestId: 'r1',
              prompt: 'Hello',
              text: 'Hi there',
              status: 'complete',
            },
          ],
        },
        siblingCount: 2,
        currentSibling: 0,
        onSwitchBranch,
      },
    });
    expect(screen.getByTestId('copilot-branch-switcher').textContent).toContain('1 / 2');
    await fireEvent.click(screen.getByTestId('bubble-branch-next'));
    expect(onSwitchBranch).toHaveBeenCalledWith(1);
  });
});

describe('Horizon-13 Wave 4 h13-11: streaming math/table stabilization + citation anchor sync', () => {
  it('balances pending display/inline math, ignores currency, pads partial tables and leaves fences/completed docs intact', () => {
    const pendingDisplay = stabilizeStreamingMathAndTables('Compute $$\\frac{a}{b} + c', true);
    expect(pendingDisplay).toContain('svadmin-math-block');
    expect(pendingDisplay).not.toContain('$$');
    expect(pendingDisplay).toContain('data-math-pending="true"');

    const pendingBracket = stabilizeStreamingMathAndTables('Start \\[a^2 + b^2', true);
    expect(pendingBracket).toContain('svadmin-math-block');
    expect(pendingBracket).not.toContain('\\[');

    const currency = stabilizeStreamingMathAndTables('Price is $19.99 and $49.99 total', true);
    expect(currency).toBe('Price is $19.99 and $49.99 total');
    expect(currency).not.toContain('svadmin-math-inline');

    const pendingInline = stabilizeStreamingMathAndTables('Let $x + y', true);
    expect(pendingInline).toContain('svadmin-math-inline');
    expect(pendingInline).toContain('x + y');
    expect(pendingInline).not.toContain('$x');

    const closedMath = stabilizeStreamingMathAndTables('Keep $x + 1$ intact', true);
    expect(closedMath).toBe('Keep $x + 1$ intact');

    const table = [
      '| Name | Price | Qty |',
      '| --- | --- | --- |',
      '| Apple | 1.2',
    ].join('\n');
    const padded = stabilizeStreamingMathAndTables(table, true);
    const lastRow = padded.split('\n').at(-1) ?? '';
    expect(lastRow.split('|').map((cell) => cell.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)).toHaveLength(3);
    expect(lastRow).toContain('Apple');
    expect(lastRow).toContain('1.2');

    const fenceDoc = ['```tex', '$$unclosed inside code', '```'].join('\n');
    expect(stabilizeStreamingMathAndTables(fenceDoc, true)).toBe(fenceDoc);

    const completed = 'Compute $$\\frac{a}{b}';
    expect(stabilizeStreamingMathAndTables(completed, false)).toBe(completed);
  });

  it('renders streamingAnimation attribute and pending inline math DOM class in Response', () => {
    render(Response, {
      props: {
        text: 'Result is $x + y',
        streaming: true,
        streamingAnimation: 'gradient',
      },
    });
    const wrapper = document.querySelector('[data-streaming-animation="gradient"]');
    expect(wrapper).toBeTruthy();
    const math = document.querySelector('.svadmin-math-inline');
    expect(math).toBeTruthy();
    expect(math?.textContent).toContain('x + y');
  });

  it('synchronizes inline citation badges and Sources bidirectionally via activeKey controller', async () => {
    const controller = createSourcesAnchorController({
      sources: [{ id: 'src-1' }, { id: 'src-2' }],
    });
    expect(controller.selectByCitation('2')).toBe('src-2');
    expect(controller.getActiveKey()).toBe('src-2');
    expect(controller.getOpen()).toBe(true);
    expect(controller.getCitationAliases().has('2')).toBe(true);

    const badge1 = document.createElement('button');
    badge1.setAttribute('data-citation-key', '1');
    const badge2 = document.createElement('button');
    badge2.setAttribute('data-citation-key', '2');
    document.body.append(badge1, badge2);

    const onActiveKeyChange = vi.fn();
    render(Sources, {
      props: {
        sources: [
          { id: 'src-1', title: 'First source', url: 'https://example.com/1' },
          { id: 'src-2', title: 'Second source', url: 'https://example.com/2' },
        ],
        open: true,
        onActiveKeyChange,
      },
    });

    // Clicking an inline `[2]` badge opens/selects source 2.
    await fireEvent.click(badge2);
    await waitFor(() => {
      expect(onActiveKeyChange).toHaveBeenCalledWith('src-2');
      expect(badge2.getAttribute('data-citation-active')).toBe('true');
    });

    // Hovering source 1 highlights matching inline `[1]` badge.
    const source1Item = document.querySelector('[data-source-key="src-1"]') as HTMLElement;
    await fireEvent.mouseEnter(source1Item);
    await waitFor(() => {
      expect(onActiveKeyChange).toHaveBeenCalledWith('src-1');
      expect(badge1.getAttribute('data-citation-active')).toBe('true');
    });
  });

  it('syncs activeKey and inline citation highlighting in CopilotReferenceDrawer', async () => {
    const badge = document.createElement('button');
    badge.setAttribute('data-citation-key', 'ref-b');
    document.body.append(badge);
    const onActiveKeyChange = vi.fn();

    render(CopilotReferenceDrawer, {
      props: {
        open: true,
        references: [
          { id: 'ref-a', title: 'Alpha record' },
          { id: 'ref-b', title: 'Beta record' },
        ],
        onActiveKeyChange,
      },
    });

    const refA = document.querySelector('[data-copilot-reference="ref-a"]') as HTMLElement;
    await fireEvent.mouseEnter(refA);
    await waitFor(() => {
      expect(onActiveKeyChange).toHaveBeenCalledWith('ref-a');
      expect(document.querySelector('[data-source-key="ref-a"]')?.getAttribute('data-source-active')).toBe('true');
    });

    await fireEvent.click(badge);
    await waitFor(() => {
      expect(onActiveKeyChange).toHaveBeenCalledWith('ref-b');
      expect(badge.getAttribute('data-citation-active')).toBe('true');
    });
  });
});

describe('Horizon-13 Wave 4 h13-12: dual-pane ArtifactWorkspace', () => {
  const artifacts: WorkspaceArtifactVersion[] = [
    {
      id: 'artifact-1',
      version: 1,
      title: 'Revenue Report',
      kind: 'code',
      source: 'line 1\nold line',
      createdAt: 1_700_000_000_000,
    },
    {
      id: 'artifact-2',
      version: 2,
      title: 'Revenue Report',
      kind: 'code',
      source: 'line 1\nnew line',
      previousSource: 'line 1\nold line',
      createdAt: 1_700_000_100_000,
    },
  ];

  it('switches versions, previews, shows line-level diff badges and handles source copy/export/download', async () => {
    const onExportRoute = vi.fn();
    const onDownload = vi.fn();
    const onCopy = vi.fn();
    const chat = createRawSnippet(() => ({ render: () => '<div data-testid="workspace-chat-content">Chat thread</div>' }));

    render(ArtifactWorkspace, {
      props: { artifacts, chat, onExportRoute, onDownload, onCopy },
    });

    expect(screen.getByTestId('workspace-chat-content')).toBeTruthy();
    expect(screen.getByTestId('artifact-version-v1')).toBeTruthy();
    expect(screen.getByTestId('artifact-version-v2')).toBeTruthy();
    expect(document.querySelector('[data-testid="artifact-workspace"]')?.getAttribute('data-selected-artifact-id')).toBe('artifact-2');

    // Default preview tab renders source preview for code artifacts.
    expect(screen.getByTestId('artifact-source-preview').textContent).toContain('new line');

    // Switch to v1 then back to v2 via version buttons.
    await fireEvent.click(screen.getByTestId('artifact-version-v1'));
    expect(document.querySelector('[data-testid="artifact-workspace"]')?.getAttribute('data-selected-artifact-id')).toBe('artifact-1');
    await fireEvent.click(screen.getByTestId('artifact-version-v2'));

    // Diff tab with +1 / -1 badge and line-level diff rows.
    await fireEvent.click(screen.getByTestId('artifact-tab-diff'));
    expect(screen.getByTestId('artifact-diff-added').textContent).toBe('+1');
    expect(screen.getByTestId('artifact-diff-removed').textContent).toBe('-1');
    const diffView = screen.getByTestId('artifact-diff-view');
    expect(diffView.getAttribute('data-added')).toBe('1');
    expect(diffView.getAttribute('data-removed')).toBe('1');
    expect(diffView.querySelectorAll('[data-diff-type="added"]').length).toBe(1);
    expect(diffView.querySelectorAll('[data-diff-type="removed"]').length).toBe(1);

    // Source / Export tab with copy, export route and download handlers.
    await fireEvent.click(screen.getByTestId('artifact-tab-source'));
    expect(screen.getByTestId('artifact-source-code').textContent).toContain('new line');
    await fireEvent.click(screen.getByTestId('artifact-copy-source'));
    await waitFor(() => {
      expect(onCopy).toHaveBeenCalledWith(artifacts[1], 'line 1\nnew line');
      expect(screen.getByTestId('artifact-copy-source').textContent).toContain('Copied');
    });
    await fireEvent.click(screen.getByTestId('artifact-export-route'));
    expect(onExportRoute).toHaveBeenCalledWith(artifacts[1]);
    await fireEvent.click(screen.getByTestId('artifact-download'));
    expect(onDownload).toHaveBeenCalledWith(artifacts[1]);
  });

  it('collapses/expands and closes on Escape, and renders HTML sandbox preview', async () => {
    const onClose = vi.fn();
    const onCollapseChange = vi.fn();
    const htmlArtifacts: WorkspaceArtifactVersion[] = [
      {
        id: 'html-1',
        version: 1,
        title: 'Landing Preview',
        kind: 'html',
        source: '<h1>Hello Sandbox</h1>',
        createdAt: 1_700_000_200_000,
      },
    ];

    render(ArtifactWorkspace, {
      props: {
        artifacts: htmlArtifacts,
        onClose,
        onCollapseChange,
      },
    });

    const workspace = screen.getByTestId('artifact-workspace');
    const frame = screen.getByTestId('artifact-html-preview') as HTMLIFrameElement;
    expect(frame.getAttribute('srcdoc')).toBe('<h1>Hello Sandbox</h1>');
    expect(frame.getAttribute('sandbox')).toContain('allow-scripts');

    await fireEvent.click(screen.getByTestId('artifact-workspace-collapse'));
    expect(workspace.getAttribute('data-collapsed')).toBe('true');
    expect(onCollapseChange).toHaveBeenCalledWith(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('artifact-studio')).toBeNull();

    await fireEvent.click(screen.getByTestId('artifact-workspace-expand'));
    expect(workspace.getAttribute('data-collapsed')).toBe('false');
    expect(screen.getByTestId('artifact-studio')).toBeTruthy();

    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(workspace.getAttribute('data-collapsed')).toBe('true');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
