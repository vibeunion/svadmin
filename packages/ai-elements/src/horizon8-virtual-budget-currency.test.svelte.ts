import { describe, expect, it } from 'vitest';
import {
  createConversationVirtualWindow,
  estimateContextTokenBudget,
  evaluateConversationScrollLock,
} from './horizon-exports.js';
import { protectCurrencyDollarAmounts } from './markdown-stream.js';

describe('Horizon-8 P2 (@svadmin/ai-elements): h8-8', () => {
  it('h8-8: createConversationVirtualWindow renders forward top-to-bottom slices (preserving Ctrl+F) and adapts to variable measured row heights', () => {
    const messages = Array.from({ length: 300 }, (_, i) => ({
      id: `turn-${i}`,
      role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
      parts: [{ type: 'text' as const, text: `Turn #${i}` }],
      createdAt: 1_700_000_000_000 + i,
    }));

    const virtualizer = createConversationVirtualWindow({
      estimatedItemHeightPx: 100,
      gapPx: 10,
      overscan: 2,
    });

    // Record variable heights for rich turns containing Mermaid diagrams or tables
    expect(virtualizer.recordMeasuredHeight('turn-0', 260)).toBe(true);
    expect(virtualizer.recordMeasuredHeight('turn-1', 420)).toBe(true);
    // Sub-pixel jitter (< 1px) does not trigger redundant layout revision
    expect(virtualizer.recordMeasuredHeight('turn-1', 420.3)).toBe(false);

    const sliceTop = virtualizer.computeSlice(messages, 0, 500);
    expect(sliceTop.startIndex).toBe(0);
    expect(sliceTop.visibleItems.length).toBeLessThan(12);
    // Forward chronological order preserved for native browser Ctrl+F
    expect(sliceTop.visibleItems[0]?.item.id).toBe('turn-0');
    expect(sliceTop.visibleItems[1]?.item.id).toBe('turn-1');
    expect(sliceTop.topSpacerPx).toBe(0);
    expect(sliceTop.bottomSpacerPx).toBeGreaterThan(20_000);

    // Scroll deep into thread (offset 12,000px)
    const sliceMid = virtualizer.computeSlice(messages, 12_000, 500);
    expect(sliceMid.startIndex).toBeGreaterThan(95);
    expect(sliceMid.topSpacerPx).toBeGreaterThan(10_000);
    expect(sliceMid.visibleItems.length).toBeLessThan(15);
  });

  it('h8-8: evaluateConversationScrollLock unlocks immediately on upward wheel/scroll and re-locks within 32px bottom zone', () => {
    // At bottom -> pinned
    expect(
      evaluateConversationScrollLock({
        scrollTop: 1480,
        scrollHeight: 2000,
        clientHeight: 500,
      }),
    ).toEqual({
      isPinnedToBottom: true,
      distanceFromBottomPx: 20,
      showJumpToLatestPill: false,
    });

    // Upward user wheel while streaming -> unlocks immediately even if still near bottom!
    const wheelUnlocked = evaluateConversationScrollLock({
      scrollTop: 1485,
      scrollHeight: 2000,
      clientHeight: 500,
      wheelDeltaY: -24,
      wasPinned: true,
    });
    expect(wheelUnlocked.isPinnedToBottom).toBe(false);

    // Scrolled 180px above bottom -> unlocked + jump-to-latest pill shown
    const readingHistory = evaluateConversationScrollLock({
      scrollTop: 1320,
      scrollHeight: 2000,
      clientHeight: 500,
      prevScrollTop: 1400,
    });
    expect(readingHistory.isPinnedToBottom).toBe(false);
    expect(readingHistory.showJumpToLatestPill).toBe(true);
  });

  it('h8-8: estimateContextTokenBudget classifies normal, 75% warning, and 90% critical context pressure', () => {
    const low = estimateContextTokenBudget({
      draftText: 'Summarize overdue invoices for APAC',
      historyTexts: ['Prior short reply'],
      attachmentCount: 1,
      maxTokens: 10_000,
    });
    expect(low.status).toBe('normal');
    expect(low.usedTokens).toBeGreaterThan(280);

    const warn = estimateContextTokenBudget({
      draftText: 'x'.repeat(32_000),
      maxTokens: 10_000,
    });
    expect(warn.status).toBe('warning');

    const crit = estimateContextTokenBudget({
      draftText: 'x'.repeat(38_000),
      maxTokens: 10_000,
    });
    expect(crit.status).toBe('critical');
    expect(crit.percent).toBeGreaterThanOrEqual(90);
  });

  it('h8-8: protectCurrencyDollarAmounts protects multi-dollar prose, spreadsheet refs ($A$1), and Pandoc non-math delimiters while keeping valid LaTeX', () => {
    // Multi-currency prose
    expect(protectCurrencyDollarAmounts('Tier ranges from $19.99 to $49.99 (delta $-12.50).')).toBe(
      'Tier ranges from \\$19.99 to \\$49.99 (delta \\$-12.50).',
    );
    // Pandoc whitespace currency (`$ 10 and $ 20`)
    expect(protectCurrencyDollarAmounts('Compare $ 10 and $ 20 budgets')).toBe(
      'Compare \\$ 10 and \\$ 20 budgets',
    );
    // Spreadsheet cell ranges (`$A$1:$C$20` & `$x$2`)
    expect(protectCurrencyDollarAmounts('Formula references $A$1 and $B$12 or $x$2')).toBe(
      'Formula references \\$A\\$1 and \\$B\\$12 or \\$x\\$2',
    );
    // Genuine inline & display LaTeX and code spans remain completely untouched!
    expect(protectCurrencyDollarAmounts('Inline math $x + y = z$ and display $$E = mc^2$$ plus `$19.99`')).toBe(
      'Inline math $x + y = z$ and display $$E = mc^2$$ plus `$19.99`',
    );
  });
});
