import type { ValueEnumMap } from '@svadmin/core';
import type { ProDescriptionItem, TableColumn, TreeTableColumn, VirtualTableColumn } from '@svadmin/ui';

export interface TemplateLedgerRecord {
  id: string;
  name: string;
  owner: string;
  region: 'us-east' | 'eu-west' | 'ap-south';
  status: 'approved' | 'review' | 'draft' | 'rejected';
  amount: string;
  numericAmount: number;
  updatedAt: string;
}

export const LEDGER_STATUS_ENUM: ValueEnumMap = {
  approved: { text: 'Approved', status: 'success' },
  review: { text: 'In Review', status: 'processing' },
  draft: { text: 'Draft', status: 'default' },
  rejected: { text: 'Action Required', status: 'error' },
  pending: { text: 'Pending', status: 'default' },
  processing: { text: 'Processing', status: 'processing' },
  shipped: { text: 'Shipped', status: 'success' },
  delivered: { text: 'Delivered', status: 'success' },
  cancelled: { text: 'Cancelled', status: 'error' },
};

export function getLedgerStatusEnum(isZh: boolean): ValueEnumMap {
  if (!isZh) return LEDGER_STATUS_ENUM;
  return {
    approved: { text: '已批准', status: 'success' },
    review: { text: '审核中', status: 'processing' },
    draft: { text: '草稿', status: 'default' },
    rejected: { text: '需处理', status: 'error' },
    pending: { text: '待处理', status: 'default' },
    processing: { text: '处理中', status: 'processing' },
    shipped: { text: '已发货', status: 'success' },
    delivered: { text: '已送达', status: 'success' },
    cancelled: { text: '已取消', status: 'error' },
  };
}

export const INITIAL_LEDGER_RECORDS: TemplateLedgerRecord[] = [
  {
    id: 'r1',
    name: 'Northwind Q4 Cloud Renewal',
    owner: 'Avery Chen',
    region: 'us-east',
    status: 'review',
    amount: '$12,400',
    numericAmount: 12400,
    updatedAt: '2026-12-01 09:20',
  },
  {
    id: 'r2',
    name: 'Harbor Enterprise Onboarding',
    owner: 'Mina Park',
    region: 'ap-south',
    status: 'approved',
    amount: '$8,900',
    numericAmount: 8900,
    updatedAt: '2026-12-02 14:15',
  },
  {
    id: 'r3',
    name: 'Atlas Multi-Region Expansion',
    owner: 'Noah Silva',
    region: 'eu-west',
    status: 'draft',
    amount: '$21,300',
    numericAmount: 21300,
    updatedAt: '2026-12-03 16:40',
  },
  {
    id: 'r4',
    name: 'Cobalt Security Audit Compliance',
    owner: 'Elena Rostova',
    region: 'eu-west',
    status: 'rejected',
    amount: '$5,600',
    numericAmount: 5600,
    updatedAt: '2026-12-04 11:05',
  },
  {
    id: 'r5',
    name: 'Meridian Analytics Provisioning',
    owner: 'Lucas Meyer',
    region: 'us-east',
    status: 'approved',
    amount: '$14,800',
    numericAmount: 14800,
    updatedAt: '2026-12-05 10:30',
  },
];

export const WORKPLACE_TRAFFIC_SERIES = [
  {
    name: 'Processed',
    data: [
      { label: 'Mon', value: 142 },
      { label: 'Tue', value: 168 },
      { label: 'Wed', value: 154 },
      { label: 'Thu', value: 196 },
      { label: 'Fri', value: 224 },
      { label: 'Sat', value: 184 },
      { label: 'Sun', value: 210 },
    ],
  },
];

export function getWorkplaceTrafficSeries(isZh: boolean) {
  const labels = isZh
    ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const values = [142, 168, 154, 196, 224, 184, 210];
  return [
    {
      name: isZh ? '处理量' : 'Processed',
      data: labels.map((label, idx) => ({ label, value: values[idx] ?? 0 })),
    },
  ];
}

export const CONTENT_MIX_SLICES = [
  { label: 'Automated Flows', value: 46, color: 'var(--chart-1)' },
  { label: 'Manual Reviews', value: 31, color: 'var(--chart-2)' },
  { label: 'Policy Exceptions', value: 23, color: 'var(--chart-3)' },
];

export function getContentMixSlices(isZh: boolean) {
  if (!isZh) return CONTENT_MIX_SLICES;
  return [
    { label: '自动编排流', value: 46, color: 'var(--chart-1)' },
    { label: '人工复核', value: 31, color: 'var(--chart-2)' },
    { label: '策略异常', value: 23, color: 'var(--chart-3)' },
  ];
}

export const MONITOR_LATENCY_HEATMAP = [
  { x: '00:00', y: 'us-east', value: 22 },
  { x: '06:00', y: 'us-east', value: 28 },
  { x: '12:00', y: 'us-east', value: 44 },
  { x: '18:00', y: 'us-east', value: 36 },
  { x: '00:00', y: 'eu-west', value: 18 },
  { x: '06:00', y: 'eu-west', value: 31 },
  { x: '12:00', y: 'eu-west', value: 52 },
  { x: '18:00', y: 'eu-west', value: 41 },
  { x: '00:00', y: 'ap-south', value: 25 },
  { x: '06:00', y: 'ap-south', value: 49 },
  { x: '12:00', y: 'ap-south', value: 64 },
  { x: '18:00', y: 'ap-south', value: 39 },
];

