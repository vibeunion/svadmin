import { definedOptions } from './defined-options';
import { notify } from './notification.svelte';
import { extractErrorBodyMessage, performLoginRedirect } from './request-helpers';
import { toast } from './toast.svelte';
import { HttpError } from './types';

export const ErrorShowType = {
  SILENT: 0,
  WARN_MESSAGE: 1,
  ERROR_MESSAGE: 2,
  NOTIFICATION: 4,
  REDIRECT: 9,
} as const;

export type ErrorShowTypeValue = (typeof ErrorShowType)[keyof typeof ErrorShowType];

export interface RequestBizErrorInfo {
  success?: boolean;
  data?: unknown;
  errorCode?: string | number;
  errorMessage?: string;
  showType?: ErrorShowTypeValue;
}

export interface ResponseEnvelopeConfig {
  enabled?: boolean;
  unwrapData?: boolean;
  successField?: string;
  dataField?: string;
  errorCodeField?: string;
  errorMessageField?: string;
  showTypeField?: string;
}

export class BizError extends HttpError {
  showType: ErrorShowTypeValue;
  info?: RequestBizErrorInfo;

  constructor(
    message: string,
    showType: ErrorShowTypeValue = ErrorShowType.ERROR_MESSAGE,
    code?: string | number,
    info?: RequestBizErrorInfo,
  ) {
    super(message, 200, undefined, definedOptions({
      code: code === undefined ? undefined : String(code),
      details: info,
    }));
    this.name = 'BizError';
    this.showType = showType;
    if (info !== undefined) this.info = info;
  }
}

export function defaultDispatchShowType(
  message: string,
  showType: ErrorShowTypeValue,
  loginPath?: string,
  onRedirect?: (targetPath: string) => void,
): void {
  switch (showType) {
    case ErrorShowType.SILENT:
      return;
    case ErrorShowType.WARN_MESSAGE:
      toast.warning(message);
      return;
    case ErrorShowType.NOTIFICATION:
      notify({ type: 'error', message });
      return;
    case ErrorShowType.REDIRECT:
      toast.error(message);
      performLoginRedirect(loginPath, onRedirect);
      return;
    case ErrorShowType.ERROR_MESSAGE:
    default:
      toast.error(message);
  }
}

export interface EnvelopeResolutionInput {
  clientResponseConfig?: ResponseEnvelopeConfig | undefined;
  clientBizEnvelope?: boolean | ResponseEnvelopeConfig | undefined;
  requestResponseConfig?: ResponseEnvelopeConfig | undefined;
  requestBizEnvelope?: boolean | ResponseEnvelopeConfig | undefined;
}

function mergeEnvelopeSource(
  val: boolean | ResponseEnvelopeConfig | undefined,
): ResponseEnvelopeConfig | undefined {
  if (val === undefined) return undefined;
  if (typeof val === 'boolean') return { enabled: val };
  return { enabled: val.enabled ?? true, ...val };
}

export function resolveEnvelopeConfig(input: EnvelopeResolutionInput): ResponseEnvelopeConfig | undefined {
  const merged: ResponseEnvelopeConfig = {
    ...mergeEnvelopeSource(input.clientResponseConfig),
    ...mergeEnvelopeSource(input.clientBizEnvelope),
    ...mergeEnvelopeSource(input.requestResponseConfig),
    ...mergeEnvelopeSource(input.requestBizEnvelope),
  };
  return merged.enabled ? merged : undefined;
}

export function applyBizEnvelopeCheck(
  payload: unknown,
  handlers: {
    errorThrower?: ((res: unknown) => void) | undefined;
    adaptResponse?: ((data: unknown) => RequestBizErrorInfo | undefined) | undefined;
    envelope?: ResponseEnvelopeConfig | undefined;
  },
): unknown {
  if (handlers.errorThrower) {
    handlers.errorThrower(payload);
    return payload;
  }
  if (handlers.adaptResponse) {
    const info = handlers.adaptResponse(payload);
    if (info && info.success === false) {
      throw new BizError(
        info.errorMessage ?? 'Request failed',
        info.showType ?? ErrorShowType.ERROR_MESSAGE,
        info.errorCode,
        info,
      );
    }
    return payload;
  }
  const envelope = handlers.envelope;
  if (!envelope || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return payload;
  }
  const record = payload as Record<string, unknown>;
  const successKey = envelope.successField ?? 'success';
  const dataKey = envelope.dataField ?? 'data';
  if (record[successKey] === false) {
    const codeKey = envelope.errorCodeField ?? 'errorCode';
    const msgKey = envelope.errorMessageField ?? 'errorMessage';
    const showTypeKey = envelope.showTypeField ?? 'showType';
    const rawCode = record[codeKey] ?? record['code'];
    const errorCode = typeof rawCode === 'string' || typeof rawCode === 'number' ? rawCode : undefined;
    const errorMessage = extractErrorBodyMessage(record, 'Request failed', msgKey);
    const rawShowType = record[showTypeKey];
    const showType: ErrorShowTypeValue = typeof rawShowType === 'number'
      ? (rawShowType as ErrorShowTypeValue)
      : ErrorShowType.ERROR_MESSAGE;
    const info: RequestBizErrorInfo = definedOptions({
      success: false,
      data: record[dataKey],
      errorCode,
      errorMessage,
      showType,
    });
    throw new BizError(errorMessage, showType, errorCode, info);
  }
  if (record[successKey] === true && envelope.unwrapData === true && dataKey in record) {
    return record[dataKey];
  }
  return payload;
}
