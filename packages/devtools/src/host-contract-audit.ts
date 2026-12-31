/**
 * @svadmin/devtools — Host UI Contract Doctor (`auditHostUiSources`).
 *
 * 扫描业务宿主前端（Svelte 5 + Tailwind v4）的常见反模式与逃逸点：
 *   1. 宿主 CSS 对 `[data-slot=...]` 的覆盖及 `!important` 样式劫持；
 *   2. 业务源码中残留的 `window.confirm` / `window.alert` / `window.prompt`；
 *   3. 未收敛到 SVAdmin `<Select>` / `<CatalogCombobox>` 的原生 `<select>`；
 *   4. 根组件缺失 `<ConfigProvider>` 或 `<ConfirmDialogHost>`；
 *   5. 超过行数红线的巨型单体组件（默认 800 行）与遗留 `<style>` 块（支持棘轮预算防回潮）。
 */

export type HostUiViolationRule =
  | 'missing-config-provider'
  | 'missing-confirm-dialog-host'
  | 'native-window-dialog'
  | 'native-select-escape'
  | 'data-slot-override'
  | 'important-override'
  | 'component-monolith'
  | 'scoped-style-block';

export interface HostSourceFile {
  readonly path: string;
  readonly content: string;
}

export interface HostUiAuditBudgets {
  readonly maxNativeWindowDialogs?: number | undefined;
  readonly maxNativeSelects?: number | undefined;
  readonly maxDataSlotOverrides?: number | undefined;
  readonly maxImportantDeclarations?: number | undefined;
  readonly maxMonolithFiles?: number | undefined;
  readonly maxScopedStyleFiles?: number | undefined;
}

export interface HostUiAuditOptions {
  /** 宿主根入口文件路径（例如 `src/App.svelte`），用于检查全局 Provider 与 Host 挂载 */
  readonly rootEntryPath?: string | undefined;
  /** 单体 Svelte 组件最大允许行数（默认 800 行） */
  readonly maxSvelteLines?: number | undefined;
  /** 棘轮收敛预算：默认全 0（新项目零容忍），存量项目可配置上限锁死增量债务 */
  readonly budgets?: HostUiAuditBudgets | undefined;
}

export interface HostUiViolation {
  readonly rule: HostUiViolationRule;
  readonly severity: 'error' | 'warning';
  readonly path: string;
  readonly line?: number | undefined;
  readonly message: string;
}

export interface HostUiAuditMetrics {
  readonly totalSvelteFiles: number;
  readonly totalCssFiles: number;
  readonly nativeWindowDialogs: number;
  readonly nativeSelects: number;
  readonly dataSlotOverrides: number;
  readonly importantDeclarations: number;
  readonly monolithFiles: number;
  readonly scopedStyleFiles: number;
}

export interface HostUiAuditReport {
  readonly passed: boolean;
  readonly metrics: HostUiAuditMetrics;
  readonly violations: readonly HostUiViolation[];
}