export const ANALYSIS_BY_PERIOD = {
  '7d': {
    bars: [
      { label: 'Mon', value: 42 },
      { label: 'Tue', value: 58 },
      { label: 'Wed', value: 51 },
      { label: 'Thu', value: 74 },
      { label: 'Fri', value: 89 },
      { label: 'Sat', value: 63 },
      { label: 'Sun', value: 77 },
    ],
    funnel: [
      { label: 'Sessions', value: 1240 },
      { label: 'Trials', value: 460 },
      { label: 'Qualified', value: 215 },
      { label: 'Closed', value: 98 },
    ],
  },
  '30d': {
    bars: [
      { label: 'Wk 1', value: 210 },
      { label: 'Wk 2', value: 265 },
      { label: 'Wk 3', value: 298 },
      { label: 'Wk 4', value: 342 },
    ],
    funnel: [
      { label: 'Sessions', value: 5400 },
      { label: 'Trials', value: 1820 },
      { label: 'Qualified', value: 890 },
      { label: 'Closed', value: 412 },
    ],
  },
  '90d': {
    bars: [
      { label: 'Oct', value: 820 },
      { label: 'Nov', value: 960 },
      { label: 'Dec', value: 1180 },
    ],
    funnel: [
      { label: 'Sessions', value: 16200 },
      { label: 'Trials', value: 5140 },
      { label: 'Qualified', value: 2680 },
      { label: 'Closed', value: 1290 },
    ],
  },
} as const;

export const WORKSPACE_ACTIVITIES = [
  { id: 'a1', title: 'Quarterly capacity plan approved', time: '09:20', tone: 'success' as const },
  { id: 'a2', title: 'Review requested for invoice batch 402', time: '10:05', tone: 'warning' as const },
  { id: 'a3', title: 'New reviewer Elena joined Operations', time: '11:30', tone: 'info' as const },
];

export function getWorkspaceActivities(isZh: boolean) {
  if (!isZh) return WORKSPACE_ACTIVITIES;
  return [
    { id: 'a1', title: '季度容量规划已批准', time: '09:20', tone: 'success' as const },
    { id: 'a2', title: '发票批次 402 待双人复核', time: '10:05', tone: 'warning' as const },
    { id: 'a3', title: '新审核员 Elena 已加入运营团队', time: '11:30', tone: 'info' as const },
  ];
}

export const DETAIL_DESCRIPTION_ITEMS: ProDescriptionItem[] = [
  { key: 'reference', label: 'Reference', value: 'OPS-2026-0184', copyable: true },
  { key: 'owner', label: 'Owner', value: 'Operations Platform', editable: true },
  { key: 'status', label: 'Status', value: 'review', valueEnum: LEDGER_STATUS_ENUM, editable: true },
  { key: 'region', label: 'Primary Region', value: 'us-east-1', editable: true },
  { key: 'sla', label: 'Target SLA', value: 99.95, type: 'percent', scale: '100' },
  { key: 'due', label: 'Due Date', value: '2026-12-18', type: 'date' },
];

export function getGroupedLedgerColumns(isZh: boolean): TableColumn<TemplateLedgerRecord>[] {
  if (!isZh) return GROUPED_LEDGER_COLUMNS;
  return [
    { key: 'name', title: '记录名称' },
    { key: 'owner', title: '负责人' },
    {
      key: 'summary',
      title: '运营摘要',
      children: [
        { key: 'region', title: '区域' },
        { key: 'amount', title: '金额', align: 'right' },
        { key: 'status', title: '状态' },
      ],
    },
  ];
}

export function getTreeLedgerColumns(isZh: boolean): TreeTableColumn[] {
  if (!isZh) return TREE_LEDGER_COLUMNS;
  return [
    { key: 'name', label: '记录名称', sortable: true },
    { key: 'owner', label: '负责人', sortable: true },
    { key: 'status', label: '状态' },
  ];
}

export function getVirtualLedgerColumns(isZh: boolean): VirtualTableColumn[] {
  if (!isZh) return VIRTUAL_LEDGER_COLUMNS;
  return [
    { key: 'name', label: '记录名称' },
    { key: 'owner', label: '负责人' },
    { key: 'amount', label: '金额' },
    { key: 'status', label: '状态' },
  ];
}

export const GROUPED_LEDGER_COLUMNS: TableColumn<TemplateLedgerRecord>[] = [
  { key: 'name', title: 'Record' },
  { key: 'owner', title: 'Owner' },
  {
    key: 'summary',
    title: 'Operational Summary',
    children: [
      { key: 'region', title: 'Region' },
      { key: 'amount', title: 'Amount', align: 'right' },
      { key: 'status', title: 'Status' },
    ],
  },
];

export const TREE_LEDGER_COLUMNS: TreeTableColumn[] = [
  { key: 'name', label: 'Record', sortable: true },
  { key: 'owner', label: 'Owner', sortable: true },
  { key: 'status', label: 'Status' },
];

export const VIRTUAL_LEDGER_COLUMNS: VirtualTableColumn[] = [
  { key: 'name', label: 'Record' },
  { key: 'owner', label: 'Owner' },
  { key: 'amount', label: 'Amount' },
  { key: 'status', label: 'Status' },
];
