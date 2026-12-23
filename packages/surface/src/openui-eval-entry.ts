/**
 * OpenUI Completeness Evaluator, Stream Consistency Scanner & Safety Audit Subpath
 * (`@svadmin/surface/eval` — Horizon-11 `h11-2`).
 */

export {
  evaluateOpenUIProgramCompleteness,
  runOpenUIBenchSuite,
  scanOpenUIStreamPrefixConsistency,
  type OpenUIBenchCase,
  type OpenUIBenchFailureCategory,
  type OpenUIBenchSuiteSummary,
  type OpenUIProgramEvalReport,
  type StreamPrefixConsistencyReport,
} from './openui-bench-evaluator.js';
export {
  MAX_OPENUI_AST_DEPTH,
  MAX_OPENUI_UNARY_RUN,
  auditOpenUIAstSafety,
  checkOpenUIActionCommitSafety,
  createOptimisticMutationEnvelope,
  detectOpenUIReferenceCycles,
  evaluateKeyedOpenUIEach,
  extractQuoteAwareOpenUIFences,
  verifyOptimisticMutationVersion,
  type ActionCommitSafetyInput,
  type ActionCommitSafetyVerdict,
  type ExtractedOpenUIFenceBlock,
  type KeyedOpenUIEachItem,
  type KeyedOpenUIEachResult,
  type OpenUIAstSafetyReport,
  type OptimisticMutationEnvelope,
} from './openui-stream-hardening.js';
export {
  areChartDataRefsResolved,
  auditOpenUIDataIntegrity,
  createOpenUIRevisionStack,
  enforceRuntimeActionSlotAllowlist,
  runBoundedOpenUIAutofix,
  sanitizeOpenUIMarkdownUrls,
  sanitizeOpenUIUrl,
  type BoundedAutofixOptions,
  type BoundedAutofixResult,
  type DataIntegrityAuditOptions,
  type DataIntegrityAuditReport,
  type OpenUIRevisionEntry,
  type OpenUIRevisionStack,
  type RuntimeActionSlotPolicy,
  type SanitizeMarkdownBeaconsOptions,
  type SanitizeOpenUIUrlOptions,
  type SanitizedMarkdownResult,
  type SanitizedOpenUIUrlResult,
  type UngroundedNumericClaim,
} from './openui-security-eval.js';

export {
  evaluateOpenUIGoldenSuite,
  type OpenUIGoldenCase,
  type OpenUIGoldenChunkReport,
  type OpenUIGoldenCaseReport,
  type OpenUIGoldenSuiteReport,
  type OpenUIGoldenSuiteOptions,
} from './openui-golden-eval.js';
