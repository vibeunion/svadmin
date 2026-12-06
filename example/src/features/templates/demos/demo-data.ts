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
};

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

export const CONTENT_MIX_SLICES = [
  { label: 'Automated Flows', value: 46, color: 'var(--chart-1)' },
  { label: 'Manual Reviews', value: 31, color: 'var(--chart-2)' },
  { label: 'Policy Exceptions', value: 23, color: 'var(--chart-3)' },
];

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

export const DETAIL_DESCRIPTION_ITEMS: ProDescriptionItem[] = [
  { key: 'reference', label: 'Reference', value: 'OPS-2026-0184', copyable: true },
  { key: 'owner', label: 'Owner', value: 'Operations Platform', editable: true },
  { key: 'status', label: 'Status', value: 'review', valueEnum: LEDGER_STATUS_ENUM, editable: true },
  { key: 'region', label: 'Primary Region', value: 'us-east-1', editable: true },
  { key: 'sla', label: 'Target SLA', value: 99.95, type: 'percent' },
  { key: 'due', label: 'Due Date', value: '2026-12-18', type: 'date' },
];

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
