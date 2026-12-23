/**
 * Horizon-16 `h16-8`: Conversational Chat-Optimized OpenUI Surface Catalog (`openuiChatSurfaceCatalog`).
 *
 * Pure TypeScript definition catalog (zero Svelte runtime import) tailored for narrow conversational
 * Copilot/Chat bubbles — retaining metrics, tables, charts, forms, callouts, rich-media blocks
 * (`carousel-deck`, `code-block`, `markdown-block`, `image-gallery`), and compact vertical/tabbed
 * containers while pruning heavy full-bleed desktop dashboard widgets.
 */

import { extendSurfaceCatalog, type ExtendedSurfaceCatalog } from './openui-v1-envelope.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { SurfaceCatalog } from './types.js';

export const OPENUI_CHAT_CATALOG_VERSION = 'svadmin.chat-surface/v1';

export const DESKTOP_ONLY_SURFACE_WIDGET_TYPES: readonly string[] = Object.freeze([
  'split-container',
  'drawer-block',
  'modal-block',
  'inline-editable-table',
  'kanban-board',
  'comparison-matrix',
  'calendar-schedule',
  'sql-sandbox',
  'sandbox-artifact',
]);

export interface CreateOpenUIChatCatalogOptions {
  readonly baseCatalog?: SurfaceCatalog;
  readonly version?: string;
  readonly extraRemove?: readonly string[];
}

export function createOpenUIChatSurfaceCatalog(
  options: CreateOpenUIChatCatalogOptions = {},
): ExtendedSurfaceCatalog<SurfaceCatalog> {
  const base = options.baseCatalog ?? createRichSurfaceDefinitions();
  const baseTypes = new Set(base.widgets.map((w) => w.type));
  const remove = [
    ...DESKTOP_ONLY_SURFACE_WIDGET_TYPES,
    ...(options.extraRemove ?? []),
  ].filter((type) => baseTypes.has(type));

  return extendSurfaceCatalog(base, {
    version: options.version ?? OPENUI_CHAT_CATALOG_VERSION,
    remove,
  });
}

export const openuiChatSurfaceCatalog: ExtendedSurfaceCatalog<SurfaceCatalog> =
  createOpenUIChatSurfaceCatalog();

export const openuiChatSurfaceDefinitions: ExtendedSurfaceCatalog<SurfaceCatalog> =
  openuiChatSurfaceCatalog;
