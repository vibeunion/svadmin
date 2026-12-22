import { describe, expect, it, vi } from 'vitest';
import { defineUnifiedEntitySchema } from './unified-schema-registry.js';
import { scrollAndFocusInvalidFormField } from '../form-validation-ergonomics.js';

interface OrderRecord extends Record<string, unknown> {
  orderCode: string;
  status: string;
  amount: number;
  settlementWindow: [string, string];
  internalNote: string;
}

describe('Horizon-10 P0 (@svadmin/ui): single-source UnifiedEntitySchemaRegistry & hidden-tab error reveal', () => {
  it('h10-4: projects AutoTable, BetaSchemaForm (Form & QueryFilter), and ProDescriptions from ONE canonical field schema with bidirectional transforms', () => {
    const schema = defineUnifiedEntitySchema<OrderRecord>([
      {
        key: 'orderCode',
        title: '订单编号',
        valueType: 'text',
        required: true,
        copyable: true,
        normalize: (val) => String(val ?? '').trim().toUpperCase(),
      },
      {
        key: 'status',
        title: '结算状态',
        valueType: 'select',
        valueEnum: {
          pending: { text: '待清算', status: 'processing' },
          settled: { text: '已结清', status: 'success' },
        },
        sortable: true,
      },
      {
        key: 'amount',
        title: '交易金额',
        valueType: 'money',
        currencyCode: 'SGD',
        hideInSearch: true,
        getValueProps: (v) => (typeof v === 'number' ? v / 100 : v),
        normalize: (v) => Math.round(Number(v ?? 0) * 100),
      },
      {
        key: 'settlementWindow',
        title: '账期范围',
        valueType: 'dateRange',
        hideInTable: true,
        transform: (val) => {
          const pair = Array.isArray(val) ? val : [];
          return { startDate: pair[0] ?? null, endDate: pair[1] ?? null };
        },
      },
      {
        key: 'internalNote',
        title: '风控备注',
        valueType: 'textarea',
        hideInTable: true,
        hideInSearch: true,
        tabKey: 'risk-audit',
        stepIndex: 2,
      },
    ]);

    const tableCols = schema.toAutoTableColumns();
    expect(tableCols.map((c) => c.key)).toEqual(['orderCode', 'status', 'amount']);
    expect(
      tableCols[1]?.formatCell({
        orderCode: 'ord-1',
        status: 'settled',
        amount: 25000,
        settlementWindow: ['2026-12-01', '2026-12-31'],
        internalNote: 'ok',
      }),
    ).toBe('已结清');
    expect(
      tableCols[2]?.formatCell({
        orderCode: 'ord-1',
        status: 'settled',
        amount: 1250,
        settlementWindow: ['2026-12-01', '2026-12-31'],
        internalNote: 'ok',
      }),
    ).toContain('SGD');

    const searchCols = schema.toBetaSchemaColumns('QueryFilter');
    expect(searchCols.map((c) => c.dataIndex)).toEqual(['orderCode', 'status', 'settlementWindow']);

    const formCols = schema.toBetaSchemaColumns('StepsForm');
    expect(formCols).toHaveLength(5);

    const descItems = schema.toProDescriptionsItems({
      orderCode: 'ORD-009',
      status: 'pending',
      amount: 880,
      settlementWindow: ['2026-12-01', '2026-12-15'],
      internalNote: '核验通过',
    });
    expect(descItems.find((i) => i.key === 'status')?.value).toBe('待清算');
    expect(descItems.find((i) => i.key === 'status')?.status).toBe('processing');
    expect(descItems.find((i) => i.key === 'settlementWindow')?.value).toBe('2026-12-01 ~ 2026-12-15');

    // Bidirectional getValueProps / normalize / submit transform
    const hydrated = schema.hydrateControlValues({ amount: 1599, orderCode: 'ord-9' });
    expect(hydrated['amount']).toBe(15.99);
    expect(schema.normalizeFieldChange('orderCode', '  ab-12  ', hydrated)).toBe('AB-12');
    expect(schema.normalizeFieldChange('amount', 42.5, hydrated)).toBe(4250);

    const submitted = schema.transformSubmitPayload({
      orderCode: 'AB-12',
      settlementWindow: ['2026-12-01', '2026-12-31'],
    });
    expect(submitted).toEqual({
      orderCode: 'AB-12',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    expect(schema.resolveErrorRevealContainer('internalNote')).toEqual({
      fieldKey: 'internalNote',
      tabKey: 'risk-audit',
      stepIndex: 2,
    });
  });

  it('h10-4: auto-expands collapsed <details> & hidden [role="tabpanel"] and triggers onRevealRequest during scrollAndFocusInvalidFormField', () => {
    const form = document.createElement('form');
    const tabBtn = document.createElement('button');
    tabBtn.id = 'tab-risk';
    tabBtn.setAttribute('role', 'tab');
    tabBtn.setAttribute('aria-controls', 'panel-risk');
    const tabClick = vi.fn();
    tabBtn.addEventListener('click', tabClick);

    const tabPanel = document.createElement('div');
    tabPanel.id = 'panel-risk';
    tabPanel.setAttribute('role', 'tabpanel');
    tabPanel.setAttribute('aria-labelledby', 'tab-risk');
    tabPanel.hidden = true;

    const details = document.createElement('details');
    const fieldWrap = document.createElement('div');
    fieldWrap.setAttribute('data-field', 'internalNote');
    const input = document.createElement('textarea');
    fieldWrap.appendChild(input);
    details.appendChild(fieldWrap);
    tabPanel.appendChild(details);
    form.append(tabBtn, tabPanel);
    document.body.appendChild(form);

    const onRevealRequest = vi.fn();
    const ok = scrollAndFocusInvalidFormField(form, 'internalNote', {
      focus: true,
      onRevealRequest,
    });

    expect(ok).toBe(true);
    expect(onRevealRequest).toHaveBeenCalledWith('internalNote');
    expect(tabClick).toHaveBeenCalledTimes(1);
    expect(tabPanel.hidden).toBe(false);
    expect(details.open).toBe(true);
    expect(document.activeElement).toBe(input);

    form.remove();
  });
});
