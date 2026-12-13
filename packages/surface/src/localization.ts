import type { SurfaceDataError } from './types.js';

export interface SurfaceMessages {
  readonly renderErrorTitle: string;
  readonly providerUnavailable: string;
  readonly accessDenied?: string;
  readonly invalidData?: string;
  readonly metricNoData: string;
  readonly metricInvalidData: string;
  readonly chartLoading: string;
  readonly chartNoData: string;
  readonly chartInvalidData: string;
  readonly chartUnavailable: string;
  readonly tableLoading: string;
  readonly tableNoRecords: string;
  readonly tableInvalidData: string;
  readonly tableUnavailable: string;
  readonly tableEngineUnavailable: string;
  readonly tableSelect?: string;
  readonly detailLoading?: string;
  readonly detailEmpty?: string;
  readonly detailUnavailable?: string;
  readonly detailInvalidData?: string;
  readonly activityLoading?: string;
  readonly activityEmpty?: string;
  readonly activityUnavailable?: string;
  readonly activityInvalidData?: string;
  readonly activityUnknownActor?: string;
  readonly activityCount?: string;
  readonly widgetPending?: string;
  readonly booleanTrue: string;
  readonly booleanFalse: string;
}

const englishMessages: Required<SurfaceMessages> = {
  renderErrorTitle: 'Surface could not be rendered',
  providerUnavailable: 'Data provider is unavailable',
  accessDenied: 'Access denied',
  invalidData: 'Surface data is invalid',
  metricNoData: 'No data',
  metricInvalidData: 'Metric data is invalid',
  chartLoading: 'Loading {title}',
  chartNoData: 'No chart data',
  chartInvalidData: 'Chart data is invalid',
  chartUnavailable: 'Chart data is unavailable',
  tableLoading: 'Loading table',
  tableNoRecords: 'No records',
  tableInvalidData: 'Table data is invalid',
  tableUnavailable: 'Table data is unavailable',
  tableEngineUnavailable: 'The host has not configured the SVAR engine',
  tableSelect: 'Select',
  detailLoading: 'Loading record',
  detailEmpty: 'No record',
  detailUnavailable: 'Record is unavailable',
  detailInvalidData: 'Record data is invalid',
  activityLoading: 'Loading activity',
  activityEmpty: 'No recent activity',
  activityUnavailable: 'Activity is unavailable',
  activityInvalidData: 'Activity data is invalid',
  activityUnknownActor: 'Unknown actor',
  activityCount: '{count} events',
  widgetPending: 'Streaming component…',
  booleanTrue: 'Yes',
  booleanFalse: 'No',
};

const simplifiedChineseMessages: Required<SurfaceMessages> = {
  renderErrorTitle: '无法渲染 Surface',
  providerUnavailable: '数据提供器不可用',
  accessDenied: '无权访问',
  invalidData: 'Surface 数据无效',
  metricNoData: '暂无数据',
  metricInvalidData: '指标数据无效',
  chartLoading: '正在加载{title}',
  chartNoData: '暂无图表数据',
  chartInvalidData: '图表数据无效',
  chartUnavailable: '图表数据不可用',
  tableLoading: '正在加载表格',
  tableNoRecords: '暂无记录',
  tableInvalidData: '表格数据无效',
  tableUnavailable: '表格数据不可用',
  tableEngineUnavailable: '宿主尚未配置 SVAR 引擎',
  tableSelect: '选择',
  detailLoading: '正在加载记录',
  detailEmpty: '暂无记录',
  detailUnavailable: '记录不可用',
  detailInvalidData: '记录数据无效',
  activityLoading: '正在加载动态',
  activityEmpty: '暂无动态',
  activityUnavailable: '动态不可用',
  activityInvalidData: '动态数据无效',
  activityUnknownActor: '未知操作者',
  activityCount: '{count} 条动态',
  widgetPending: '正在流式生成组件…',
  booleanTrue: '是',
  booleanFalse: '否',
};

export function resolveSurfaceMessages(
  locale: string,
  overrides?: Partial<SurfaceMessages>,
): Required<SurfaceMessages> {
  const defaults = locale.toLowerCase().startsWith('zh')
    ? simplifiedChineseMessages
    : englishMessages;
  return { ...defaults, ...overrides };
}

export function formatSurfaceMessage(
  template: string,
  params: Readonly<Record<string, string | number>>,
): string {
  let formattedMessage = template;
  for (const [key, value] of Object.entries(params)) {
    formattedMessage = formattedMessage.replaceAll(`{${key}}`, String(value));
  }
  return formattedMessage;
}

export function surfaceErrorMessage(
  error: Pick<SurfaceDataError, 'code'>,
  messages: Required<SurfaceMessages>,
  unavailable: string,
  invalid: string,
): string {
  if (error.code === 'access_denied') return messages.accessDenied;
  if (error.code === 'provider_result_not_json' || error.code === 'binding_pointer_not_found') return invalid;
  return unavailable;
}
