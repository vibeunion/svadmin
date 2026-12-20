import { formatSurfaceDsl, type SurfaceCatalog, type SurfaceSpec } from '@svadmin/surface';
import {
  compileSurfaceToSvelte,
  exportSurfaceAsRegistryManifest,
  type ExportedSurfaceRegistryBlock,
} from '@svadmin/surface/codegen';

/**
 * 生成式画布源码固化、`.dsl` / `.surface.json` 文件下载与 `create-svadmin surface` CLI 命令组装辅助层。
 * 同时供 `/workspace/generative` 与 `/workspace/ecosystem` 两个工作台复用。
 */

export type SurfaceCliInputKind = 'dsl' | 'json';
export type SurfaceCliActionMode = 'write' | 'diff' | 'manifest';

export interface BuildSurfaceExportBundleOptions {
  readonly spec: SurfaceSpec;
  readonly catalog: SurfaceCatalog;
  /** 若当前画布直接由完整合法的 DSL 流驱动，可传入原始 DSL 文本保留注释或声明顺序；否则自动调用 `formatSurfaceDsl` 反序列化。 */
  readonly dslSourceOverride?: string;
  readonly blockName?: string;
  readonly componentName?: string;
  readonly category?: ExportedSurfaceRegistryBlock['category'];
}

export interface SurfaceExportBundle {
  readonly blockName: string;
  readonly componentName: string;
  readonly dslFileName: string;
  readonly jsonFileName: string;
  readonly svelteFileName: string;
  readonly dslContent: string;
  readonly jsonContent: string;
  readonly svelteCode: string;
  readonly manifestJson: string;
}

export function toSurfaceBlockSlug(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 38);
  if (!slug || !/^[a-z]/u.test(slug)) {
    return `surface-${slug || 'view'}`.slice(0, 38);
  }
  return slug;
}

export function toSurfacePascalName(raw: string): string {
  const cleaned = raw
    .split(/[^A-Za-z0-9]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return /^[A-Z]/u.test(cleaned) ? cleaned : `Surface${cleaned || 'Page'}`;
}

export function buildSurfaceCliCommand(options: {
  readonly dslFileName: string;
  readonly jsonFileName: string;
  readonly blockName: string;
  readonly componentName: string;
  readonly inputKind: SurfaceCliInputKind;
  readonly actionMode: SurfaceCliActionMode;
}): string {
  const sourceFile = options.inputKind === 'dsl' ? options.dslFileName : options.jsonFileName;
  const base = `bunx @svadmin/create surface ./${sourceFile} --block-name ${options.blockName} --component-name ${options.componentName}`;
  if (options.actionMode === 'diff') {
    return `${base} --diff`;
  }
  if (options.actionMode === 'manifest') {
    return `${base} --export-manifest ./registry/${options.blockName}.blocks.v1.json`;
  }
  return `${base} --write`;
}

export function buildSurfaceExportBundle(
  options: BuildSurfaceExportBundleOptions,
): SurfaceExportBundle {
  const blockName = toSurfaceBlockSlug(options.blockName ?? options.spec.surfaceId);
  const componentName = options.componentName
    ? toSurfacePascalName(options.componentName)
    : `${toSurfacePascalName(options.spec.surfaceId)}Surface`;

  const compiled = compileSurfaceToSvelte(options.spec, { componentName });
  const manifest = exportSurfaceAsRegistryManifest(options.spec, {
    blockName,
    componentName,
    ...(options.category !== undefined ? { category: options.category } : {}),
  });

  const overrideTrimmed = options.dslSourceOverride?.trim() ?? '';
  let resolvedDsl = overrideTrimmed;
  if (!resolvedDsl) {
    try {
      resolvedDsl = formatSurfaceDsl(options.spec, options.catalog);
    } catch {
      resolvedDsl = `// Unable to format DSL with current catalog slice for "${options.spec.surfaceId}"`;
    }
  }

  return {
    blockName,
    componentName: compiled.componentName,
    dslFileName: `${blockName}.dsl`,
    jsonFileName: `${blockName}.surface.json`,
    svelteFileName: compiled.fileName,
    dslContent: `${resolvedDsl}\n`,
    jsonContent: `${JSON.stringify(options.spec, null, 2)}\n`,
    svelteCode: compiled.svelteCode,
    manifestJson: `${JSON.stringify(manifest, null, 2)}\n`,
  };
}

export interface SurfaceFileDownloadDetail {
  readonly fileName: string;
  readonly content: string;
  readonly mimeType: string;
}

/**
 * 在浏览器端触发纯文本构件下载（`.dsl` 或 `.surface.json`），无需后端中转。
 */
export function triggerTextFileDownload(
  fileName: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<SurfaceFileDownloadDetail>('svadmin:surface-file-download', {
        detail: { fileName, content, mimeType },
      }),
    );
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 30_000);
}

/**
 * 将生成的 `create-svadmin surface` CLI 命令复制到系统剪贴板，并在受限无头浏览器环境中提供隐藏文本框回退。
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 继续走下方同步选区回退，保障无权限沙箱环境依然可测可用
    }
  }
  if (typeof document === 'undefined') return false;
  const fallback = document.createElement('textarea');
  fallback.value = text;
  fallback.setAttribute('readonly', 'true');
  fallback.style.position = 'fixed';
  fallback.style.opacity = '0';
  fallback.style.pointerEvents = 'none';
  document.body.appendChild(fallback);
  fallback.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    fallback.remove();
  }
}
