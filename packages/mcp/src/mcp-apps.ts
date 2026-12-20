import type { DataProvider, FieldDefinition, ResourceDefinition } from '@svadmin/core';
import { renderSurfaceMCPAppHtml, type MCPSurfaceSnapshotPayload } from './mcp-surface-app';

/**
 * MCP-Apps（SEP-1865）`ui://` 现代自包含交互视图引擎。
 *
 * 架构边界说明：
 * - 本模块面向 Claude Desktop、ChatGPT、Cursor、VS Code Copilot 等现代 MCP 宿主的沙箱 iframe；
 * - 直接采用 `PRODUCT.md` / `DESIGN.md` 规定的现代 SVAdmin 设计契约（`#F7F8FA` 中性画布、暗色自适应、
 *   单一主色强调、`1px` 细线结构、`14px` 紧凑排版、`2px/4px` 圆角与 CSS Grid）；
 * - 绝不耦合 `@svadmin/lite`（Lite 专用于老旧浏览器 `csr = false` 无 JS 服务端 HTML 降级）。
 */
export const MCP_APP_MIME_TYPE = 'text/html;profile=mcp-app' as const;

export const MCP_APP_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;" as const;

export type MCPAppViewKind = 'table' | 'detail' | 'audit-timeline' | 'diagnostics';

export interface MCPAppsOptions {
  /** 是否在只读工具返回结果中自动附带 `_meta.ui.resourceUri`（默认 true）。 */
  readonly enabled?: boolean;
  /** 是否额外暴露专用的 `svadmin_renderView` 视图组合工具（默认 false，保持默认 12 工具契约兼容）。 */
  readonly exposeRenderTool?: boolean;
  /** 内存快照缓存上限（默认 64）。 */
  readonly maxSnapshots?: number;
  /** 品牌标题（默认 `'SVAdmin'`）。 */
  readonly brandTitle?: string;
}

export interface MCPResourceDescriptor {
  readonly uri: string;
  readonly name: string;
  readonly description: string;
  readonly mimeType: string;
}

export interface MCPResourceTemplateDescriptor {
  readonly uriTemplate: string;
  readonly name: string;
  readonly description: string;
  readonly mimeType: string;
}

export interface MCPResourceContent {
  readonly uri: string;
  readonly mimeType: string;
  readonly text: string;
  readonly _meta?: {
    readonly ui?: {
      readonly csp?: string;
      readonly permissions?: readonly string[];
    };
  };
}

export interface MCPAppSnapshotPayload {
  readonly kind: MCPAppViewKind;
  readonly title: string;
  readonly subtitle?: string;
  readonly resource?: string;
  readonly fields?: readonly Pick<FieldDefinition, 'key' | 'label' | 'type'>[];
  readonly records?: readonly Record<string, unknown>[];
  readonly record?: Record<string, unknown>;
  readonly total?: number;
  readonly page?: number;
  readonly pageSize?: number;
  readonly diagnostics?: unknown;
  readonly generatedAt: string;
}

