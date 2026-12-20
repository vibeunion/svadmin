/**
 * SEP-1865 Surface-to-MCP-App 编译器。
 *
 * 将已通过校验的 `SurfaceSpec`（含容器嵌套、指标卡、数据表、柱/折线/饼/漏斗/仪表盘与受控表单）
 * 及已解析的数据源结果，直接编译为零外部依赖、符合 `MCP_APP_CSP` 沙箱约束的自包含交互式 HTML 视图，
 * 可通过 `ui://svadmin/surfaces/{id}` 在 Claude Desktop、Cursor、ChatGPT、VS Code Copilot 等宿主中渲染。
 */
const SURFACE_APP_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;" as const;

function escapeSurfaceHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function serializeSurfaceJson(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

export interface MCPSurfaceWidgetSpec {
  readonly id: string;
  readonly type: string;
  readonly binding?: {
    readonly sourceId: string;
    readonly pointer: string;
  };
  readonly props: Readonly<Record<string, unknown>>;
  readonly layout?: {
    readonly span?: number;
  };
  readonly visibleWhen?: {
    readonly param: string;
    readonly operator?: string;
    readonly value?: unknown;
  };
}

export interface MCPSurfaceSpecLike {
  readonly title?: string;
  readonly widgets: readonly MCPSurfaceWidgetSpec[];
  readonly dataSources?: readonly {
    readonly id: string;
    readonly type: string;
    readonly resource: string;
  }[];
}

export interface MCPSurfaceSnapshotPayload {
  readonly title: string;
  readonly subtitle?: string;
  readonly spec: MCPSurfaceSpecLike;
  /** 按 `sourceId` 映射的数据源快照：`{ items?: Record<string, unknown>[], total?: number }` 或单条记录对象。 */
  readonly resolvedData: Readonly<Record<string, unknown>>;
  readonly initialParams?: Readonly<Record<string, string | number | boolean | null>>;
  readonly generatedAt: string;
}

const SURFACE_MCP_CSS = `
:root {
  color-scheme: light dark;
  --sv-canvas: #F7F8FA;
  --sv-surface: #FFFFFF;
  --sv-surface-muted: #F1F3F6;
  --sv-border: #E5E7EB;
  --sv-text: #111827;
  --sv-text-muted: #6B7280;
  --sv-accent: #165DFF;
  --sv-accent-soft: #E8F3FF;
  --sv-radius: 6px;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --sv-canvas: #0F1115;
    --sv-surface: #171A21;
    --sv-surface-muted: #1F2430;
    --sv-border: #2B3140;
    --sv-text: #F3F4F6;
    --sv-text-muted: #9CA3AF;
    --sv-accent: #3C7EFF;
    --sv-accent-soft: #1E293B;
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --sv-canvas: #0F1115;
  --sv-surface: #171A21;
  --sv-surface-muted: #1F2430;
  --sv-border: #2B3140;
  --sv-text: #F3F4F6;
  --sv-text-muted: #9CA3AF;
  --sv-accent: #3C7EFF;
  --sv-accent-soft: #1E293B;
}
:root[data-theme="light"] {
  color-scheme: light;
  --sv-canvas: #F7F8FA;
  --sv-surface: #FFFFFF;
  --sv-surface-muted: #F1F3F6;
  --sv-border: #E5E7EB;
  --sv-text: #111827;
  --sv-text-muted: #6B7280;
  --sv-accent: #165DFF;
  --sv-accent-soft: #E8F3FF;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 16px;
  background: var(--sv-canvas);
  color: var(--sv-text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
  font-size: 13px;
  line-height: 1.45;
}
.sv-surf-shell {
  background: var(--sv-surface);
  border: 1px solid var(--sv-border);
  border-radius: var(--sv-radius);
  overflow: hidden;
}
.sv-surf-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--sv-border);
}
.sv-surf-title { margin: 0; font-size: 15px; font-weight: 600; }
.sv-surf-sub { color: var(--sv-text-muted); font-size: 12px; }
.sv-surf-params {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 16px;
  background: var(--sv-surface-muted);
  border-bottom: 1px solid var(--sv-border);
  font-size: 12px;
}
.sv-surf-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--sv-accent-soft);
  color: var(--sv-accent);
  font-weight: 500;
}
.sv-surf-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;
  padding: 16px;
}
.sv-card {
  border: 1px solid var(--sv-border);
  border-radius: var(--sv-radius);
  padding: 12px;
  background: var(--sv-surface);
}
.sv-card-title { margin: 0 0 8px; font-size: 13px; font-weight: 600; }
.sv-metric-val { font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }
.sv-bar-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; cursor: pointer; }
.sv-bar-track { flex: 1; height: 10px; background: var(--sv-surface-muted); border-radius: 999px; overflow: hidden; }
.sv-bar-fill { height: 100%; background: var(--sv-accent); border-radius: 999px; }
.sv-tabs-nav { display: flex; gap: 6px; border-bottom: 1px solid var(--sv-border); padding-bottom: 8px; margin-bottom: 10px; }
.sv-tab-btn {
  padding: 4px 10px;
  border: 1px solid var(--sv-border);
  border-radius: 4px;
  background: var(--sv-surface-muted);
  color: var(--sv-text);
  font-size: 12px;
  cursor: pointer;
}
.sv-tab-btn.active { background: var(--sv-accent); border-color: var(--sv-accent); color: #fff; }
.sv-split { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
table { width: 100%; border-collapse: collapse; font-size: 12px; }
th, td { padding: 7px 10px; border-bottom: 1px solid var(--sv-border); text-align: left; }
th { background: var(--sv-surface-muted); color: var(--sv-text-muted); font-weight: 600; }
tbody tr:hover { background: var(--sv-accent-soft); cursor: pointer; }
.sv-foot {
  display: flex;
  justify-content: space-between;
  padding: 8px 16px;
  border-top: 1px solid var(--sv-border);
  background: var(--sv-surface-muted);
  color: var(--sv-text-muted);
  font-size: 11px;
}
@media (max-width: 720px) {
  .sv-card { grid-column: span 12 !important; }
  .sv-split { grid-template-columns: 1fr; }
}
`.trim();

const SURFACE_MCP_CLIENT_SCRIPT = `
(function () {
  var el = document.getElementById('svadmin-surface-payload');
  if (!el) return;
  var payload = JSON.parse(el.textContent || '{}');
  var spec = payload.spec || { widgets: [] };
  var dataMap = payload.resolvedData || {};
  var params = Object.assign({}, payload.initialParams || {});
  var activeTabs = {};
  var rpcId = 1;
  var lastReportedW = 0;
  var lastReportedH = 0;

  function postHostRpc(method, rpcParams) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ jsonrpc: '2.0', id: rpcId++, method: method, params: rpcParams || {} }, '*');
    }
  }

  function replyHostRpc(reqId, result) {
    if (reqId !== undefined && reqId !== null && window.parent && window.parent !== window) {
      window.parent.postMessage({ jsonrpc: '2.0', id: reqId, result: result }, '*');
    }
  }

  function applyHostTheme(rawTheme) {
    var next = rawTheme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    return next;
  }

  function reportSize() {
    var shell = document.getElementById('svadmin-surface-app') || document.body;
    if (!shell) return;
    var rect = shell.getBoundingClientRect ? shell.getBoundingClientRect() : { width: 0, height: 0 };
    var w = Math.max(Math.ceil(rect.width || 0), document.documentElement.scrollWidth || 0);
    var h = Math.max(Math.ceil(rect.height || 0), document.documentElement.scrollHeight || 0);
    if (w === lastReportedW && h === lastReportedH) return;
    lastReportedW = w;
    lastReportedH = h;
    postHostRpc('ui/notifications/sizeChanged', { width: w, height: h });
  }

  function resolveBinding(binding) {
    if (!binding || !binding.sourceId) return undefined;
    var root = dataMap[binding.sourceId];
    if (root === undefined || root === null) return undefined;
    var ptr = binding.pointer || '';
    if (!ptr) return root;
    var parts = ptr.split('/').filter(Boolean);
    var cur = root;
    for (var i = 0; i < parts.length; i++) {
      if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function evalVisible(cond) {
    if (!cond || !cond.param) return true;
    var cur = params[cond.param];
    var op = cond.operator || 'truthy';
    if (op === 'truthy') return cur !== undefined && cur !== null && cur !== '' && cur !== false && cur !== 0;
    if (op === 'falsy') return cur === undefined || cur === null || cur === '' || cur === false || cur === 0;
    if (op === 'eq') return cur === cond.value;
    if (op === 'neq') return cur !== cond.value;
    return true;
  }

  var byId = {};
  var claimed = {};
  (spec.widgets || []).forEach(function (w) { byId[w.id] = w; });
  (spec.widgets || []).forEach(function (w) {
    var p = w.props || {};
    if (w.type === 'tabs-container' && Array.isArray(p.tabs)) {
      p.tabs.forEach(function (t) { (t.widgetIds || []).forEach(function (cid) { claimed[cid] = true; }); });
    } else if (w.type === 'collapse-container' && Array.isArray(p.panels)) {
      p.panels.forEach(function (pan) { (pan.widgetIds || []).forEach(function (cid) { claimed[cid] = true; }); });
    } else if (w.type === 'split-container') {
      (p.leftWidgetIds || []).forEach(function (cid) { claimed[cid] = true; });
      (p.rightWidgetIds || []).forEach(function (cid) { claimed[cid] = true; });
    }
  });

  function setParam(key, val) {
    params[key] = val;
    postHostRpc('ui/notifications/paramsChanged', { params: params });
    renderAll();
  }

  function renderWidget(w, depth) {
    if (!w || depth > 3 || !evalVisible(w.visibleWhen)) return null;
    var card = document.createElement('section');
    card.className = 'sv-card';
    card.setAttribute('data-surface-widget', w.type);
    card.setAttribute('data-widget-id', w.id);
    var span = (w.layout && w.layout.span) ? Math.max(1, Math.min(12, Number(w.layout.span))) : 12;
    card.style.gridColumn = 'span ' + span;
    var p = w.props || {};
    if (p.title || p.label) {
      var h = document.createElement('h3');
      h.className = 'sv-card-title';
      h.textContent = String(p.title || p.label);
      card.appendChild(h);
    }

    var bound = resolveBinding(w.binding);

    if (w.type === 'metric' || w.type === 'gauge-chart') {
      var mv = document.createElement('div');
      mv.className = 'sv-metric-val';
      var unit = p.unit ? ' ' + String(p.unit) : '';
      mv.textContent = (bound === undefined || bound === null ? '—' : String(bound)) + unit;
      card.appendChild(mv);
      return card;
    }

    if (w.type === 'callout') {
      var body = document.createElement('p');
      body.style.margin = '0';
      body.textContent = String(p.body || '');
      card.appendChild(body);
      return card;
    }

    if (w.type === 'tabs-container' && Array.isArray(p.tabs)) {
      var curTab = activeTabs[w.id] || p.defaultTab || (p.tabs[0] && p.tabs[0].key);
      var nav = document.createElement('div');
      nav.className = 'sv-tabs-nav';
      p.tabs.forEach(function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sv-tab-btn' + (t.key === curTab ? ' active' : '');
        btn.textContent = String(t.label || t.key);
        btn.addEventListener('click', function () {
          activeTabs[w.id] = t.key;
          renderAll();
        });
        nav.appendChild(btn);
      });
      card.appendChild(nav);
      var selected = p.tabs.filter(function (t) { return t.key === curTab; })[0] || p.tabs[0];
      if (selected) {
        if (selected.summary) {
          var sum = document.createElement('p');
          sum.textContent = String(selected.summary);
          card.appendChild(sum);
        }
        (selected.widgetIds || []).forEach(function (cid) {
          var childNode = renderWidget(byId[cid], depth + 1);
          if (childNode) card.appendChild(childNode);
        });
      }
      return card;
    }

    if (w.type === 'split-container') {
      var split = document.createElement('div');
      split.className = 'sv-split';
      var leftCol = document.createElement('div');
      var rightCol = document.createElement('div');
      (p.leftWidgetIds || []).forEach(function (cid) {
        var cn = renderWidget(byId[cid], depth + 1);
        if (cn) leftCol.appendChild(cn);
      });
      (p.rightWidgetIds || []).forEach(function (cid) {
        var cn = renderWidget(byId[cid], depth + 1);
        if (cn) rightCol.appendChild(cn);
      });
      split.appendChild(leftCol);
      split.appendChild(rightCol);
      card.appendChild(split);
      return card;
    }

    if (w.type === 'collapse-container' && Array.isArray(p.panels)) {
      p.panels.forEach(function (pan) {
        var det = document.createElement('details');
        det.open = true;
        det.style.marginBottom = '8px';
        var sumEl = document.createElement('summary');
        sumEl.style.fontWeight = '600';
        sumEl.style.cursor = 'pointer';
        sumEl.textContent = String(pan.title || pan.key);
        det.appendChild(sumEl);
        if (pan.body) {
          var pb = document.createElement('p');
          pb.textContent = String(pan.body);
          det.appendChild(pb);
        }
        (pan.widgetIds || []).forEach(function (cid) {
          var cn = renderWidget(byId[cid], depth + 1);
          if (cn) det.appendChild(cn);
        });
        card.appendChild(det);
      });
      return card;
    }

    if (Array.isArray(bound)) {
      var labelKey = String(p.xField || p.labelField || p.stageField || p.indicatorField || 'label');
      var valKey = String(p.yField || p.valueField || p.barField || (Array.isArray(p.valueFields) && p.valueFields[0]) || '');
      if (valKey && w.type !== 'table') {
        var maxV = 1;
        bound.forEach(function (r) {
          var nv = Number(r && r[valKey]) || 0;
          if (nv > maxV) maxV = nv;
        });
        bound.forEach(function (r) {
          if (!r || typeof r !== 'object') return;
          var rowEl = document.createElement('div');
          rowEl.className = 'sv-bar-row';
          var lbl = document.createElement('span');
          lbl.style.width = '110px';
          lbl.textContent = String(r[labelKey] !== undefined ? r[labelKey] : '—');
          var track = document.createElement('div');
          track.className = 'sv-bar-track';
          var fill = document.createElement('div');
          fill.className = 'sv-bar-fill';
          var nv = Math.max(0, Number(r[valKey]) || 0);
          fill.style.width = Math.round((nv / maxV) * 100) + '%';
          track.appendChild(fill);
          var numEl = document.createElement('span');
          numEl.textContent = String(nv);
          rowEl.appendChild(lbl);
          rowEl.appendChild(track);
          rowEl.appendChild(numEl);
          rowEl.addEventListener('click', function () {
            setParam(labelKey, r[labelKey] !== undefined ? String(r[labelKey]) : null);
          });
          card.appendChild(rowEl);
        });
        return card;
      }

      var cols = Array.isArray(p.columns)
        ? p.columns.map(function (c) { return typeof c === 'string' ? { field: c, header: c } : c; })
        : Object.keys(bound[0] || {}).slice(0, 6).map(function (k) { return { field: k, header: k }; });
      var tbl = document.createElement('table');
      var thead = document.createElement('thead');
      var trh = document.createElement('tr');
      cols.forEach(function (c) {
        var th = document.createElement('th');
        th.textContent = String(c.header || c.label || c.field);
        trh.appendChild(th);
      });
      thead.appendChild(trh);
      tbl.appendChild(thead);
      var tbody = document.createElement('tbody');
      bound.forEach(function (r) {
        var tr = document.createElement('tr');
        cols.forEach(function (c) {
          var td = document.createElement('td');
          var v = r && r[c.field];
          td.textContent = v === undefined || v === null ? '—' : String(v);
          tr.appendChild(td);
        });
        tr.addEventListener('click', function () {
          postHostRpc('ui/notifications/selectionChanged', { widgetId: w.id, record: r });
        });
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      card.appendChild(tbl);
      return card;
    }

    if (bound && typeof bound === 'object') {
      Object.keys(bound).forEach(function (k) {
        var line = document.createElement('div');
        line.textContent = k + ': ' + String(bound[k]);
        card.appendChild(line);
      });
    }
    return card;
  }

  function renderParamsBar() {
    var bar = document.getElementById('svadmin-surface-params');
    if (!bar) return;
    bar.textContent = '';
    var keys = Object.keys(params).filter(function (k) { return params[k] !== null && params[k] !== undefined && params[k] !== ''; });
    if (keys.length === 0) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    keys.forEach(function (k) {
      var chip = document.createElement('span');
      chip.className = 'sv-surf-chip';
      chip.textContent = '$params.' + k + ' = ' + String(params[k]);
      bar.appendChild(chip);
    });
  }

  function renderAll() {
    renderParamsBar();
    var grid = document.getElementById('svadmin-surface-grid');
    if (!grid) return;
    grid.textContent = '';
    (spec.widgets || []).forEach(function (w) {
      if (claimed[w.id]) return;
      var node = renderWidget(w, 1);
      if (node) grid.appendChild(node);
    });
    reportSize();
  }

  window.addEventListener('message', function (ev) {
    var msg = ev && ev.data;
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return;
    var p = (msg.params && typeof msg.params === 'object') ? msg.params : {};
    if (msg.method === 'ui/themeChanged' || msg.method === 'notifications/themeChanged') {
      var applied = applyHostTheme(p.theme || p.colorScheme);
      replyHostRpc(msg.id, { ok: true, theme: applied });
    } else if (msg.method === 'ui/updateData') {
      if (p.resolvedData && typeof p.resolvedData === 'object') {
        Object.keys(p.resolvedData).forEach(function (k) {
          if (k !== '__proto__' && k !== 'prototype' && k !== 'constructor') {
            dataMap[k] = p.resolvedData[k];
          }
        });
      } else if (typeof p.sourceId === 'string' && p.sourceId !== '__proto__' && p.sourceId !== 'prototype' && p.sourceId !== 'constructor') {
        dataMap[p.sourceId] = p.data;
      }
      renderAll();
      replyHostRpc(msg.id, { ok: true });
    } else if (msg.method === 'ui/setParams') {
      if (p.params && typeof p.params === 'object') {
        Object.keys(p.params).forEach(function (k) {
          if (k !== '__proto__' && k !== 'prototype' && k !== 'constructor') {
            params[k] = p.params[k];
          }
        });
      }
      renderAll();
      replyHostRpc(msg.id, { ok: true, params: params });
    }
  });

  if (typeof ResizeObserver !== 'undefined' && document.body) {
    new ResizeObserver(function () { reportSize(); }).observe(document.body);
  }

  renderAll();
  postHostRpc('ui/initialize', { protocolVersion: '2026-01', viewKind: 'surface', widgetCount: (spec.widgets || []).length });
})();
`.trim();

/**
 * 将已校验的 `SurfaceSpec` 与数据源结果编译为自包含的 SEP-1865 MCP-App HTML 视图。
 */
export function renderSurfaceMCPAppHtml(
  payload: MCPSurfaceSnapshotPayload,
  brandTitle = 'SVAdmin',
): string {
  const safeTitle = escapeSurfaceHtml(payload.title || payload.spec.title || 'Generative Surface');
  const safeBrand = escapeSurfaceHtml(brandTitle);
  const safeSubtitle = payload.subtitle ? escapeSurfaceHtml(payload.subtitle) : '';
  const widgetCount = payload.spec.widgets.length;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${SURFACE_APP_CSP}">
  <title>${safeBrand} · ${safeTitle}</title>
  <style>${SURFACE_MCP_CSS}</style>
</head>
<body>
  <main id="svadmin-surface-app" class="sv-surf-shell" data-svadmin-mcp-view="surface">
    <header class="sv-surf-head">
      <div>
        <h1 class="sv-surf-title">${safeTitle}</h1>
        ${safeSubtitle ? `<span class="sv-surf-sub">${safeSubtitle}</span>` : ''}
      </div>
      <span class="sv-surf-sub">${widgetCount} widgets · SEP-1865 Surface</span>
    </header>
    <div id="svadmin-surface-params" class="sv-surf-params" style="display:none"></div>
    <div id="svadmin-surface-grid" class="sv-surf-grid"></div>
    <footer class="sv-foot">
      <span>${safeBrand} Generative Surface MCP-App</span>
      <span>${escapeSurfaceHtml(payload.generatedAt)}</span>
    </footer>
  </main>
  <script id="svadmin-surface-payload" type="application/json">${serializeSurfaceJson(payload)}</script>
  <script>${SURFACE_MCP_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
