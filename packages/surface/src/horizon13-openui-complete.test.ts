import { describe, expect, it } from 'vitest';
import {
  parseOpenUIExpressionAst,
  evaluateOpenUIExpressionAst,
  evaluateCompoundVisibilityCondition,
  evaluateOpenUIValue,
  compileTernaryConditionToVisibility,
  normalizeArbitraryRootOpenUIProgram,
  parseOpenUIArbitraryProgram,
  expandOpenUIEachWidgetSubtrees,
  validateOpenUIFieldRules,
  validateOpenUIFormValues,
  validateAndShapeScopedSurfaceForm,
  serializeOpenUILiveContext,
  hydrateOpenUILiveContext,
  buildToAssistantActionPayload,
  handleOpenUIChannelActionCallback,
  compileOpenUIToEmailHtml,
  compileOpenUIToA2UIMessages,
  parseA2UIMessagesToOpenUI,
  translateA2UIUserActionToOpenUI,
  buildOpenUIV1Message,
  parseOpenUIV1Message,
  parseReactiveOpenUISurface,
  createOpenUIActionInvocation,
} from './openui.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import { SURFACE_SCHEMA_VERSION, type SurfacePolicy, type SurfaceSpec } from './types.js';

const catalog = createRichSurfaceDefinitions();
const policy: SurfacePolicy = {
  resources: {
    orders: { readFields: ['title', 'subtitle', 'amount', 'id'], filterFields: ['title'], maxPageSize: 50 },
    metrics: { readFields: ['title', 'body', 'value'], maxPageSize: 20 },
  },
};

