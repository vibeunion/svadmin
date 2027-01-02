/**
 * Runtime contract decoders shared with adapters.
 *
 * This subpath intentionally avoids the runes-backed core entry so adapters and
 * non-Svelte tooling can validate provider results without loading app state.
 */
export { decodeAuthAction, AuthMutationError } from './auth-mutation-contract';
export { decodeAuthCheck, decodeAuthErrorResult, decodeIdentity, AuthQueryError } from './auth-query-contract';
export { decodeCanResult, decodeCanResults } from './access-control-contract';
export { snapshotLiveEvent, decodeLiveMessage } from './live-transport';
export { decodeAuditEntry, decodeAuditEntries } from './audit-contract';
export {
  decodeApprovalRecord,
  decodeApprovalList,
  decodeApprovalTransition,
  decodeApprovalReceipt,
  ApprovalContractError,
} from './approval-contract';
export type {
  ApprovalRecord,
  ApprovalTransition,
  ApprovalList,
  ApprovalReceipt,
  ApprovalProvider,
} from './approval-contract';
export {
  DashboardContractError,
  decodeDashboardQuery,
  decodeDashboardSnapshot,
} from './dashboard-contract';
export { PermissionHintsError, type PermissionHints } from './permission-hints-contract';
export { TaskError } from './task-contract';
export { UpdateManyPartialError } from './update-many-contract';
export { CreateManyPartialError } from './create-many-contract';
export {
  CRUD_FIELD_OPERATORS,
  DeleteManyPartialError,
  HttpError,
  UndoError,
  isCrudFieldOperator,
} from './types';