const WINDOW_DIALOG_RE = /\bwindow\.(?:confirm|alert|prompt)\s*\(/g;
const NATIVE_SELECT_RE = /<select\b/g;
const SCOPED_STYLE_RE = /<style\b/;
const DATA_SLOT_RE = /\[data-slot(?:=|~=|\^=|\*=|\|=|\$=|\])/g;
const IMPORTANT_RE = /!important\b/g;

function lineNumberAt(content: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < content.length; i += 1) {
    if (content.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

export function auditHostUiSources(
  files: readonly HostSourceFile[],
  options: HostUiAuditOptions = {},
): HostUiAuditReport {
  const maxSvelteLines = options.maxSvelteLines ?? 800;
  const budgets: {
    readonly maxNativeWindowDialogs: number;
    readonly maxNativeSelects: number;
    readonly maxDataSlotOverrides: number;
    readonly maxImportantDeclarations: number;
    readonly maxMonolithFiles: number;
    readonly maxScopedStyleFiles: number;
  } = {
    maxNativeWindowDialogs: options.budgets?.maxNativeWindowDialogs ?? 0,
    maxNativeSelects: options.budgets?.maxNativeSelects ?? 0,
    maxDataSlotOverrides: options.budgets?.maxDataSlotOverrides ?? 0,
    maxImportantDeclarations: options.budgets?.maxImportantDeclarations ?? 0,
    maxMonolithFiles: options.budgets?.maxMonolithFiles ?? 0,
    maxScopedStyleFiles: options.budgets?.maxScopedStyleFiles ?? 0,
  };

  const violations: HostUiViolation[] = [];
  let totalSvelteFiles = 0;
  let totalCssFiles = 0;
  let nativeWindowDialogs = 0;
  let nativeSelects = 0;
  let dataSlotOverrides = 0;
  let importantDeclarations = 0;
  let monolithFiles = 0;
  let scopedStyleFiles = 0;

  if (options.rootEntryPath) {
    const rootFile = files.find(
      (f) => f.path === options.rootEntryPath || f.path.endsWith(`/${options.rootEntryPath}`),
    );
    if (rootFile) {
      if (!rootFile.content.includes('ConfigProvider')) {
        violations.push({
          rule: 'missing-config-provider',
          severity: 'error',
          path: rootFile.path,
          message: '宿主根组件未挂载 <ConfigProvider>，会导致密度（comfortable）与本地化契约无法统一下发。',
        });
      }
      if (!rootFile.content.includes('ConfirmDialogHost')) {
        violations.push({
          rule: 'missing-confirm-dialog-host',
          severity: 'error',
          path: rootFile.path,
          message: '宿主根组件未挂载 <ConfirmDialogHost />，命令式 confirmDialog / promptDialog 将无法渲染。',
        });
      }
    }
  }

  for (const file of files) {
    const isSvelte = file.path.endsWith('.svelte');
    const isCss = file.path.endsWith('.css');
    const isCode = isSvelte || file.path.endsWith('.ts') || file.path.endsWith('.js');

    if (isCode && !file.path.endsWith('.test.ts')) {
      for (const match of file.content.matchAll(WINDOW_DIALOG_RE)) {
        nativeWindowDialogs += 1;
        if (nativeWindowDialogs > budgets.maxNativeWindowDialogs) {
          violations.push({
            rule: 'native-window-dialog',
            severity: 'error',
            path: file.path,
            line: lineNumberAt(file.content, match.index ?? 0),
            message: `检测到浏览器原生阻塞弹窗 "${match[0]}"；请改用 confirmDialog / promptDialog。`,
          });
        }
      }
    }

    if (isSvelte) {
      totalSvelteFiles += 1;
      const lineCount = file.content.split('\n').length;
      if (lineCount > maxSvelteLines) {
        monolithFiles += 1;
        if (monolithFiles > budgets.maxMonolithFiles) {
          violations.push({
            rule: 'component-monolith',
            severity: 'warning',
            path: file.path,
            message: `组件行数 (${lineCount}L) 超过模块化上限 (${maxSvelteLines}L)，请抽离状态控制器 (.svelte.ts) 与子视图。`,
          });
        }
      }

      const selectMatches = [...file.content.matchAll(NATIVE_SELECT_RE)];
      if (selectMatches.length > 0) {
        const prevCount = nativeSelects;
        nativeSelects += selectMatches.length;
        if (nativeSelects > budgets.maxNativeSelects && prevCount <= budgets.maxNativeSelects) {
          violations.push({
            rule: 'native-select-escape',
            severity: 'error',
            path: file.path,
            line: lineNumberAt(file.content, selectMatches[0]?.index ?? 0),
            message: `检测到 ${selectMatches.length} 处原生 <select>；请统一迁移至 SVAdmin <Select> 或 <CatalogCombobox>。`,
          });
        }
      }

      if (SCOPED_STYLE_RE.test(file.content)) {
        scopedStyleFiles += 1;
        if (scopedStyleFiles > budgets.maxScopedStyleFiles) {
          violations.push({
            rule: 'scoped-style-block',
            severity: 'warning',
            path: file.path,
            message: '检测到组件内嵌 <style> 块，超出棘轮预算；新增样式请使用语义化 Tailwind 工具类。',
          });
        }
      }
    }

    if (isCss) {
      totalCssFiles += 1;
      for (const match of file.content.matchAll(DATA_SLOT_RE)) {
        dataSlotOverrides += 1;
        if (dataSlotOverrides > budgets.maxDataSlotOverrides) {
          violations.push({
            rule: 'data-slot-override',
            severity: 'error',
            path: file.path,
            line: lineNumberAt(file.content, match.index ?? 0),
            message: '检测到宿主 CSS 覆盖 [data-slot] 内部槽位；请改用组件 props 或官方语义 token。',
          });
        }
      }
      for (const match of file.content.matchAll(IMPORTANT_RE)) {
        importantDeclarations += 1;
        if (importantDeclarations > budgets.maxImportantDeclarations) {
          violations.push({
            rule: 'important-override',
            severity: 'error',
            path: file.path,
            line: lineNumberAt(file.content, match.index ?? 0),
            message: '检测到宿主 CSS 使用 !important 强行提权；请收敛至 @layer 语义层级。',
          });
        }
      }
    }
  }

  return {
    passed: violations.length === 0,
    metrics: {
      totalSvelteFiles,
      totalCssFiles,
      nativeWindowDialogs,
      nativeSelects,
      dataSlotOverrides,
      importantDeclarations,
      monolithFiles,
      scopedStyleFiles,
    },
    violations,
  };
}
