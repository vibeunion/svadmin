import type { Snippet } from 'svelte';
import type { AutoSaveOptions, FieldDefinition } from '@svadmin/core';
import type { ResourceRendering } from '../rendering/index.js';
import type { FormLayoutGroup } from './auto-form-layout.js';
import type { UploadCancelHandler, UploadHandler } from './file-upload-types.js';
import type { ProFormSubmitterConfig } from './pro-form/pro-form-context.svelte.js';
import type { ConfirmDirtyDiffProp } from './form-governance.js';
import type { ProFieldTransformMap, ProFormColProps, ProFormRowProps } from './auto-form-pro-utils.js';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';

export interface AutoFormProps {
  resourceName: string;
  rendering?: ResourceRendering | undefined;
  id?: string | number | undefined;
  mode?: 'create' | 'edit' | 'clone' | 'show';
  columns?: 1 | 2 | 3 | 4;
  showHeader?: boolean;
  fieldRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void }]>;
  /** Custom field renderers mapped by field key (Escape Hatch Level 2) */
  fields?: Record<
    string,
    Snippet<[{
      field: FieldDefinition;
      value: unknown;
      onchange: (v: unknown) => void;
      disabled: boolean;
      invalid: boolean;
    }]>
  >;
  formActions?: Snippet<[{ isLoading: boolean; isDisabled: boolean; onSubmit: () => void }]>;
  headerContent?: Snippet;
  onSuccess?: () => void;
  redirect?: 'list' | false;
  onCancel?: () => void;
  onNavigationGuardReady?: (guard: (fn: () => void) => void) => void;
  /**
   * 可选：当当前表单作用域的真实未保存状态变化时通知宿主。
   * 状态只由 `form.isTainted()` 与上传阻塞派生，不根据 DOM 事件或值比较猜测。
   */
  onDirtyChange?: (dirty: boolean) => void;
  showErrorSummary?: boolean;
  /** 透传给 file 字段的异步上传；成功后字段值只保存 url/uploadId 引用。 */
  upload?: UploadHandler;
  cancelUpload?: UploadCancelHandler;
  /** 宿主显式选择的草稿字段白名单；只包含当前可编辑表单内的字段。 */
  draftFields?: readonly string[];
  /** 仅在宿主显式订阅时输出可分离的字段草稿；不可恢复状态下输出 undefined。 */
  onDraftChange?: (draft: Record<string, unknown> | undefined) => void;
  /** 脏字段停止输入后自动保存；与手动保存共用同一合同校验和写入路径。 */
  autoSave?: AutoSaveOptions;
  layout?: 'vertical' | 'horizontal' | 'inline';
  labelWidth?: number | string;
  labelCol?: number;
  labelAlign?: 'left' | 'right';
  scrollToFirstError?: boolean;
  readonlyMode?: 'disabled' | 'descriptions';
  validate?: (values: Record<string, unknown>) => Record<string, string> | null;
  convertValues?: (values: Record<string, unknown>) => Record<string, unknown>;
  transformValues?: (values: Record<string, unknown>) => Record<string, unknown>;
  collapsibleGroups?: boolean;
  defaultCollapsedGroups?: string[];
  groupExtra?: Snippet<[{ group: FormLayoutGroup; index: number }]>;
  grid?: boolean;
  rowProps?: ProFormRowProps;
  colProps?: ProFormColProps;
  request?: () => Promise<Record<string, unknown>>;
  omitNil?: boolean;
  syncToUrl?: boolean;
  submitter?: ProFormSubmitterConfig | false;
  confirmDirtyDiff?: ConfirmDirtyDiffProp | undefined;
  fieldCodecs?: ProFieldTransformMap | undefined;
  errorDisplay?: 'inline' | 'popover' | undefined;
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'Form'>> | undefined;
  styles?: SemanticSlotResolver<SemanticSlotsFor<'Form'>> | undefined;
}
