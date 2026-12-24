import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createChartsSurfaceCatalog } from './charts.js';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_WEBHOOK_QUEUE_COMPLIANCE_STDLIB_FUNCTIONS,
  computeComplianceControlSummary,
  computeQueueBacklogSummary,
  computeSecretRotationSummary,
  computeWebhookDeliverySummary,
  cumSumOpenUI,
  daysUntilOpenUI,
  drainEtaMinutesOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupMaxOpenUI,
  groupMinOpenUI,
  httpStatusClassOpenUI,
  isExpiredOpenUI,
  maskSecretOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import { createSvarSurfaceCatalog } from './svar-catalog.js';
import type { SurfacePolicy } from './types.js';
import { createInteractiveSurfaceDefinitions } from './workflows/catalog.js';
import { Type } from 'typebox';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-33 Lane 2: Zero-<style> compileSurfaceToSvelte Codegen, 95 Rich / 107 Total OpenUI Widgets & 133-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on WebhookSecretQueueComplianceSurfaceWidget and compileSurfaceToSvelte output', () => {
    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/WebhookSecretQueueComplianceSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(95);
    const svarChartsCatalog = createSvarSurfaceCatalog(
      createChartsSurfaceCatalog(createRichSurfaceCatalog()),
    );
    expect(svarChartsCatalog.widgets.length).toBeGreaterThanOrEqual(106);
    const fullInteractiveDefs = createInteractiveSurfaceDefinitions(
      [
        {
          id: 'secrets.rotate',
          version: 'v1',
          label: 'Rotate Secret',
          approval: 'confirm',
          inputSchema: Type.Object(
            {
              secretId: Type.String({ minLength: 1, maxLength: 64 }),
            },
            { additionalProperties: false },
          ),
        },
      ],
      svarChartsCatalog,
    );
    expect(fullInteractiveDefs.widgets.length).toBeGreaterThanOrEqual(107);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h33_sre_security_cockpit',
        title: 'SRE & Compliance Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'wh_tbl',
            type: 'webhook-delivery-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'Webhook Deliveries',
              deliveries: [
                {
                  id: 'd1',
                  eventType: 'order.paid',
                  endpoint: '/hooks/v2/pay',
                  statusCode: 200,
                  attempts: 1,
                },
              ],
            },
          },
          {
            id: 'sec_card',
            type: 'secret-rotation-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Secret Rotation',
              secrets: [
                {
                  id: 's1',
                  name: 'JWT Primary',
                  ageDays: 94,
                  maxAgeDays: 90,
                  status: 'overdue',
                },
              ],
            },
          },
          {
            id: 'q_card',
            type: 'queue-backlog-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Broker Queues',
              queues: [
                {
                  id: 'q1',
                  queueName: 'billing.events',
                  lagCount: 1200,
                  publishRatePerSec: 20,
                  consumeRatePerSec: 40,
                },
              ],
            },
          },
          {
            id: 'comp_tbl',
            type: 'compliance-control-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'SOC2 Controls',
              controls: [
                {
                  controlId: 'CC6.1',
                  title: 'RBAC Enforcement',
                  framework: 'SOC2',
                  status: 'passing',
                },
              ],
            },
          },
        ],
      },
      {
        componentName: 'SreComplianceCockpit',
        paramBindings: {
          params: [
            {
              name: 'env',
              kind: 'enum',
              label: 'Env',
              defaultValue: 'prod',
              options: ['prod', 'stage'],
            },
          ],
        },
      },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('grid grid-cols-12 gap-4');
    expect(compiled.svelteCode).toContain('md:col-span-6');
    expect(compiled.svelteCode).toContain('data-surface-widget="webhook-delivery-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="secret-rotation-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="queue-backlog-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="compliance-control-table"');
  });

  it('computes accurate pure summaries and renders all 4 interactive Horizon-33 OpenUI widgets with $param / actionParam events and consumer channels', async () => {
    expect(
      computeWebhookDeliverySummary([
        {
          id: 'w1',
          eventType: 'a',
          endpoint: '/a',
          statusCode: 200,
          attempts: 1,
          signatureState: 'verified',
          latencyMs: 35,
        },
        {
          id: 'w2',
          eventType: 'b',
          endpoint: '/b',
          statusCode: 502,
          attempts: 3,
          signatureState: 'failed',
          latencyMs: 920,
        },
      ]),
    ).toEqual({
      totalDeliveries: 2,
      successCount: 1,
      failedCount: 1,
      retryingCount: 1,
      signatureFailureCount: 1,
      maxLatencyMs: 920,
    });

    expect(
      computeSecretRotationSummary([
        { id: 's1', name: 'K1', ageDays: 20, maxAgeDays: 90, status: 'healthy' },
        { id: 's2', name: 'K2', ageDays: 82, maxAgeDays: 90, status: 'expiring-soon' },
        { id: 's3', name: 'K3', ageDays: 105, maxAgeDays: 90, status: 'overdue' },
      ]),
    ).toEqual({
      totalSecrets: 3,
      healthyCount: 1,
      expiringSoonCount: 1,
      overdueCount: 1,
      revokedCount: 0,
      maxAgeDays: 105,
    });

    expect(
      computeQueueBacklogSummary([
        {
          id: 'q1',
          queueName: 'q.ok',
          lagCount: 1800,
          dlqCount: 2,
          publishRatePerSec: 10,
          consumeRatePerSec: 25,
        },
        {
          id: 'q2',
          queueName: 'q.grow',
          lagCount: 500,
          dlqCount: 5,
          publishRatePerSec: 30,
          consumeRatePerSec: 20,
        },
      ]),
    ).toEqual({
      totalQueues: 2,
      totalLag: 2300,
      totalDlq: 7,
      growingQueueIds: ['q2'],
      maxDrainEtaMinutes: 2,
    });

    expect(
      computeComplianceControlSummary([
        { controlId: 'C1', title: 'MFA', framework: 'SOC2', status: 'passing' },
        { controlId: 'C2', title: 'KMS', framework: 'SOC2', status: 'drifting' },
        { controlId: 'C3', title: 'Legacy', framework: 'ISO27001', status: 'waived' },
      ]),
    ).toEqual({
      totalControls: 3,
      passingCount: 1,
      driftingCount: 1,
      failingCount: 0,
      waivedCount: 1,
      compliancePercent: 50,
    });

    for (const wt of [
      'webhook-delivery-table',
      'secret-rotation-card',
      'queue-backlog-card',
      'compliance-control-table',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedDelivery = ""',
      '$rotateAction = ""',
      '$selectedQueue = ""',
      '$selectedControl = ""',
      'wh = WebhookDeliveryTable("wh1", {"title":"Webhooks","param":"$selectedDelivery","deliveries":[{"id":"wh-1","eventType":"invoice.paid","endpoint":"/hooks/pay","statusCode":200,"attempts":1,"signatureState":"verified","latencyMs":40},{"id":"wh-2","eventType":"user.sync","endpoint":"/hooks/crm","statusCode":500,"attempts":3,"signatureState":"failed","latencyMs":610}]})',
      'sec = SecretRotationCard("sec1", {"title":"Secrets","actionLabel":"Rotate Now","actionParam":"$rotateAction","secrets":[{"id":"sec-1","name":"Signing Key","vault":"kms","ageDays":95,"maxAgeDays":90,"status":"overdue"}]})',
      'qb = QueueBacklogCard("qb1", {"title":"Queues","param":"$selectedQueue","queues":[{"id":"q-1","queueName":"orders.v2","lagCount":600,"dlqCount":3,"publishRatePerSec":10,"consumeRatePerSec":20}]})',
      'cc = ComplianceControlTable("cc1", {"title":"Controls","param":"$selectedControl","controls":[{"controlId":"CC6.1","title":"RBAC","framework":"SOC2","status":"passing","automatedChecks":12}]})',
      'Stack("h33_live", [wh, sec, qb, cc], "Horizon 33 Surface", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-webhook-row-wh1-wh-2'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedDelivery: 'wh-2' }),
    );

    await fireEvent.click(view.getByTestId('surface-secret-rotate-action-sec1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ rotateAction: 'rotate_overdue' }),
    );

    await fireEvent.click(view.getByTestId('surface-queue-row-qb1-q-1'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedQueue: 'q-1' }));

    await fireEvent.click(view.getByTestId('surface-compliance-row-cc1-CC6.1'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedControl: 'CC6.1' }),
    );

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('invoice.paid');
    expect(telegram.text).toContain('Signing Key');
    expect(whatsapp.interactive.body.text).toContain('orders.v2');
  });

  it('registers all 133 built-in extended zero-eval stdlib functions and evaluates Horizon-33 @DrainEtaMinutes..@CumSum safely', () => {
    expect(BUILTIN_WEBHOOK_QUEUE_COMPLIANCE_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(133);

    const guide = generateOpenUIAgentGuide();
    for (const fnName of [
      'WebhookDeliveryTable',
      'SecretRotationCard',
      'QueueBacklogCard',
      'ComplianceControlTable',
      '@DrainEtaMinutes',
      '@DaysUntil',
      '@IsExpired',
      '@HttpStatusClass',
      '@MaskSecret',
      '@GroupMax',
      '@GroupMin',
      '@CumSum',
    ]) {
      expect(guide.markdown).toContain(fnName);
    }

    expect(drainEtaMinutesOpenUI(3600, 30, 10, 1)).toBe(3);
    expect(drainEtaMinutesOpenUI(500, 10, 15)).toBe(-1);
    expect(drainEtaMinutesOpenUI(0, 10, 15)).toBe(0);

    expect(daysUntilOpenUI('2026-12-31T00:00:00Z', '2026-12-24T00:00:00Z')).toBe(7);
    expect(isExpiredOpenUI('2026-12-20T00:00:00Z', '2026-12-24T00:00:00Z')).toBe(true);
    expect(isExpiredOpenUI('2026-12-30T00:00:00Z', '2026-12-24T00:00:00Z')).toBe(false);

    expect(httpStatusClassOpenUI(201)).toBe('success');
    expect(httpStatusClassOpenUI(429)).toBe('client-error');
    expect(httpStatusClassOpenUI(503)).toBe('server-error');

    expect(maskSecretOpenUI('sk_live_9876543210abcdef', 7)).toBe('sk_live••••••••');
    expect(maskSecretOpenUI('short', 4)).toBe('••••••••');

    const rows = [
      { region: 'apac', latency: 42 },
      { region: 'apac', latency: 118 },
      { region: 'eu', latency: 65 },
      { region: 'eu', latency: 29 },
    ];
    expect(groupMaxOpenUI(rows, 'region', 'latency')).toEqual({ apac: 118, eu: 65 });
    expect(groupMinOpenUI(rows, 'region', 'latency')).toEqual({ apac: 42, eu: 29 });
    expect(groupMaxOpenUI(rows, '__proto__', 'latency')).toEqual({});
    expect(cumSumOpenUI(rows, 'latency')).toEqual([42, 160, 225, 254]);

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@DrainEtaMinutes', [3600, 30, 10, 1], ctx)).toBe(3);
    expect(
      evaluateOpenUIComputed(
        '@DaysUntil',
        ['2026-12-31T00:00:00Z', '2026-12-24T00:00:00Z'],
        ctx,
      ),
    ).toBe(7);
    expect(
      evaluateOpenUIComputed(
        '@IsExpired',
        ['2026-12-20T00:00:00Z', '2026-12-24T00:00:00Z'],
        ctx,
      ),
    ).toBe(true);
    expect(evaluateOpenUIComputed('@HttpStatusClass', [503], ctx)).toBe('server-error');
    expect(evaluateOpenUIComputed('@MaskSecret', ['sk_live_9876543210abcdef', 7], ctx)).toBe(
      'sk_live••••••••',
    );
    expect(evaluateOpenUIComputed('@GroupMax', ['rows', 'region', 'latency'], ctx)).toEqual({
      apac: 118,
      eu: 65,
    });
    expect(evaluateOpenUIComputed('@GroupMin', ['rows', 'region', 'latency'], ctx)).toEqual({
      apac: 42,
      eu: 29,
    });
    expect(evaluateOpenUIComputed('@CumSum', ['rows', 'latency'], ctx)).toEqual([
      42, 160, 225, 254,
    ]);
  });
});