describe('Horizon-13 Wave 3 (h13-7..h13-9): complete OpenUI 1.0 implementation', () => {
  it('1. parses and evaluates recursive-descent expression AST literals, arrays, objects, params and data paths', () => {
    const ast = parseOpenUIExpressionAst('{"region": $region, "items": [row.amount, 12.5, true, false, null]}');
    expect(ast.kind).toBe('object');
    const result = evaluateOpenUIExpressionAst(ast, {
      params: { region: 'APAC' },
      data: { row: { amount: 42 } },
    });
    expect(result).toEqual({ region: 'APAC', items: [42, 12.5, true, false, null] });
  });

  it('2. evaluates unary, arithmetic, comparison, nullish and nested ternary expressions with zero eval', () => {
    const ctx = { params: { n: 4 }, data: { row: { amount: 10 } } };
    expect(evaluateOpenUIExpressionAst('-row.amount + 3 * 2', ctx)).toBe(-4);
    expect(evaluateOpenUIExpressionAst('10 / 4 + 7 % 4', ctx)).toBe(5.5);
    expect(evaluateOpenUIExpressionAst('"A" + "B"', ctx)).toBe('AB');
    expect(evaluateOpenUIExpressionAst('$n > 2 ? ($n > 3 ? "big" : "mid") : "small"', ctx)).toBe('big');
    expect(evaluateOpenUIExpressionAst('null ?? "fallback"', ctx)).toBe('fallback');
    expect(evaluateOpenUIExpressionAst('!false && (3 >= 2)', ctx)).toBe(true);
  });

  it('3. late-binds computed functions into AST evaluation and compound boolean conditions', () => {
    const ctx = {
      params: { role: 'admin', region: 'APAC' },
      data: { rows: [{ amount: 10 }, { amount: 30 }] },
      functionRegistry: undefined,
    };
    expect(evaluateOpenUIExpressionAst('@Count(rows) * 2', ctx)).toBe(4);
    expect(evaluateOpenUIExpressionAst('@Sum(rows, "amount") > 35', ctx)).toBe(true);
    expect(
      evaluateCompoundVisibilityCondition('$role == "admin" && @Count(rows) > 0', ctx),
    ).toBe(true);
    expect(
      evaluateCompoundVisibilityCondition('$role == "guest" || @Count(rows) > 5', ctx),
    ).toBe(false);
  });

  it('4. compiles compound conditions into visibility pairs and evaluates nested prop ternaries via evaluateOpenUIValue', () => {
    const pair = compileTernaryConditionToVisibility('$role == "admin" && @Count(rows) > 0');
    expect(pair?.truthy.expression).toBe('$role == "admin" && @Count(rows) > 0');
    expect(pair?.falsy.expression).toContain('!(');
    expect(pair?.truthy.operator).toBe('truthy');
    const nested = '$amount >= 1000 ? ($vip ? "VIP High" : "High") : "Standard"';
    expect(
      evaluateOpenUIValue(nested, { params: { amount: 1500, vip: true }, data: {} }),
    ).toBe('VIP High');
    expect(
      evaluateOpenUIValue(nested, { params: { amount: 10, vip: true }, data: {} }),
    ).toBe('Standard');
  });

  it('5. normalizes arbitrary root widget constructor into a synthetic Surface envelope', () => {
    const program = 'root = Callout("Revenue", "Up 18%", "info")';
    const normalized = normalizeArbitraryRootOpenUIProgram(program, { catalog });
    expect(normalized).toContain('root = Surface(');
    expect(normalized).toContain('__root_widget = Callout(');
    const parsed = parseOpenUIArbitraryProgram(program, { catalog, policy });
    expect(parsed.spec?.title).toBe('Revenue');
    expect(parsed.spec?.widgets).toHaveLength(1);
    expect(parsed.spec?.widgets[0]?.type).toBe('callout');
    expect(parsed.spec?.widgets[0]?.props).toMatchObject({
      title: 'Revenue',
      body: 'Up 18%',
      tone: 'info',
    });
  });

  it('6. arbitrary root discovers Sources, Query, $params and referenced child widgets including forward refs', () => {
    const program = [
      '$region = "APAC"',
      's1 = Source({"id":"s1","type":"resource-list","resource":"metrics","pageSize":10})',
      'root = TabsContainer("tabs_1", [{"key":"t1","label":"Overview","widgetIds":[w_child]}], "Workspace", "t1")',
      'w_child = Callout("c1", {"title":"Hello", "body":"World"})',
    ].join('\n');
    const normalized = normalizeArbitraryRootOpenUIProgram(program, { catalog });
    expect(normalized).toContain('[s1]');
    expect(normalized).toContain('$region = "APAC"');
    expect(normalized).toContain('w_child');
    const parsed = parseOpenUIArbitraryProgram(program, { catalog, policy });
    expect(parsed.spec?.widgets.some((w) => w.type === 'callout')).toBe(true);
    expect(parsed.paramBindings.params.some((p) => p.name === 'region')).toBe(true);
    expect(parsed.spec?.dataSources.some((s) => s.id === 's1')).toBe(true);
  });

  it('7. keeps existing root = Surface program byte-for-byte compatible', () => {
    const program = 'root = Surface("s","T",[],[c1])\nc1 = Callout("c1", {"title":"X","body":"Y"})';
    expect(normalizeArbitraryRootOpenUIProgram(program, { catalog })).toBe(program);
    const parsed = parseOpenUIArbitraryProgram(program, { catalog, policy });
    expect(parsed.spec?.surfaceId).toBe('s');
  });

  it('8. supports partial arbitrary-root streaming then completes on final pass', () => {
    const full = 'root = Callout("Revenue", "Up 18%", "info")';
    const partial = parseOpenUIArbitraryProgram(full.slice(0, 20), { catalog, policy, final: false });
    expect(partial.complete).toBe(false);
    const done = parseOpenUIArbitraryProgram(full, { catalog, policy, final: true });
    expect(done.complete).toBe(true);
    expect(done.spec?.widgets[0]?.type).toBe('callout');
  });

  it('9. isolates broken lines without poisoning neighboring valid statements', () => {
    const program = [
      'root = Callout("Revenue", "Up 18%", "info")',
      'broken = Callout("unterminated',
      'w_ok = Callout("ok", {"title":"Still here", "body":"Valid"})',
    ].join('\n');
    const parsed = parseOpenUIArbitraryProgram(program, { catalog, policy });
    expect(parsed.spec?.widgets.some((w) => w.props['title'] === 'Revenue')).toBe(true);
    expect(parsed.spec?.widgets.some((w) => w.props['title'] === 'Still here')).toBe(true);
  });

  it('10. expands @Each dynamic widget subtrees with scoped item and itemIndex values', () => {
    const program = 'list = @Each(orders, "item", Callout("row", item.title, item.subtitle, "info"))';
    const expanded = expandOpenUIEachWidgetSubtrees(
      program,
      { orders: [{ title: 'Alpha', subtitle: 'First' }, { title: 'Bravo', subtitle: 'Second' }] },
      {},
      { catalog },
    );
    expect(expanded).toHaveLength(2);
    expect(expanded.map((w) => w.id)).toEqual(['row__each_0', 'row__each_1']);
    expect(expanded[0]?.props).toMatchObject({ title: 'Alpha', body: 'First' });
    expect(expanded[1]?.props).toMatchObject({ title: 'Bravo', body: 'Second' });
  });

  it('11. expands scoped @Run/@Set/@ToAssistant action arguments referencing item.* and itemIndex', () => {
    const program =
      'list = @Each(orders, "item", Callout("row", {"title": item.title, "onAction": @Run("updateOrder", {"id": item.id, "idx": itemIndex}), "assistant": @ToAssistant("Inspect " + item.title, {"idx": itemIndex})}))';
    const expanded = expandOpenUIEachWidgetSubtrees(
      program,
      { orders: [{ id: 'ORD-1', title: 'Alpha' }, { id: 'ORD-2', title: 'Bravo' }] },
      {},
      { catalog },
    );
    expect(expanded).toHaveLength(2);
    const props0 = expanded[0]?.props as Record<string, Record<string, unknown>>;
    expect(props0['onAction']).toMatchObject({ action: '@Run', args: ['updateOrder', { id: 'ORD-1', idx: 0 }] });
    expect(props0['assistant']).toMatchObject({ action: '@ToAssistant' });
    expect((props0['assistant']?.['args'] as unknown[])[0]).toBe('Inspect Alpha');
  });

  it('12. validates all 9 official OpenUI 1.0 declarative field rules', () => {
    expect(validateOpenUIFieldRules('', { required: true }).ok).toBe(false);
    expect(validateOpenUIFieldRules('bad-email', { email: true }).error).toMatch(/email/i);
    expect(validateOpenUIFieldRules('notaurl', { url: true }).error).toMatch(/url/i);
    expect(validateOpenUIFieldRules('12abc', { numeric: true }).ok).toBe(false);
    expect(validateOpenUIFieldRules('ab', { minLength: 3 }).error).toBe('Min length 3');
    expect(validateOpenUIFieldRules('abcdef', { maxLength: 4 }).error).toBe('Max length 4');
    expect(validateOpenUIFieldRules(5, { min: 10 }).error).toBe('Min 10');
    expect(validateOpenUIFieldRules(50, { max: 20 }).error).toBe('Max 20');
    expect(validateOpenUIFieldRules('abc', { pattern: '^[0-9]+$' }).error).toBe('Invalid format');
    expect(validateOpenUIFieldRules('ok@example.com', { required: true, email: true }).ok).toBe(true);
    expect(validateOpenUIFieldRules('https://example.com/a', { url: true }).ok).toBe(true);
    expect(validateOpenUIFieldRules('42.5', { numeric: true }).ok).toBe(true);
  });

  it('13. validates whole form values and blocks invalid submit with clear field messages', () => {
    const fields = [
      { name: 'email', label: 'Email', rules: { required: true, email: true } },
      { name: 'website', label: 'Website', url: true },
      { name: 'age', label: 'Age', numeric: true, min: 18, max: 120 },
      { name: 'code', label: 'Code', minLength: 2, maxLength: 6, pattern: '^[A-Z0-9]+$' },
    ];
    const bad = validateOpenUIFormValues({ email: 'nope', website: 'ftp://x', age: 12, code: 'a' }, fields);
    expect(bad.ok).toBe(false);
    expect(Object.keys(bad.errors).sort()).toEqual(['age', 'code', 'email', 'website']);
    expect(bad.messages.join(' ')).toMatch(/email/i);
    const good = validateOpenUIFormValues(fields, {
      email: 'a@b.co',
      website: 'https://a.example',
      age: 30,
      code: 'AB12',
    });
    expect(good.ok).toBe(true);
  });

  it('14. integrates new rules into scoped form validation while preserving existing error strings', () => {
    const fail = validateAndShapeScopedSurfaceForm({
      widgetId: 'formA',
      fields: [
        { name: 'taxId', label: 'Tax ID', kind: 'text', required: true },
        { name: 'contact', label: 'Contact', kind: 'text', email: true },
      ],
      candidateState: { taxId: '', contact: 'bad' },
    });
    expect(fail.ok).toBe(false);
    expect(fail.fieldErrors['taxId']).toBe('Required');
    expect(fail.fieldErrors['contact']).toMatch(/email/i);
    const withLength = validateAndShapeScopedSurfaceForm({
      widgetId: 'formB',
      fields: [{ name: 'code', label: 'Code', kind: 'text', minLength: 4, maxLength: 6 }],
      candidateState: { code: 'ab' },
    });
    expect(withLength.ok).toBe(false);
    expect(withLength.fieldErrors['code']).toBe('Min length 4');
  });

  it('15. round-trips live context (formValues, stateParams, dirtyFields) through the OpenUI 1.0 envelope', () => {
    const serialized = serializeOpenUILiveContext({
      surfaceId: 'ops',
      formValues: { notes: 'urgent', amount: 120.5 },
      stateParams: { region: 'EMEA', vip: true },
      dirtyFields: ['notes', 'region'],
      revision: 3,
    });
    const stored = buildOpenUIV1Message({
      content: 'Updated live surface.',
      dsl: 'root = Surface("ops", "Ops", [], [c1])\nc1 = Callout("c1", "Title", "Body")',
      context: serialized,
    });
    expect(stored).toContain(']]>openui:context');
    const parsed = parseOpenUIV1Message(stored);
    expect(parsed.context?.formValues).toEqual({ notes: 'urgent', amount: 120.5 });
    expect(parsed.context?.stateParams).toEqual({ region: 'EMEA', vip: true });
    expect(parsed.context?.dirtyFields).toEqual(['notes', 'region']);
    const hydrated = hydrateOpenUILiveContext(parsed.context);
    expect(hydrated).toMatchObject({
      surfaceId: 'ops',
      formValues: { notes: 'urgent', amount: 120.5 },
      stateParams: { region: 'EMEA', vip: true },
      dirtyFields: ['notes', 'region'],
    });
    expect(hydrateOpenUILiveContext(stored).stateParams['region']).toBe('EMEA');
  });

  it('16. builds @ToAssistant / continue_conversation payload auto-attaching live context', () => {
    const invocation = createOpenUIActionInvocation('@ToAssistant', ['Summarize this form', { view: 'ops' }]);
    const payload = buildToAssistantActionPayload(invocation, {
      formValues: { notes: 'call me' },
      stateParams: { region: 'APAC' },
      dirtyFields: ['notes'],
    });
    expect(payload.prompt).toBe('Summarize this form');
    expect(payload.type).toBe('continue_conversation');
    expect(payload.continue_conversation).toBe(true);
    expect(payload.context.formValues).toEqual({ notes: 'call me' });
    expect(payload.context.stateParams).toEqual({ region: 'APAC' });
    expect(payload.context.extra).toEqual({ view: 'ops' });
    const fromPrompt = buildToAssistantActionPayload({
      prompt: 'Follow up',
      liveContext: { stateParams: { tab: 'billing' } },
    });
    expect(fromPrompt.context.stateParams).toEqual({ tab: 'billing' });
  });

  const channelProgram = [
    'root = Surface("int_ops", "Interactive Ops", [], [c1])',
    'c1 = Callout("c1", {"title": "Review", "body": "Pending approval", "tone": "info"})',
  ].join('\n');

  it('17. handles Lark Card V2 action callback, executes chain and patches card in place', async () => {
    const session = { program: channelProgram, catalog, policy, stateParams: { region: 'APAC' } };
    const result = await handleOpenUIChannelActionCallback(
      {
        platform: 'lark',
        payload: {
          action: {
            value: {
              steps: [
                { action: '@Set', args: ['$region', 'EMEA'] },
                { action: '@Run', args: ['refresh_orders', { region: '$region' }] },
              ],
            },
          },
        },
      },
      session,
      { knownSourceIds: new Set(['refresh_orders']) },
    );
    expect(result.platform).toBe('lark');
    expect(result.ok).toBe(true);
    expect(result.context.stateParams).toEqual({ region: 'EMEA' });
    expect(result.context.dirtyFields).toContain('region');
    expect(result.execution.invalidatedSourceIds).toContain('refresh_orders');
    expect(result.updateMode).toBe('in_place');
    expect((result.patchPayload as Record<string, unknown>)['schema']).toBe('2.0');
    expect(session.stateParams).toEqual({ region: 'EMEA' });
  });

  it('18. handles DingTalk Interactive Card action callbacks with in-place patch payload', async () => {
    const session: { spec: SurfaceSpec; stateParams: Record<string, string> } = {
      spec: parseReactiveOpenUISurface(channelProgram, { catalog, policy }).spec,
      stateParams: { region: 'APAC' },
    };
    const result = await handleOpenUIChannelActionCallback(
      {
        platform: 'dingtalk',
        payload: { action: { __openuiAction: true, action: '@Set', args: ['$region', 'CN'] } },
      },
      session,
    );
    expect(result.platform).toBe('dingtalk');
    expect(result.context.stateParams['region']).toBe('CN');
    expect(result.updateMode).toBe('in_place');
    expect((result.patchPayload as Record<string, unknown>)['msgtype']).toBe('actionCard');
  });

  it('19. handles WeCom Template Card action callbacks with in-place patch payload', async () => {
    const session = { program: channelProgram, catalog, policy, stateParams: { region: 'APAC' } };
    const result = await handleOpenUIChannelActionCallback(
      {
        platform: 'wecom',
        payload: { EventKey: 'approve', value: { steps: [{ action: '@Set', args: ['$approved', true] }] } },
      },
      session,
    );
    expect(result.platform).toBe('wecom');
    expect(result.context.stateParams['approved']).toBe(true);
    expect(result.updateMode).toBe('in_place');
    const payload = result.patchPayload as Record<string, unknown>;
    expect(payload['msgtype']).toBe('template_card');
    expect((payload['template_card'] as Record<string, unknown>)['main_title']).toBeTruthy();
  });

  it('20. handles Slack Block Kit and Teams Adaptive Card callbacks', async () => {
    const session = { program: channelProgram, catalog, policy };
    const slack = await handleOpenUIChannelActionCallback(
      {
        platform: 'slack',
        payload: {
          type: 'block_actions',
          actions: [{ action_id: 'approve', value: JSON.stringify({ steps: [{ action: '@Set', args: ['$status', 'approved'] }] }) }],
        },
      },
      session,
    );
    expect(slack.platform).toBe('slack');
    expect(slack.context.stateParams['status']).toBe('approved');
    expect(Array.isArray((slack.patchPayload as Record<string, unknown>)['blocks'])).toBe(true);
    const teams = await handleOpenUIChannelActionCallback(
      {
        platform: 'teams',
        payload: { type: 'invoke', value: { action: '@Set', args: ['$status', 'rejected'] } },
      },
      { program: channelProgram, catalog, policy },
    );
    expect(teams.platform).toBe('teams');
    expect(teams.context.stateParams['status']).toBe('rejected');
    expect((teams.patchPayload as Record<string, unknown>)['type']).toBe('AdaptiveCard');
  });

  it('21. compiles OpenUI into responsive table-based Email HTML with zero script/on* and strict URL sanitization', () => {
    const malicious = [
      'root = Surface("mail", "Q2 <script>alert(1)</script> Report", [], [c1])',
      'c1 = Callout("c1", {"title": "Alert <img src=x onerror=alert(1)>", "body": "Body text", "tone": "warning"})',
    ].join('\n');
    const compiled = compileOpenUIToEmailHtml(malicious, {
      catalog,
      policy,
      subtitle: 'Executive summary',
      dashboardUrl: 'javascript:alert(1)',
      actions: [
        { id: 'bad', label: 'Bad', url: 'javascript:alert(2)' },
        { id: 'good', label: 'Good', url: 'https://example.com/report' },
      ],
    });
    expect(compiled.html).toContain('<!DOCTYPE html>');
    expect(compiled.html).toContain('<table');
    expect(compiled.html).toContain('style="');
    expect(compiled.html).not.toMatch(/<script/iu);
    expect(compiled.html).not.toMatch(/\son[a-z]+\s*=/iu);
    expect(compiled.html).not.toContain('javascript:');
    expect(compiled.html).toContain('https://example.com/report');
    expect(compiled.html).toContain('rel="noopener noreferrer"');
    expect(compiled.textBody).toContain('Alert');
    expect(compiled.textBody).not.toContain('<script>');
    expect(compiled.subject).toContain('Q2');
  });

  it('22. compiles email from SurfaceSpec and includes metrics, callouts and tables', () => {
    const spec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'report',
      title: 'Weekly Report',
      layout: { type: 'grid', columns: 12 },
      dataSources: [],
      widgets: [
        { id: 'm1', type: 'metric', props: { label: 'ARR', value: '$4.2M', format: 'number' } },
        { id: 'c1', type: 'callout', props: { title: 'Notice', body: 'All good', tone: 'success' } },
      ],
    };
    const compiled = compileOpenUIToEmailHtml(spec, { dashboardUrl: 'https://console.example.com' });
    expect(compiled.html).toContain('Weekly Report');
    expect(compiled.html).toContain('$4.2M');
    expect(compiled.html).toContain('All good');
    expect(compiled.textBody).toContain('ARR: $4.2M');
    expect(compiled.textBody).toContain('Open Dashboard: https://console.example.com/');
  });

  it('23. compiles OpenUI to A2UI v1.0 messages and parses them back into OpenUI Lang', () => {
    const program = [
      'root = Surface("a2", "A2UI Bridge", [s1], [w1])',
      '$region = "APAC"',
      's1 = Source({"id":"s1","type":"resource-list","resource":"metrics","pageSize":10})',
      'w1 = Callout("c1", {"title":"Hello", "body":"World"})',
    ].join('\n');
    const messages = compileOpenUIToA2UIMessages(program, { catalog, policy });
    expect(messages.map((m) => m.type)).toEqual(['createSurface', 'updateComponents', 'updateDataModel']);
    expect(messages.every((m) => m.version === '1.0')).toBe(true);
    const rebuilt = parseA2UIMessagesToOpenUI(messages);
    expect(rebuilt).toContain('root = Surface("a2"');
    expect(rebuilt).toContain('Source(');
    expect(rebuilt).toContain('$region = "APAC"');
    expect(rebuilt).toContain('Callout(');
    const reparsed = parseReactiveOpenUISurface(rebuilt, { catalog, policy });
    expect(reparsed.spec.surfaceId).toBe('a2');
    expect(reparsed.spec.widgets[0]?.type).toBe('callout');
    expect(reparsed.spec.widgets[0]?.props).toMatchObject({ title: 'Hello', body: 'World' });
  });

  it('24. supports A2UI updateDataModel incremental operations and deleteSurface', () => {
    const base = compileOpenUIToA2UIMessages(
      'root = Surface("a3", "T", [], [c1])\nc1 = Callout("c1", "A", "B")',
      { catalog, policy },
    );
    const updated = parseA2UIMessagesToOpenUI([
      ...base,
      {
        version: '1.0',
        type: 'updateDataModel',
        surfaceId: 'a3',
        operations: [{ op: 'replace', path: '/params/region', value: 'EMEA' }],
      },
      {
        version: '1.0',
        type: 'updateComponents',
        surfaceId: 'a3',
        operations: [{ op: 'replace', path: '/components/c1', value: { id: 'c1', component: 'callout', props: { title: 'Updated', body: 'Now' } } }],
      },
    ]);
    expect(updated).toContain('$region = "EMEA"');
    expect(updated).toContain('Updated');
    const deleted = parseA2UIMessagesToOpenUI([
      ...base,
      { version: '1.0', type: 'deleteSurface', surfaceId: 'a3' },
    ]);
    expect(deleted).toBe('');
  });

  it('25. translates A2UI userAction into OpenUI @Run/@Set/@ToAssistant actions', () => {
    const runAction = translateA2UIUserActionToOpenUI({
      version: '1.0',
      type: 'userAction',
      surfaceId: 'a2',
      widgetId: 'c1',
      actionName: 'approve',
      context: { id: 'ORD-1' },
    });
    expect(runAction.action).toBe('@Run');
    expect(runAction.invocation.args).toEqual(['approve', { id: 'ORD-1', widgetId: 'c1' }]);
    expect(runAction.openuiAction).toContain('@Run("approve"');
    const setAction = translateA2UIUserActionToOpenUI({
      version: '1.0',
      type: 'userAction',
      surfaceId: 'a2',
      actionName: '@Set',
      context: { param: 'region', value: 'EMEA' },
    });
    expect(setAction.action).toBe('@Set');
    expect(setAction.invocation.args).toEqual(['$region', 'EMEA']);
    const assistant = translateA2UIUserActionToOpenUI({
      version: '1.0',
      type: 'userAction',
      surfaceId: 'a2',
      actionName: 'continue_conversation',
      context: { prompt: 'Continue please' },
    });
    expect(assistant.action).toBe('@ToAssistant');
    expect(assistant.invocation.args[0]).toBe('Continue please');
  });

  it('26. exports pure AST and hydration helpers from lang-core surface entry', async () => {
    const core = await import('./openui-lang-core.js');
    expect(typeof core.parseOpenUIExpressionAst).toBe('function');
    expect(typeof core.evaluateCompoundVisibilityCondition).toBe('function');
    expect(typeof core.serializeOpenUILiveContext).toBe('function');
    expect(typeof core.hydrateOpenUILiveContext).toBe('function');
    expect(typeof core.buildToAssistantActionPayload).toBe('function');
    expect(typeof (core as Record<string, unknown>)['normalizeArbitraryRootOpenUIProgram']).toBe('undefined');
    expect(typeof core.validateOpenUIFieldRules).toBe('function');
  });

  it('27. rejects forbidden keys and pathological AST nesting safely', () => {
    expect(() => parseOpenUIExpressionAst('{"__proto__": 1}')).toThrow();
    expect(() => parseOpenUIExpressionAst('row.__proto__.x')).toThrow();
    const deep = `${'('.repeat(40)}1${')'.repeat(40)}`;
    expect(() => parseOpenUIExpressionAst(deep)).toThrow();
    expect(evaluateOpenUIExpressionAst('$missing ?? "safe"', { params: {} })).toBe('safe');
  });
});
