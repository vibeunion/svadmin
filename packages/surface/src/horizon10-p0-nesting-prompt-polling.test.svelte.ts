import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { createRichSurfaceCatalog } from './rich.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  OPENUI_CANONICAL_ERROR_CODES,
  auditPolymorphicContainerTree,
  buildAcyclicContainerUnionTiers,
  compileDeduplicatedOpenUISystemPrompt,
  createOpenUIDiagnostic,
  createReactiveQueryPushdownManager,
  detectOpenUIQueryCycles,
  filterStreamingOpenUIDiagnostics,
  parseReactiveOpenUISurface,
} from './openui.js';

describe('Horizon-10 P0 (@svadmin/surface): polymorphic nested containers, deduplicated ### Types prompt, and refreshSeconds polling', () => {
  it('h10-1: supports 5-level arbitrary nested polymorphic containers (Stack -> Tabs -> Accordion -> Steps -> Carousel -> Leaf) and blocks reference cycles', async () => {
    const catalog = createRichSurfaceCatalog();
    const tiers = buildAcyclicContainerUnionTiers(catalog);
    expect(tiers.maxNestingDepth).toBe(6);
    expect(tiers.containerWidgetTypes).toContain('stack-container');
    expect(tiers.containerWidgetTypes).toContain('accordion-container');
    expect(tiers.containerWidgetTypes).toContain('steps-container');
    expect(tiers.containerWidgetTypes).toContain('carousel-container');

    const policy = {
      resources: {
        metrics: { readFields: ['label', 'value'] },
      },
    };

    const program = [
      'leaf_callout = Callout("leaf_c1", "Healthy", "All regions nominal", "success", "OK")',
      'leaf_callout2 = Callout("leaf_c2", "Standby", "EMEA failover ready", "info", "READY")',
      'carousel1 = CarouselContainer("car_1", [{"key":"sl1","title":"APAC","widgetIds":[leaf_callout]},{"key":"sl2","title":"EMEA","widgetIds":[leaf_callout2]}], "Regional Slides", 0)',
      'steps1 = StepsContainer("stp_1", [{"key":"st1","title":"Inspect","widgetIds":[carousel1]}], "Runbook", 0)',
      'acc1 = AccordionContainer("acc_1", [{"key":"a1","title":"Deep Diagnostics","defaultOpen":true,"widgetIds":[steps1]}], "Panels", false)',
      'tabs1 = TabsContainer("tab_1", [{"key":"t1","label":"Overview","widgetIds":[acc1]}], "Workspace", "t1")',
      'stack1 = StackContainer("stk_1", [tabs1], "Root Stack", "row", true, 260, "md", "stretch")',
      'root = Surface("ops_nested", "Nested Workbench", [], [stack1, tabs1, acc1, steps1, carousel1, leaf_callout, leaf_callout2])',
    ].join('\n');

    const parsed = parseReactiveOpenUISurface(program, { catalog, policy });
    const audit = auditPolymorphicContainerTree(parsed.spec.widgets, catalog);
    expect(audit.ok).toBe(true);
    expect(audit.maxObservedDepth).toBe(5);

    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      catalog,
      policy,
    });

    // Root grid only renders the top-level StackContainer; leaf Callout renders inside the 5-level nested hierarchy!
    expect(view.container.querySelector('[data-surface-widget="stack-container"]')).not.toBeNull();
    expect(view.container.querySelector('[data-auto-grid="true"]')).not.toBeNull();
    expect(view.container.querySelector('[data-surface-widget="carousel-container"]')).not.toBeNull();
    expect(view.container.textContent).toContain('All regions nominal');

    const carouselEl = view.container.querySelector('[data-surface-widget="carousel-container"]') as HTMLElement;
    await fireEvent.keyDown(carouselEl, { key: 'ArrowRight' });
    expect(view.container.querySelector('[data-slide-key="sl2"]')).not.toBeNull();

    // Cycle check: A -> B -> A is caught deterministically
    const cyclicAudit = auditPolymorphicContainerTree(
      [
        { id: 'c_a', type: 'stack-container', props: { widgetIds: ['c_b'] } },
        { id: 'c_b', type: 'stack-container', props: { widgetIds: ['c_a'] } },
      ],
      catalog,
    );
    expect(cyclicAudit.ok).toBe(false);
    expect(cyclicAudit.cyclePath).toEqual(['c_a', 'c_b', 'c_a']);
  });

  it('h10-2: deduplicates nested array-item schemas into ### Types, separates ? vs | null, types action union slots, and enforces 16 canonical error codes', () => {
    expect(OPENUI_CANONICAL_ERROR_CODES).toHaveLength(16);

    const catalog = createRichSurfaceCatalog();
    const compiled = compileDeduplicatedOpenUISystemPrompt({
      catalog,
      actionSlots: {
        'surface-form.onSubmit': {
          slotName: 'surface-form.onSubmit',
          allowedActions: ['@Set', '@Run', '@ToAssistant'],
        },
      },
    });

    expect(compiled.namedTypes.length).toBeGreaterThanOrEqual(4);
    expect(compiled.systemPrompt).toContain('### Types');
    expect(compiled.systemPrompt).toContain('### Layout Nesting (maxDepth <= 6)');
    expect(compiled.systemPrompt).toContain('@Set | @Run | @ToAssistant');

    // Deferred diagnostics (`no-root` and enum mismatches) stay suppressed while streaming=true
    const diags = [
      createOpenUIDiagnostic('no-root', 'Missing Surface root'),
      createOpenUIDiagnostic('type-mismatch', 'Partial enum token', { isEnumMismatch: true }),
      createOpenUIDiagnostic('unknown-component', 'Unknown widget Foo'),
    ];
    expect(filterStreamingOpenUIDiagnostics(diags, true).map((d) => d.code)).toEqual([
      'unknown-component',
    ]);
    expect(filterStreamingOpenUIDiagnostics(diags, false)).toHaveLength(3);

    const cycleIssues = detectOpenUIQueryCycles([
      { id: 'q1', waitFor: ['q2'] },
      { id: 'q2', waitFor: ['q1'] },
    ]);
    expect(cycleIssues[0]?.code).toBe('query-cycle');
  });

  it('h10-3: polls refreshSeconds queries, suspends while document.hidden is true, and refreshes single-wave DAG on visibility return', async () => {
    vi.useFakeTimers();
    try {
      let hidden = false;
      const visBox: { current: ((isHidden: boolean) => void) | null } = { current: null };
      let seq = 0;
      const executeQuery = vi.fn(async (tool: string) => {
        seq += 1;
        return { tool, seq };
      });

      const mgr = createReactiveQueryPushdownManager({
        executeQuery,
        isDocumentHidden: () => hidden,
        subscribeVisibilityChange: (cb) => {
          visBox.current = cb;
          return () => {
            visBox.current = null;
          };
        },
      });

      await mgr.syncQueries([
        { id: 'q_root', resourceOrTool: 'metrics.summary', refreshSeconds: 2 },
        {
          id: 'q_child',
          resourceOrTool: 'metrics.detail',
          waitFor: ['q_root'],
          deriveArgs: (_base, up) => ({ parentSeq: (up['q_root'] as { seq: number }).seq }),
        },
      ]);
      expect(executeQuery).toHaveBeenCalledTimes(2);

      // Advance 2s while visible -> root refreshes once, child cascades once (+2 calls = 4)
      await vi.advanceTimersByTimeAsync(2100);
      expect(executeQuery).toHaveBeenCalledTimes(4);

      // Hide tab -> timer ticks must suspend network fetches
      hidden = true;
      await vi.advanceTimersByTimeAsync(4500);
      expect(executeQuery).toHaveBeenCalledTimes(4);

      // Return tab to foreground -> missed refresh triggers single-wave catchup (+2 calls = 6)
      hidden = false;
      visBox.current?.(false);
      await vi.advanceTimersByTimeAsync(50);
      expect(executeQuery).toHaveBeenCalledTimes(6);

      mgr.dispose();
    } finally {
      vi.useRealTimers();
    }
  });
});
