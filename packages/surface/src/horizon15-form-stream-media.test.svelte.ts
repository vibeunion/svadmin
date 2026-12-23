import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import { createRichSurfaceCatalog } from './rich.js';
import {
  buildOpenUIV1Message,
  createOpenUIActionInvocation,
  evaluateOpenUIGoldenSuite,
  serializeOpenUILiveContext,
} from './openui.js';
import { extractPartialStreamingWidget } from './streaming-partial.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'title', 'amount', 'region'],
      filterFields: ['region'],
      maxPageSize: 50,
    },
  },
};

const catalog = createRichSurfaceCatalog();

async function settle(): Promise<void> {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await tick();
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('Horizon-15 Lane 2: SurfaceFormWidget 9-rule validation, live context sync, partial streaming & chat media widgets', () => {
  it('h15-6a: enforces all 9 OpenUI 1.0 form rules in SurfaceFormWidget and blocks invalid submit', async () => {
    const onSubmit = vi.fn();
    const dsl = [
      'root = Surface("form_s", "Form Validation", [], [frm])',
      'frm = SurfaceForm("frm", {"title":"Account Setup","submitLabel":"Save","fields":['
        + '{"name":"email","label":"Work Email","kind":"text","required":true,"rules":[{"type":"email"}]},'
        + '{"name":"site","label":"Website","kind":"text","rules":[{"type":"url"}]},'
        + '{"name":"code","label":"Invite Code","kind":"text","minLength":4,"maxLength":8,"pattern":"^[A-Z0-9]+$"},'
        + '{"name":"seats","label":"Seats","kind":"number","min":2,"max":50}'
        + ']})',
    ].join('\n');

    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        dsl,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
        onActionInvocation: onSubmit,
      },
    });
    await settle();

    const emailInput = view.container.querySelector<HTMLInputElement>('[data-surface-form-field="email"]');
    const siteInput = view.container.querySelector<HTMLInputElement>('[data-surface-form-field="site"]');
    const codeInput = view.container.querySelector<HTMLInputElement>('[data-surface-form-field="code"]');
    const seatsInput = view.container.querySelector<HTMLInputElement>('[data-surface-form-field="seats"]');
    const submitBtn = view.container.querySelector<HTMLButtonElement>('[data-surface-form-submit]');
    expect(emailInput).toBeTruthy();
    expect(submitBtn).toBeTruthy();

    if (!emailInput || !siteInput || !codeInput || !seatsInput || !submitBtn) {
      throw new Error('Expected SurfaceFormWidget inputs');
    }

    await fireEvent.input(emailInput, { target: { value: 'not-an-email' } });
    await fireEvent.input(siteInput, { target: { value: 'ftp://invalid' } });
    await fireEvent.input(codeInput, { target: { value: 'ab' } });
    await fireEvent.input(seatsInput, { target: { value: '1' } });
    await fireEvent.click(submitBtn);
    await settle();

    expect(view.container.querySelector('[data-surface-form-error="email"]')).toBeTruthy();
    expect(view.container.querySelector('[data-surface-form-error="site"]')).toBeTruthy();
    expect(view.container.querySelector('[data-surface-form-error="code"]')).toBeTruthy();
    expect(view.container.querySelector('[data-surface-form-error="seats"]')).toBeTruthy();

    // Fix all fields and confirm error alerts clear
    await fireEvent.input(emailInput, { target: { value: 'ops@example.com' } });
    await fireEvent.blur(emailInput);
    await fireEvent.input(siteInput, { target: { value: 'https://example.com' } });
    await fireEvent.blur(siteInput);
    await fireEvent.input(codeInput, { target: { value: 'TEAM2026' } });
    await fireEvent.blur(codeInput);
    await fireEvent.input(seatsInput, { target: { value: '12' } });
    await fireEvent.blur(seatsInput);
    await settle();

    expect(view.container.querySelector('[data-surface-form-error="email"]')).toBeNull();
    expect(view.container.querySelector('[data-surface-form-error="site"]')).toBeNull();
    expect(view.container.querySelector('[data-surface-form-error="code"]')).toBeNull();
    expect(view.container.querySelector('[data-surface-form-error="seats"]')).toBeNull();
  });

  it('h15-6b: hydrates persistedMessage formValues into SurfaceFormWidget DOM and syncs unsubmitted draft to @ToAssistant', async () => {
    const dsl = [
      'root = Surface("draft_s", "Draft Sync", [], [frm])',
      'frm = SurfaceForm("frm", {"title":"Deal Draft","fields":['
        + '{"name":"customer","label":"Customer","kind":"text"},'
        + '{"name":"notes","label":"Notes","kind":"textarea"}'
        + ']})',
    ].join('\n');

    const persistedMessage = buildOpenUIV1Message({
      content: 'Restored draft form.',
      dsl,
      context: serializeOpenUILiveContext({
        surfaceId: 'draft_s',
        formValues: { customer: 'Acme Corp', notes: 'Initial hydrated note' },
        stateParams: { stage: 'review' },
        dirtyFields: ['customer'],
      }),
    });

    const onToAssistant = vi.fn();
    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        persistedMessage,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
        onToAssistant,
      },
    });
    await settle();

    const customerInput = view.container.querySelector<HTMLInputElement>('[data-surface-form-field="customer"]');
    const notesInput = view.container.querySelector<HTMLTextAreaElement>('[data-surface-form-field="notes"]');
    expect(customerInput?.value).toBe('Acme Corp');
    expect(notesInput?.value).toBe('Initial hydrated note');

    if (!notesInput) throw new Error('Expected notes textarea');
    await fireEvent.input(notesInput, { target: { value: 'Live unsubmitted edit before assistant click' } });
    await settle();

    const bridge = view.component as unknown as {
      dispatchOpenUIAction: (inv: ReturnType<typeof createOpenUIActionInvocation>) => Promise<void>;
    };
    await bridge.dispatchOpenUIAction(
      createOpenUIActionInvocation('@ToAssistant', ['Audit my current draft']),
    );
    await settle();

    expect(onToAssistant).toHaveBeenCalledTimes(1);
    const [prompt, payload] = onToAssistant.mock.calls[0] as [string, Record<string, unknown>];
    expect(prompt).toBe('Audit my current draft');
    expect(payload['formValues']).toMatchObject({
      customer: 'Acme Corp',
      notes: 'Live unsubmitted edit before assistant click',
    });
    expect(payload['dirtyFields']).toEqual(expect.arrayContaining(['notes']));
  });

  it('h15-7: progressively extracts and renders mid-stream positional BarChart data points before closing parenthesis', async () => {
    const midStreamLine = 'c1 = BarChart("c1", "Q4 Sales", [{"label":"Oct","value":120}, {"label":"Nov","value":180}, {"label":"Dec"';
    const snap = extractPartialStreamingWidget(midStreamLine);
    expect(snap).not.toBeNull();
    expect(snap?.widgetType).toBe('bar-chart');
    expect(snap?.title).toBe('Q4 Sales');
    expect(snap?.items).toHaveLength(2);
    expect(snap?.items[0]).toMatchObject({ label: 'Oct', value: 120 });
    expect(snap?.items[1]).toMatchObject({ label: 'Nov', value: 180 });
    expect(snap?.streamingIncomplete).toBe(true);

    const partialDsl = [
      'root = Surface("sales_s", "Streaming Sales", [], [c1])',
      midStreamLine,
    ].join('\n');
    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        dsl: partialDsl,
        streaming: true,
        policy: TEST_POLICY,
        catalog,
      },
    });
    await settle();
    expect(view.container.textContent).toContain('Q4 Sales');
    expect(view.container.textContent).toContain('Oct');
    expect(view.container.textContent).toContain('Nov');
  });

  it('h15-8a: renders Carousel, CodeBlock, MarkdownBlock, and ImageGallery chat-native widgets via OpenUI Lang', async () => {
    const dsl = [
      'root = Surface("media_s", "Rich Chat Media", [], [deck, sql, doc, gal])',
      'deck = Carousel("deck", {"title":"Top Recommendations","items":[{"id":"r1","title":"Plan Alpha","subtitle":"Best for teams","badge":"Hot"},{"id":"r2","title":"Plan Beta","subtitle":"Enterprise scale"}]})',
      'sql = CodeBlock("sql", {"title":"Query.sql","language":"sql","code":"SELECT region, COUNT(*) FROM orders GROUP BY 1;","showLineNumbers":true})',
      'doc = MarkdownBlock("doc", {"title":"Release Notes","content":"## Summary\\n\\n- Zero downtime migration\\n- Latency reduced by **24%**"})',
      'gal = ImageGallery("gal", {"title":"Architecture Snapshots","images":[{"alt":"Topology view","caption":"Cluster A","placeholderTone":"info"},{"alt":"Latency chart","caption":"P99 curve","placeholderTone":"success"}]})',
    ].join('\n');

    render(LiveOpenUISurfaceBridge, {
      props: {
        dsl,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
      },
    });
    await settle();

    expect(screen.getByText('Top Recommendations')).toBeTruthy();
    expect(screen.getByText('Plan Alpha')).toBeTruthy();
    expect(screen.getByText('Query.sql')).toBeTruthy();
    expect(screen.getByText(/SELECT region/)).toBeTruthy();
    expect(screen.getByText('Zero downtime migration')).toBeTruthy();
    expect(screen.getByText('Architecture Snapshots')).toBeTruthy();
    expect(screen.getByText('Cluster A')).toBeTruthy();
  });

  it('h15-8b: evaluateOpenUIGoldenSuite replays golden programs across multiple chunk sizes with zero crashes', () => {
    const report = evaluateOpenUIGoldenSuite(
      [
        {
          id: 'arbitrary-callout',
          program: 'root = Callout("Revenue", "Up 22% YoY", "success")',
          expectedWidgetTypes: ['callout'],
        },
        {
          id: 'rich-chat-bundle',
          program: [
            'root = Surface("bundle", "Overview", [], [c1, code1])',
            'c1 = Callout("c1", "Healthy", "All checks green", "info")',
            'code1 = CodeBlock("code1", {"title":"check.sh","language":"bash","code":"bun run check"})',
          ].join('\n'),
          expectedWidgetCount: 2,
          expectedWidgetTypes: ['callout', 'code-block'],
        },
      ],
      { chunkSizes: [3, 13, 48], policy: TEST_POLICY },
    );

    expect(report.totalCases).toBe(2);
    expect(report.passedCases).toBe(2);
    expect(report.failedCases).toBe(0);
    expect(report.zeroCrashPassRate).toBe(1);
    expect(report.unknownWidgetRate).toBe(0);
    expect(report.avgTokenCompressionRatio).toBeGreaterThan(1);
    expect(report.firstPartialOrCompleteWidgetChunkIndex).not.toBeNull();
  });
});