const SENSITIVE_FIELD_TYPES = new Set(['password', 'otp']);
const SENSITIVE_KEY_RE = /(?:password|secret|token|api[_-]?key|otp|credential)/iu;
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** 序列化 JSON 以安全嵌入 `<script type="application/json">`，彻底阻断 `</script>` 与行分隔符注入。 */
export function serializeScriptSafeJson(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

export function projectSafeRecord(
  record: Record<string, unknown>,
  definition?: ResourceDefinition,
): Record<string, unknown> {
  const blockedFields = new Set<string>();
  if (definition) {
    for (const field of definition.fields) {
      if (SENSITIVE_FIELD_TYPES.has(field.type)) {
        blockedFields.add(field.key);
      }
    }
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(record)) {
    if (UNSAFE_KEYS.has(key) || blockedFields.has(key)) continue;
    if (SENSITIVE_KEY_RE.test(key)) {
      clean[key] = '[REDACTED]';
      continue;
    }
    clean[key] = val;
  }
  return clean;
}

function projectFieldMeta(
  definition?: ResourceDefinition,
): readonly Pick<FieldDefinition, 'key' | 'label' | 'type'>[] | undefined {
  if (!definition) return undefined;
  return definition.fields
    .filter((f) => !SENSITIVE_FIELD_TYPES.has(f.type) && f.showInList !== false)
    .map((f) => ({ key: f.key, label: f.label, type: f.type }));
}

const MODERN_SVADMIN_CSS = `
:root {
  color-scheme: light dark;
  --sv-canvas: #F7F8FA;
  --sv-surface: #FFFFFF;
  --sv-surface-muted: #F1F3F6;
  --sv-border: #E5E7EB;
  --sv-text: #111827;
  --sv-text-muted: #6B7280;
  --sv-accent: #2563EB;
  --sv-accent-soft: #EFF6FF;
  --sv-success-bg: #ECFDF5;
  --sv-success-fg: #047857;
  --sv-warn-bg: #FFFBEB;
  --sv-warn-fg: #B45309;
  --sv-danger-bg: #FEF2F2;
  --sv-danger-fg: #B91C1C;
  --sv-radius-sm: 2px;
  --sv-radius-md: 4px;
}
@media (prefers-color-scheme: dark) {
  :root {
    --sv-canvas: #0F1115;
    --sv-surface: #161920;
    --sv-surface-muted: #1E222B;
    --sv-border: #2A2F3A;
    --sv-text: #F3F4F6;
    --sv-text-muted: #9CA3AF;
    --sv-accent: #3B82F6;
    --sv-accent-soft: #1E293B;
    --sv-success-bg: #064E3B;
    --sv-success-fg: #6EE7B7;
    --sv-warn-bg: #78350F;
    --sv-warn-fg: #FCD34D;
    --sv-danger-bg: #7F1D1D;
    --sv-danger-fg: #FCA5A5;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 16px;
  background: var(--sv-canvas);
  color: var(--sv-text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
  font-size: 14px;
  line-height: 1.45;
}
.sv-shell {
  background: var(--sv-surface);
  border: 1px solid var(--sv-border);
  border-radius: var(--sv-radius-md);
  overflow: hidden;
}
.sv-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--sv-border);
}
.sv-title-wrap { display: flex; align-items: baseline; gap: 8px; }
.sv-title { margin: 0; font-size: 15px; font-weight: 600; }
.sv-subtitle { color: var(--sv-text-muted); font-size: 12px; }
.sv-controls { display: flex; align-items: center; gap: 8px; }
.sv-input {
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--sv-border);
  border-radius: var(--sv-radius-sm);
  background: var(--sv-canvas);
  color: var(--sv-text);
  font-size: 13px;
}
.sv-btn {
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--sv-border);
  border-radius: var(--sv-radius-sm);
  background: var(--sv-surface);
  color: var(--sv-text);
  font-size: 12px;
  cursor: pointer;
}
.sv-btn-primary {
  border-color: var(--sv-accent);
  background: var(--sv-accent);
  color: #FFFFFF;
}
.sv-table-wrap { width: 100%; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; }
th, td {
  padding: 9px 14px;
  border-bottom: 1px solid var(--sv-border);
  white-space: nowrap;
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
}
th {
  background: var(--sv-surface-muted);
  color: var(--sv-text-muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}
tbody tr:hover { background: var(--sv-accent-soft); cursor: pointer; }
.sv-badge {
  display: inline-block;
  padding: 1px 6px;
  border-radius: var(--sv-radius-sm);
  font-size: 12px;
  font-weight: 500;
  background: var(--sv-surface-muted);
}
.sv-badge-ok { background: var(--sv-success-bg); color: var(--sv-success-fg); }
.sv-badge-warn { background: var(--sv-warn-bg); color: var(--sv-warn-fg); }
.sv-badge-err { background: var(--sv-danger-bg); color: var(--sv-danger-fg); }
.sv-kv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1px;
  background: var(--sv-border);
}
.sv-kv-cell { background: var(--sv-surface); padding: 12px 16px; }
.sv-kv-key { color: var(--sv-text-muted); font-size: 12px; margin-bottom: 4px; }
.sv-kv-val { font-size: 14px; word-break: break-word; font-family: ui-monospace, SFMono-Regular, monospace; }
.sv-timeline { list-style: none; margin: 0; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.sv-timeline-item {
  position: relative;
  padding: 10px 14px;
  border: 1px solid var(--sv-border);
  border-left: 3px solid var(--sv-accent);
  border-radius: var(--sv-radius-sm);
  background: var(--sv-canvas);
}
.sv-timeline-meta { display: flex; justify-content: space-between; color: var(--sv-text-muted); font-size: 12px; margin-bottom: 4px; }
.sv-empty { padding: 32px 16px; text-align: center; color: var(--sv-text-muted); }
.sv-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(380px, 92vw);
  background: var(--sv-surface);
  border-left: 1px solid var(--sv-border);
  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.12);
  display: none;
  flex-direction: column;
  z-index: 20;
}
.sv-drawer.open { display: flex; }
.sv-drawer-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--sv-border);
}
.sv-drawer-body { padding: 12px 16px; overflow-y: auto; flex: 1; }
.sv-footer {
  display: flex;
  justify-content: space-between;
  padding: 8px 16px;
  color: var(--sv-text-muted);
  font-size: 12px;
  background: var(--sv-surface-muted);
}
`.trim();

const SANDBOX_CLIENT_SCRIPT = `
(function () {
  var el = document.getElementById('svadmin-mcp-payload');
  if (!el) return;
  var state = JSON.parse(el.textContent || '{}');
  var root = document.getElementById('svadmin-app');
  var drawer = document.getElementById('svadmin-drawer');
  var drawerBody = document.getElementById('svadmin-drawer-body');
  var drawerClose = document.getElementById('svadmin-drawer-close');
  var filterText = '';
  var sortKey = '';
  var sortDir = 1;
  var rpcId = 1;

  function postHostRpc(method, params) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ jsonrpc: '2.0', id: rpcId++, method: method, params: params || {} }, '*');
    }
  }

  function badgeClass(val) {
    var s = String(val).toLowerCase();
    if (['active', 'published', 'healthy', 'success', 'approved', 'paid', 'true'].indexOf(s) >= 0) return 'sv-badge sv-badge-ok';
    if (['draft', 'pending', 'warning', 'processing'].indexOf(s) >= 0) return 'sv-badge sv-badge-warn';
    if (['error', 'failed', 'rejected', 'deleted', 'blocked', 'false'].indexOf(s) >= 0) return 'sv-badge sv-badge-err';
    return 'sv-badge';
  }

  function formatCell(val) {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  function openDrawer(record) {
    if (!drawer || !drawerBody) return;
    drawerBody.textContent = '';
    var keys = Object.keys(record || {});
    keys.forEach(function (k) {
      var wrap = document.createElement('div');
      wrap.style.padding = '8px 0';
      wrap.style.borderBottom = '1px solid var(--sv-border)';
      var keyEl = document.createElement('div');
      keyEl.className = 'sv-kv-key';
      keyEl.textContent = k;
      var valEl = document.createElement('div');
      valEl.className = 'sv-kv-val';
      valEl.textContent = formatCell(record[k]);
      wrap.appendChild(keyEl);
      wrap.appendChild(valEl);
      drawerBody.appendChild(wrap);
    });
    drawer.classList.add('open');
    postHostRpc('ui/notifications/selectionChanged', { resource: state.resource, record: record });
  }

  if (drawerClose && drawer) {
    drawerClose.addEventListener('click', function () { drawer.classList.remove('open'); });
  }

  function renderTable() {
    var container = document.getElementById('svadmin-view-body');
    if (!container) return;
    container.textContent = '';
    var rows = Array.isArray(state.records) ? state.records.slice() : [];
    if (filterText) {
      var q = filterText.toLowerCase();
      rows = rows.filter(function (r) { return JSON.stringify(r).toLowerCase().indexOf(q) >= 0; });
    }
    if (sortKey) {
      rows.sort(function (a, b) {
        var av = formatCell(a[sortKey]);
        var bv = formatCell(b[sortKey]);
        return av.localeCompare(bv, undefined, { numeric: true }) * sortDir;
      });
    }
    if (rows.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'sv-empty';
      empty.textContent = 'No matching records';
      container.appendChild(empty);
      return;
    }
    var colMap = {};
    var cols = [];
    if (Array.isArray(state.fields) && state.fields.length > 0) {
      state.fields.forEach(function (f) { colMap[f.key] = f.label || f.key; cols.push(f.key); });
    } else {
      rows.forEach(function (r) {
        Object.keys(r || {}).forEach(function (k) {
          if (!colMap[k] && cols.length < 10) { colMap[k] = k; cols.push(k); }
        });
      });
    }
    var wrap = document.createElement('div');
    wrap.className = 'sv-table-wrap';
    var table = document.createElement('table');
    var thead = document.createElement('thead');
    var trHead = document.createElement('tr');
    cols.forEach(function (col) {
      var th = document.createElement('th');
      var arrow = sortKey === col ? (sortDir === 1 ? ' ↑' : ' ↓') : '';
      th.textContent = (colMap[col] || col) + arrow;
      th.addEventListener('click', function () {
        if (sortKey === col) sortDir = -sortDir;
        else { sortKey = col; sortDir = 1; }
        renderTable();
      });
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    rows.forEach(function (row) {
      var tr = document.createElement('tr');
      cols.forEach(function (col) {
        var td = document.createElement('td');
        var raw = row[col];
        if (col === 'status' || col === 'state' || typeof raw === 'boolean') {
          var badge = document.createElement('span');
          badge.className = badgeClass(raw);
          badge.textContent = formatCell(raw);
          td.appendChild(badge);
        } else {
          td.textContent = formatCell(raw);
        }
        tr.appendChild(td);
      });
      tr.addEventListener('click', function () { openDrawer(row); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    container.appendChild(wrap);
  }

  var searchInput = document.getElementById('svadmin-filter');
  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      filterText = e.target.value || '';
      renderTable();
    });
  }

  var refreshBtn = document.getElementById('svadmin-refresh');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', function () {
      if (state.kind === 'diagnostics') {
        postHostRpc('tools/call', { name: 'svadmin_getDiagnostics', arguments: {} });
      } else if (state.resource) {
        postHostRpc('tools/call', {
          name: 'svadmin_getList',
          arguments: { resource: state.resource, page: state.page || 1, pageSize: state.pageSize || 10 }
        });
      }
    });
  }

  if (state.kind === 'table') {
    renderTable();
  }
  postHostRpc('ui/initialize', { protocolVersion: '2026-01', viewKind: state.kind, resource: state.resource || null });
})();
`.trim();

function renderBodyMarkup(payload: MCPAppSnapshotPayload): string {
  if (payload.kind === 'detail') {
    const entries = Object.entries(payload.record ?? {});
    if (entries.length === 0) {
      return '<div class="sv-empty">Record is empty</div>';
    }
    const cells = entries
      .map(([key, val]) => {
        const text = val === null || val === undefined
          ? '—'
          : typeof val === 'object'
            ? JSON.stringify(val)
            : String(val);
        return `<div class="sv-kv-cell"><div class="sv-kv-key">${escapeHtml(key)}</div><div class="sv-kv-val">${escapeHtml(text)}</div></div>`;
      })
      .join('');
    return `<div class="sv-kv-grid">${cells}</div>`;
  }

  if (payload.kind === 'audit-timeline') {
    const items = payload.records ?? [];
    if (items.length === 0) {
      return '<div class="sv-empty">No audit events recorded</div>';
    }
    const listItems = items
      .map((entry) => {
        const action = escapeHtml(String(entry['action'] ?? entry['type'] ?? 'event'));
        const actor = escapeHtml(String(entry['userName'] ?? entry['userId'] ?? entry['actor'] ?? 'system'));
        const time = escapeHtml(String(entry['createdAt'] ?? entry['timestamp'] ?? ''));
        const summary = escapeHtml(
          typeof entry['details'] === 'string'
            ? entry['details']
            : JSON.stringify(entry['details'] ?? entry),
        );
        return `<li class="sv-timeline-item"><div class="sv-timeline-meta"><strong>${action} · ${actor}</strong><span>${time}</span></div><div>${summary}</div></li>`;
      })
      .join('');
    return `<ul class="sv-timeline">${listItems}</ul>`;
  }

  if (payload.kind === 'diagnostics') {
    const diagObj = payload.diagnostics && typeof payload.diagnostics === 'object'
      ? (payload.diagnostics as Record<string, unknown>)
      : { summary: payload.diagnostics };
    const cells = Object.entries(diagObj)
      .map(([key, val]) => {
        const text = typeof val === 'object' ? JSON.stringify(val) : String(val ?? '—');
        return `<div class="sv-kv-cell"><div class="sv-kv-key">${escapeHtml(key)}</div><div class="sv-kv-val">${escapeHtml(text)}</div></div>`;
      })
      .join('');
    return `<div class="sv-kv-grid">${cells}</div>`;
  }

  return '<div id="svadmin-view-body"></div>';
}

/**
 * 构建符合 SEP-1865 安全模型与 SVAdmin 现代视觉契约的自包含 HTML 文档。
 */
export function renderMCPAppHtml(
  payload: MCPAppSnapshotPayload,
  brandTitle = 'SVAdmin',
): string {
  const safeTitle = escapeHtml(payload.title);
  const safeBrand = escapeHtml(brandTitle);
  const safeSubtitle = payload.subtitle ? escapeHtml(payload.subtitle) : '';
  const totalCount = payload.total ?? payload.records?.length ?? (payload.record ? 1 : 0);
  const showSearch = payload.kind === 'table';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${MCP_APP_CSP}">
  <title>${safeBrand} · ${safeTitle}</title>
  <style>${MODERN_SVADMIN_CSS}</style>
</head>
<body>
  <main id="svadmin-app" class="sv-shell" data-svadmin-mcp-view="${escapeHtml(payload.kind)}">
    <header class="sv-toolbar">
      <div class="sv-title-wrap">
        <h1 class="sv-title">${safeTitle}</h1>
        ${safeSubtitle ? `<span class="sv-subtitle">${safeSubtitle}</span>` : ''}
      </div>
      <div class="sv-controls">
        ${showSearch ? '<input id="svadmin-filter" class="sv-input" type="search" placeholder="Filter rows…" aria-label="Filter rows">' : ''}
        <button id="svadmin-refresh" class="sv-btn" type="button">Refresh</button>
      </div>
    </header>
    ${renderBodyMarkup(payload)}
    <footer class="sv-footer">
      <span>${safeBrand} MCP-App (${escapeHtml(payload.kind)})</span>
      <span>Total: ${totalCount} · ${escapeHtml(payload.generatedAt)}</span>
    </footer>
  </main>
  <aside id="svadmin-drawer" class="sv-drawer" aria-label="Record detail drawer">
    <div class="sv-drawer-head">
      <strong>Record Inspector</strong>
      <button id="svadmin-drawer-close" class="sv-btn" type="button">Close</button>
    </div>
    <div id="svadmin-drawer-body" class="sv-drawer-body"></div>
  </aside>
  <script id="svadmin-mcp-payload" type="application/json">${serializeScriptSafeJson(payload)}</script>
  <script>${SANDBOX_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

export interface MCPAppRegistry {
  recordSnapshot(idHint: string, payload: Omit<MCPAppSnapshotPayload, 'generatedAt'>): string;
  recordSurfaceSnapshot(idHint: string, payload: Omit<MCPSurfaceSnapshotPayload, 'generatedAt'>): string;
  listResources(): MCPResourceDescriptor[];
  listResourceTemplates(): MCPResourceTemplateDescriptor[];
  readResource(uri: string): Promise<MCPResourceContent>;
}

export function createMCPAppRegistry(options: {
  readonly dataProvider: DataProvider;
  readonly resources: readonly string[];
  readonly resourceDefinitions?: readonly ResourceDefinition[];
  readonly getDiagnosticsPayload: () => Promise<unknown>;
  readonly mcpApps?: MCPAppsOptions;
}): MCPAppRegistry {
  const maxSnapshots = Math.max(4, Math.min(512, options.mcpApps?.maxSnapshots ?? 64));
  const brandTitle = options.mcpApps?.brandTitle ?? 'SVAdmin';
  const allowedResources = new Set(options.resources);
  const definitionsByName = new Map(
    (options.resourceDefinitions ?? []).map((def) => [def.name, def]),
  );
  const snapshots = new Map<string, MCPAppSnapshotPayload>();
  const surfaceSnapshots = new Map<string, MCPSurfaceSnapshotPayload>();
  let sequence = 0;

  function toResourceContent(uri: string, payload: MCPAppSnapshotPayload): MCPResourceContent {
    return {
      uri,
      mimeType: MCP_APP_MIME_TYPE,
      text: renderMCPAppHtml(payload, brandTitle),
      _meta: {
        ui: {
          csp: MCP_APP_CSP,
          permissions: [],
        },
      },
    };
  }

  return {
    recordSnapshot(idHint, payload) {
      sequence += 1;
      const safeHint = idHint.replace(/[^A-Za-z0-9_-]/gu, '-').slice(0, 48) || 'view';
      const uri = `ui://svadmin/snapshots/${safeHint}-${sequence}`;
      if (snapshots.size >= maxSnapshots) {
        const oldestKey = snapshots.keys().next().value;
        if (oldestKey !== undefined) snapshots.delete(oldestKey);
      }
      snapshots.set(uri, { ...payload, generatedAt: new Date().toISOString() });
      return uri;
    },
    recordSurfaceSnapshot(idHint, payload) {
      sequence += 1;
      const safeHint = idHint.replace(/[^A-Za-z0-9_-]/gu, '-').slice(0, 48) || 'surface';
      const uri = `ui://svadmin/surfaces/${safeHint}-${sequence}`;
      if (surfaceSnapshots.size >= maxSnapshots) {
        const oldestKey = surfaceSnapshots.keys().next().value;
        if (oldestKey !== undefined) surfaceSnapshots.delete(oldestKey);
      }
      surfaceSnapshots.set(uri, { ...payload, generatedAt: new Date().toISOString() });
      return uri;
    },

    listResources() {
      const staticResources: MCPResourceDescriptor[] = [
        {
          uri: 'ui://svadmin/diagnostics',
          name: `${brandTitle} Runtime Diagnostics`,
          description: 'Interactive SVAdmin runtime health, provider matrix, and diagnostic inspector',
          mimeType: MCP_APP_MIME_TYPE,
        },
        ...options.resources.map((resource): MCPResourceDescriptor => {
          const def = definitionsByName.get(resource);
          const label = def?.label ?? resource;
          return {
            uri: `ui://svadmin/resources/${encodeURIComponent(resource)}/list`,
            name: `${label} Table View`,
            description: `Interactive SVAdmin table and detail inspector for resource "${resource}"`,
            mimeType: MCP_APP_MIME_TYPE,
          };
        }),
      ];
      return staticResources;
    },

    listResourceTemplates() {
      return [
        {
          uriTemplate: 'ui://svadmin/resources/{resource}/list',
          name: 'SVAdmin Resource Table',
          description: 'Sandboxed modern SVAdmin data table with search, sorting, and detail drawer',
          mimeType: MCP_APP_MIME_TYPE,
        },
        {
          uriTemplate: 'ui://svadmin/resources/{resource}/record/{id}',
          name: 'SVAdmin Record Detail',
          description: 'Sandboxed modern SVAdmin key-value record inspector',
          mimeType: MCP_APP_MIME_TYPE,
        },
        {
          uriTemplate: 'ui://svadmin/resources/{resource}/audit',
          name: 'SVAdmin Audit Timeline',
          description: 'Sandboxed modern SVAdmin chronological audit timeline view',
          mimeType: MCP_APP_MIME_TYPE,
        },
        {
          uriTemplate: 'ui://svadmin/surfaces/{id}',
          name: 'SVAdmin Generative Surface',
          description: 'Sandboxed SEP-1865 interactive Generative Surface compiled from SurfaceSpec',
          mimeType: MCP_APP_MIME_TYPE,
        },
      ];
    },

    async readResource(uri: string): Promise<MCPResourceContent> {
      if (typeof uri !== 'string' || !uri.startsWith('ui://svadmin/')) {
        throw new Error(`Unsupported MCP-App URI: ${uri}`);
      }

      const cachedSurface = surfaceSnapshots.get(uri);
      if (cachedSurface) {
        return {
          uri,
          mimeType: MCP_APP_MIME_TYPE,
          text: renderSurfaceMCPAppHtml(cachedSurface, brandTitle),
          _meta: { ui: { csp: MCP_APP_CSP, permissions: [] } },
        };
      }

      const cached = snapshots.get(uri);
      if (cached) {
        return toResourceContent(uri, cached);
      }

      if (uri === 'ui://svadmin/diagnostics') {
        const diag = await options.getDiagnosticsPayload();
        return toResourceContent(uri, {
          kind: 'diagnostics',
          title: 'Runtime Diagnostics',
          subtitle: 'Live provider & health snapshot',
          diagnostics: diag,
          generatedAt: new Date().toISOString(),
        });
      }

      const parsedUrl = new URL(uri);
      const segments = parsedUrl.pathname.split('/').filter(Boolean).map((s) => decodeURIComponent(s));
      // ui://svadmin/resources/{resource}/list | record/{id} | audit
      if (segments[0] === 'resources' && segments[1]) {
        const resource = segments[1];
        if (!allowedResources.has(resource)) {
          throw new Error(`Unauthorized resource access: ${resource} is not exposed.`);
        }
        const def = definitionsByName.get(resource);
        const label = def?.label ?? resource;
        const fields = projectFieldMeta(def);
        const subroute = segments[2] ?? 'list';

        if (subroute === 'list') {
          const page = Math.max(1, Number.parseInt(parsedUrl.searchParams.get('page') ?? '1', 10) || 1);
          const pageSize = Math.max(1, Math.min(100, Number.parseInt(parsedUrl.searchParams.get('pageSize') ?? '20', 10) || 20));
          const listRes = await options.dataProvider.getList({
            resource,
            pagination: { current: page, pageSize },
          });
          const safeRows = listRes.data.map((row) => projectSafeRecord(row as Record<string, unknown>, def));
          return toResourceContent(uri, {
            kind: 'table',
            title: label,
            subtitle: `Page ${page} (${safeRows.length} of ${listRes.total})`,
            resource,
            ...(fields ? { fields } : {}),
            records: safeRows,
            total: listRes.total,
            page,
            pageSize,
            generatedAt: new Date().toISOString(),
          });
        }

        if (subroute === 'record' && segments[3]) {
          const recordId = segments[3];
          const oneRes = await options.dataProvider.getOne({ resource, id: recordId });
          const safeRec = projectSafeRecord(oneRes.data as Record<string, unknown>, def);
          return toResourceContent(uri, {
            kind: 'detail',
            title: `${label} #${recordId}`,
            subtitle: `Resource: ${resource}`,
            resource,
            ...(fields ? { fields } : {}),
            record: safeRec,
            total: 1,
            generatedAt: new Date().toISOString(),
          });
        }

        if (subroute === 'audit') {
          const listRes = await options.dataProvider.getList({
            resource,
            pagination: { current: 1, pageSize: 25 },
          });
          const safeRows = listRes.data.map((row) => projectSafeRecord(row as Record<string, unknown>, def));
          return toResourceContent(uri, {
            kind: 'audit-timeline',
            title: `${label} Timeline`,
            subtitle: `Latest ${safeRows.length} entries`,
            resource,
            records: safeRows,
            total: listRes.total,
            generatedAt: new Date().toISOString(),
          });
        }
      }

      throw new Error(`MCP-App resource not found: ${uri}`);
    },
  };
}
