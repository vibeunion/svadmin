import { cleanup, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRichSurfaceCatalog } from './rich.js';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import OpenUIDevtools from './components/OpenUIDevtools.svelte';
import {
  buildOpenUIV1Message,
  createOpenUIActionInvocation,
  createOpenUIQualityTelemetry,
  serializeOpenUILiveContext,
} from './openui.js';
import { registerOpenUISurfaceCustomElement } from './openui-web-component.js';
import type { SurfacePolicy, SurfaceSpec } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'title', 'subtitle', 'amount', 'region'],
      filterFields: ['region'],
      maxPageSize: 50,
    },
    metrics: {
      readFields: ['title', 'body', 'value'],
      maxPageSize: 20,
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

describe('Horizon-14 Lane 2: Live bridge arbitrary root/@Each/context, telemetry & Web Component', () => {
  it('h14-4a: renders arbitrary root = Callout as full program instead of misclassifying it as a delta', async () => {
    const base = [
      'root = Surface("base", "Base Surface", [], [bc])',
      'bc = Callout("bc", "Base Banner", "Base body", "info")',
    ].join('\n');
    const arbitrary = 'root = Callout("Revenue", "Up 18% YoY", "success")';
    render(LiveOpenUISurfaceBridge, {
      props: {
        dsl: arbitrary,
        baseProgram: base,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
      },
    });
    await settle();
    expect(screen.getAllByText('Revenue').length).toBeGreaterThan(0);
    expect(screen.getByText('Up 18% YoY')).toBeTruthy();
    expect(screen.queryByText('Base Banner')).toBeNull();
  });

  it('h14-4b: expands @Each dynamic widget subtrees from live dataBySource and updates on new data', async () => {
    const program = [
      'root = Surface("list_s", "Live List", [], [list])',
      'list = @Each(items, "item", Callout("row", item.title, item.subtitle, "info"))',
    ].join('\n');
    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        dsl: program,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
        dataBySource: {
          items: [
            { title: 'Alpha', subtitle: 'First row' },
            { title: 'Bravo', subtitle: 'Second row' },
          ],
        },
      },
    });
    await settle();
    expect(screen.getByText('Alpha')).toBeTruthy();
    expect(screen.getByText('First row')).toBeTruthy();
    expect(screen.getByText('Bravo')).toBeTruthy();

    await view.rerender({
      dsl: program,
      streaming: false,
      policy: TEST_POLICY,
      catalog,
      dataBySource: {
        items: [
          { title: 'Charlie', subtitle: 'Third row' },
          { title: 'Delta', subtitle: 'Fourth row' },
        ],
      },
    });
    await settle();
    expect(screen.getByText('Charlie')).toBeTruthy();
    expect(screen.queryByText('Alpha')).toBeNull();
  });

  it('h14-4c: hydrates formValues + stateParams + dirtyFields from OpenUI 1.0 context and attaches live context on @ToAssistant', async () => {
    const dsl = [
      'root = Surface("ops", "Ops Surface", [], [c1])',
      '$region = "APAC"',
      'c1 = Callout("c1", "Review", "Pending approval", "info")',
    ].join('\n');
    const stored = buildOpenUIV1Message({
      content: 'Updated live surface.',
      dsl,
      context: serializeOpenUILiveContext({
        surfaceId: 'ops',
        formValues: { notes: 'urgent', amount: 10 },
        stateParams: { region: 'EMEA', vip: true },
        dirtyFields: ['notes'],
        revision: 2,
      }),
    });
    const onToAssistant = vi.fn();
    const onFormValuesChange = vi.fn();
    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        persistedMessage: stored,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
        onToAssistant,
        onFormValuesChange,
      },
    });
    await settle();
    const instance = view.component as unknown as {
      hydratedLiveContext: () => {
        formValues: Record<string, unknown>;
        stateParams: Record<string, unknown>;
        dirtyFields: readonly string[];
      };
      updateLiveFormValues: (values: Record<string, unknown>) => void;
      dispatchOpenUIAction: (invocation: ReturnType<typeof createOpenUIActionInvocation>) => Promise<void>;
      serializePersistedMessage: (content?: string) => string;
    };
    expect(instance.hydratedLiveContext().formValues).toMatchObject({ notes: 'urgent', amount: 10 });
    expect(instance.hydratedLiveContext().stateParams).toMatchObject({ region: 'EMEA', vip: true });
    expect(instance.hydratedLiveContext().dirtyFields).toContain('notes');

    instance.updateLiveFormValues({ notes: 'updated', priority: 'P1' });
    await settle();
    expect(onFormValuesChange).toHaveBeenCalled();
    await instance.dispatchOpenUIAction(
      createOpenUIActionInvocation('@ToAssistant', ['Summarize this form', { view: 'ops' }]),
    );
    await settle();
    expect(onToAssistant).toHaveBeenCalledTimes(1);
    const [prompt, contextPayload] = onToAssistant.mock.calls[0] as [string, Record<string, unknown>];
    expect(prompt).toBe('Summarize this form');
    expect(contextPayload['action']).toBe('@ToAssistant');
    expect(contextPayload['continue_conversation']).toBe(true);
    expect(contextPayload['stateParams']).toMatchObject({ region: 'EMEA', vip: true });
    expect(contextPayload['formValues']).toMatchObject({ notes: 'updated', priority: 'P1' });
    expect(contextPayload['dirtyFields']).toEqual(expect.arrayContaining(['notes', 'priority']));
    const nested = contextPayload['context'] as Record<string, unknown>;
    expect(nested['stateParams']).toMatchObject({ region: 'EMEA' });
    expect(nested['formValues']).toMatchObject({ notes: 'updated', priority: 'P1' });

    const persisted = instance.serializePersistedMessage('Follow-up');
    expect(persisted).toContain('"notes":"updated"');
    expect(persisted).toContain('"region":"EMEA"');
  });

  it('h14-5a: quality telemetry tracks TTFC, token compression, repairs, unknown widgets and action conversion', () => {
    let clock = 1_000;
    const tracker = createOpenUIQualityTelemetry({ streamId: 'stream-1', now: () => clock });
    const spec: SurfaceSpec = {
      schemaVersion: 'surface/v1',
      catalogVersion: catalog.version,
      surfaceId: 'ops',
      title: 'Ops',
      layout: { type: 'grid', columns: 12 },
      dataSources: [],
      widgets: [
        { id: 'c1', type: 'callout', props: { title: 'Revenue', body: 'Up 18% YoY', tone: 'success' } },
        { id: 'c2', type: 'callout', props: { title: 'Retention', body: 'Stable quarter', tone: 'info' } },
      ],
    };
    const dsl = 'root = Callout("Revenue", "Up 18% YoY", "success")';
    tracker.markStreamStart();
    clock = 1_030;
    tracker.markChunk(dsl, spec, 2, 1);
    tracker.markFirstWidgetMounted();
    clock = 1_080;
    tracker.markStreamComplete();
    tracker.recordActionInvocation('@Run');
    tracker.recordActionInvocation('@ToAssistant');
    const snap = tracker.getSnapshot();
    expect(snap.streamId).toBe('stream-1');
    expect(snap.startedAtMs).toBe(1_000);
    expect(snap.firstWidgetMountMs).toBe(30);
    expect(snap.totalStreamDurationMs).toBe(80);
    expect(snap.dslCharCount).toBe(dsl.length);
    expect(snap.estimatedDslTokens).toBeGreaterThan(0);
    expect(snap.estimatedEquivalentJsonTokens).toBeGreaterThan(snap.estimatedDslTokens);
    expect(snap.tokenCompressionRatio).toBeGreaterThan(1);
    expect(snap.sanitizerRepairCount).toBe(2);
    expect(snap.unknownWidgetCount).toBe(1);
    expect(snap.renderedWidgetCount).toBe(2);
    expect(snap.actionClickCount).toBe(2);
    expect(snap.actionConversionRate).toBe(1);
  });

  it('h14-5b: LiveOpenUISurfaceBridge emits onTelemetry and DevTools renders the compact metrics strip', async () => {
    const onTelemetry = vi.fn();
    const program = [
      'root = Surface("ops", "Ops", [], [c1])',
      'c1 = Callout("c1", "Revenue", "Up 18%", "success")',
    ].join('\n');
    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        dsl: program,
        streaming: false,
        policy: TEST_POLICY,
        catalog,
        onTelemetry,
      },
    });
    await settle();
    expect(onTelemetry).toHaveBeenCalled();
    const snap = onTelemetry.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(snap['renderedWidgetCount']).toBe(1);
    expect(snap['estimatedDslTokens']).toBeGreaterThan(0);
    expect(snap['tokenCompressionRatio']).toBeGreaterThan(0);
    expect(snap['totalStreamDurationMs']).not.toBeNull();
    const latest = (view.component as unknown as { getTelemetrySnapshot: () => Record<string, unknown> })
      .getTelemetrySnapshot();
    expect(latest['streamId']).toBeTruthy();

    render(OpenUIDevtools, {
      props: {
        dsl: program,
        policy: TEST_POLICY,
        catalog,
        telemetrySnapshot: latest as never,
      },
    });
    await settle();
    const strip = screen.getByTestId('openui-devtools-quality-telemetry');
    expect(strip.textContent).toContain('TTFC');
    expect(strip.textContent).toContain('Tokens');
    expect(strip.textContent).toContain('Repairs');
  });

  it('h14-6: <svadmin-openui-surface> Web Component handles attributes, JS props, composed events and clean unmount', async () => {
    const tag = registerOpenUISurfaceCustomElement({
      tagName: 'svadmin-openui-surface-test',
      shadowDom: true,
      defaultCatalog: catalog,
      defaultPolicy: TEST_POLICY,
    });
    expect(tag).toBe('svadmin-openui-surface-test');
    expect(registerOpenUISurfaceCustomElement({ tagName: tag })).toBe(tag);

    const telemetryEvents: CustomEvent[] = [];
    const assistantEvents: CustomEvent[] = [];
    const onTelemetry = (event: Event) => telemetryEvents.push(event as CustomEvent);
    const onAssistant = (event: Event) => assistantEvents.push(event as CustomEvent);
    document.addEventListener('openui-telemetry', onTelemetry);
    document.addEventListener('openui-to-assistant', onAssistant);

    const el = document.createElement(tag) as HTMLElement & {
      dsl: string;
      streaming: boolean;
      theme?: 'light' | 'dark';
      dataBySource?: Readonly<Record<string, unknown>>;
      paramValues?: Record<string, string | number | boolean | null>;
      getTelemetrySnapshot: () => Record<string, unknown> | null;
      serializePersistedMessage: (content?: string) => string;
      dispatchOpenUIAction: (invocation: ReturnType<typeof createOpenUIActionInvocation>) => Promise<void>;
    };
    el.setAttribute('dsl', 'root = Callout("Revenue", "Up 18%", "success")');
    el.setAttribute('streaming', 'false');
    el.setAttribute('theme', 'dark');
    el.setAttribute('density', 'compact');
    document.body.appendChild(el);
    await settle();

    const shadow = el.shadowRoot;
    expect(shadow).toBeTruthy();
    expect(shadow?.querySelector('[data-testid="live-openui-surface-bridge"]')).toBeTruthy();
    expect(shadow?.querySelector('[data-theme="dark"]')).toBeTruthy();
    expect(shadow?.querySelector('[data-density="compact"]')).toBeTruthy();
    expect(shadow?.textContent).toContain('Revenue');
    expect(telemetryEvents.length).toBeGreaterThan(0);
    expect(telemetryEvents.at(-1)?.composed).toBe(true);
    expect(el.getTelemetrySnapshot()?.['renderedWidgetCount']).toBe(1);

    const eachProgram = [
      'root = Surface("list_wc", "WC List", [], [list])',
      'list = @Each(items, "item", Callout("row", item.title, item.subtitle, "info"))',
    ].join('\n');
    el.setAttribute('dsl', eachProgram);
    el.dataBySource = {
      items: [
        { title: 'WC Alpha', subtitle: 'From JS property' },
        { title: 'WC Bravo', subtitle: 'Second item' },
      ],
    };
    await settle();
    expect(el.shadowRoot?.textContent).toContain('WC Alpha');
    expect(el.shadowRoot?.textContent).toContain('WC Bravo');

    const paramProgram = [
      'root = Surface("param_wc", "Param WC", [], [c1])',
      '$region = "APAC"',
      'c1 = Callout("c1", "Region Check", "Active", "info")',
    ].join('\n');
    el.setAttribute('dsl', paramProgram);
    el.paramValues = { region: 'EMEA' };
    await settle();
    expect(el.serializePersistedMessage('WC turn')).toContain('"region":"EMEA"');

    el.setAttribute('theme', 'light');
    await settle();
    expect(el.shadowRoot?.querySelector('[data-theme="light"]')).toBeTruthy();

    await el.dispatchOpenUIAction(createOpenUIActionInvocation('@ToAssistant', ['Continue from WC']));
    await settle();
    expect(assistantEvents.length).toBeGreaterThan(0);
    const detail = assistantEvents.at(-1)?.detail as Record<string, unknown>;
    expect(detail['prompt']).toBe('Continue from WC');
    expect(assistantEvents.at(-1)?.composed).toBe(true);
    expect((detail['stateParams'] as Record<string, unknown>)['region']).toBe('EMEA');

    el.remove();
    await settle();
    expect(el.shadowRoot?.querySelector('[data-testid="live-openui-surface-bridge"]')).toBeNull();
    document.removeEventListener('openui-telemetry', onTelemetry);
    document.removeEventListener('openui-to-assistant', onAssistant);
  });

  it('h14-6b: Web Component supports Light DOM mode (shadowDom: false) and reflects streaming attribute', async () => {
    const tag = registerOpenUISurfaceCustomElement({
      tagName: 'svadmin-openui-surface-light-test',
      shadowDom: false,
      defaultCatalog: catalog,
      defaultPolicy: TEST_POLICY,
    });
    const el = document.createElement(tag) as HTMLElement & { streaming: boolean };
    el.setAttribute('dsl', 'root = Callout("Light Card", "Body", "info")');
    el.setAttribute('streaming', 'true');
    document.body.appendChild(el);
    await settle();
    expect(el.shadowRoot).toBeNull();
    expect(el.querySelector('[data-testid="live-openui-surface-bridge"]')).toBeTruthy();
    expect(el.querySelector('[data-streaming="true"]')).toBeTruthy();
    expect(el.textContent).toContain('Light Card');
    el.streaming = false;
    await settle();
    expect(el.querySelector('[data-streaming="false"]')).toBeTruthy();
    el.remove();
    await settle();
    expect(el.querySelector('[data-testid="live-openui-surface-bridge"]')).toBeNull();
  });
});
