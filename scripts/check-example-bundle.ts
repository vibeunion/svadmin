import { readFile, readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { assertExampleLayoutCss } from './example-layout-contract.js';
import { collectExampleStartupFiles, type Manifest } from './example-bundle-contract.js';

const repositoryRoot = resolve(import.meta.dir, '..');
const outputDirectory = join(repositoryRoot, 'example', 'dist');
const assetsDirectory = join(outputDirectory, 'assets');
const manifestPath = join(outputDirectory, '.vite', 'manifest.json');
// Mermaid 12 bundles a larger ELK layout chunk (1,498,950 bytes) but remains lazy.
// Horizon-67 measured a 1,687,794-byte shared Svelte chunk; Horizon-71 measured 1,797,329 bytes; Horizon-72 measured 1,823,603 bytes; Horizon-73 measured 1,851,448 bytes; Horizon-74 measured 1,898,036 bytes.
// Horizon-75..76 shared Svelte chunk measured 1,951,482 bytes; Horizon-77..78 measured 2,003,293 bytes (+6 ProForm pairs, +8 OpenUI cards, +16 stdlib fns crossing 501, +2 MCP guard cards).
// Horizon-79 (+3 ProForm, +4 OpenUI dual-surface, +8 stdlib, +1 MCP DPoP firewall) measured 2,031,808 bytes.
// Horizon-80 (+3 ProForm, +4 OpenUI dual-surface, +8 stdlib crossing 517, +1 MCP SEP-990/991/2663 firewall) measured 2,058,896 bytes.
// Horizon-81 (+3 ProForm reaching 54 pairs, +4 OpenUI dual-surface crossing 303 total widgets, +8 stdlib reaching 525, +1 MCP SEP-1036/1330/2260/414 firewall) measured 2,086,006 bytes.
// Horizon-82 (+3 ProForm reaching 57 pairs, +4 OpenUI dual-surface reaching 295 Rich / 307 total widgets, +8 stdlib reaching 533, +1 MCP SEP-2164 firewall) measured 2,115,022 bytes.
// Horizon-83 (+3 ProForm reaching 60 pairs, +4 OpenUI dual-surface reaching 299 Rich / 311 total widgets, +8 stdlib reaching 541, +1 MCP SEP-2577/2596/A2UI firewall) measured 2,145,005 bytes.
// Horizon-86 (+3 Kvrocks/Volcano/Amoro ProForm pairs -> 69 pairs, +4 OpenUI 323 widgets, +1 MCP Registry SAF-T1004 card) measured 2229729 raw bytes.
// Horizon-89 (+3 SeaTunnel/Crossplane/Dapr ProForm pairs -> 78 pairs, +4 OpenUI 335 widgets, +8 stdlib -> 589 fns, +1 MCP Token Passthrough/Lifecycle Guard card) measured 2312944 raw bytes.
const maximumChunkBytes = 2_350_000;
// Chrome 105 主题回退将首屏从 1,424,923 增至 1,426,039 字节；
// Svelte 5.59 与 bits-ui 2.22 升级后首屏为 1,439,428 字节；完整 zh-CN
// 字典与溢出提示监听测得 1,452,381 字节；企业工作流与壳增强（确认弹窗宿主、
// 分栏/多标签/水印导航、ThemeSettingsDrawer 自定义主色、ConfigProvider 默认配置）
// 实测 1,504,985 字节。P0–P2 全套闭环（多标签固定/Keep-Alive/LRU/右键、锁屏与动态菜单、
// SpaceCompact 与交互选择器、ProList/ProDescriptions/EditableTable/LoginPage、实时调优 Token 与 Schema 字段）
// 实测 1,549,733 字节；Wave 11–13（LayoutKeepAliveViewport、OverflowList、
// 扩展 ConfigProvider.componentDefaults 与主题多格式导出）实测 1,561,636 字节；
// Waves 15–17（RTL 同步、Popconfirm 异步、ImagePreviewGroup、Sheet 推拉调宽、
// AutoTable 卡片网格/列序、AutoForm 折叠分组、ChartContainer 工具栏）实测 1,566,018 字节；
// Waves 19–21（AutoTable 列元与标签页、7 语种文案目录、NumberInput/ColorPicker 渐变、
// useAdminFeedback、主题导入与 densityPreset）实测 1,575,199 字节；Waves 23–30（全局 ControlVariant、
// isolateRouteErrors、Header 语种/用户菜单、Standalone AutoTable request/tree/virtual/summary、
// initialState 与 createRequestClient）与 Wave 31（RichSelect / RangeSlider / DatePicker 工具函数 /
// Switch / PopoverTrigger / Form / FileUpload XHR 等补全）实测 1,635,612 字节；
// Wave 32（15 语种按需加载器与 Phase 3/4 全量闭环）实测 1,646,614 字节；
// DevTools 条件懒加载 + Auth 页面按需懒加载 + locales/loader 解耦后实测 1,600,004 字节；
// 壳层非首屏组件按需动态分包 + 解耦 example 对 @svadmin/core、@tanstack/table-*、@svadmin/mcp 与
// features/templates 的首屏强绑定后实测 1,120,722 字节；
// 第 4 轮按需懒加载 UndoableNotification / Sheet / NotificationHost / AdminLockController /
// ConfigErrorScreen 与 example 本地库及 resource-page-configs 后实测 1,021,263 字节；
// R3/R4 全量组件对等、图表套件与新增模板页实测 1,131,429 字节。
// 2026-12-10 example @theme token 同步与业务页契约更新实测 1,157,286 字节；
// 35 组 / 149 项组件级设计令牌注册表与生成式工作台按需路由接入后实测 1,160,646 字节，
// Horizon-67 7 张解剖样式表收敛入 recipes.ts 后首屏实测 1,194,838 字节，按 ~1% 余量调至 1,205,000 字节。
// Horizon-69 measured 1,208,307 initial bytes; Horizon-70 measured 1,226,481 bytes; Horizon-71 measured 1,238,523 bytes; Horizon-72 measured 1,250,163 bytes; Horizon-73 measured 1,263,689 bytes; Horizon-74 measured 1,401,958 bytes.
const maximumInitialBytes = 1_450_000;
// Enterprise closeout measured 390055 gzip bytes on 2026-10-26; the released
// enterprise feedback changes measured 390223 gzip bytes on 2026-10-27, and the
// unified visual system measured 390547 gzip bytes on 2026-10-29, and the shell
// presets plus notification and appearance panels measured 399989 gzip bytes on
// 2026-10-29. The enterprise component suite in PR #686 measured 401661 gzip
// bytes after the release baseline, and the typography/fullscreen controls in
// PR #681 measured 402140 gzip bytes; PR #691 with enterprise workflow, org
// and excel suites measured 402903 gzip bytes. The tailwind-variants v4 upgrade
// ships its merge tables instead of the separate tailwind-merge peer and measured
// 407081 gzip bytes. Copy formatting for numbers, dates and ellipsis measured
// 408538 gzip bytes on 2026-11-14. Notification drawer and enterprise suite
// in PR #795 measured 422803 gzip bytes. The shared control-state
// normalization and the Card/Link/Progress refinements measured 425630 gzip
// bytes; the enterprise component parity enhancements across Skeleton, Badge,
// Tree, and form controls measured 430060 gzip bytes. Svelte 5.59 and
// bits-ui 2.22 measured 436148 gzip bytes after the toolchain refresh; the
// complete zh-CN dictionary and overflow-tooltip observer measured 439820;
// enterprise table/form/layout/config-provider depth measured 455940 gzip bytes;
// full shell closure, interactive panels, pro data workflows and theme tokens measured 471024 gzip bytes;
// Wave 11-13 additions stay within 476 kB gzip; Waves 19-21 measured 479559 gzip bytes;
// Waves 23-30 measured 487711 gzip bytes; Waves 23-31 measured 497884 gzip bytes;
// DevTools + Auth pages lazy loading reduced startup JS to 487317 gzip bytes;
// Shell lazy splitting plus natural @svadmin/core, @tanstack/table-*, @svadmin/mcp and
// template-routes code splitting reduced startup JS to 361428 gzip bytes;
// Round 4 overlay lazy loading and example provider/config splitting measured 328268 gzip bytes;
// the R3/R4 parity, charts, and template additions measured 361112 gzip bytes.
// 同一轮实测 372,576 gzip 字节；
// the 35-group / 149-token component token registry and lazy generative workbench route measured 373467 gzip bytes.
// the Horizon-42 UI/ProForm parity additions measured 380038 gzip bytes.
// the Horizon-45 UI/ProForm/OpenUI additions measured 380943 gzip bytes.
// the Horizon-46/47 UI/ProForm/OpenUI additions measured 1176785 raw / 382168 gzip bytes.
// the Horizon-67 anatomy-to-recipes consolidation measured 1194838 raw / 385003 gzip bytes; Horizon-71 measured 389280 gzip bytes; Horizon-72 measured 390698 gzip bytes; Horizon-73 measured 391927 gzip bytes; Horizon-74 measured 437050 gzip bytes.
const maximumInitialGzipBytes = 450_000;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const assetNames = await readdir(assetsDirectory);
const javascriptAssets = assetNames.filter((name) => name.endsWith('.js')).sort();
assert(javascriptAssets.length > 0, 'Example build produced no JavaScript assets');

const cssAssets = assetNames.filter((name) => name.endsWith('.css')).sort();
assert(cssAssets.length > 0, 'Example build produced no CSS assets');
const emittedCss = await Promise.all(
  cssAssets.map((assetName) => readFile(join(assetsDirectory, assetName), 'utf8')),
).then((contents) => contents.join('\n'));

assertExampleLayoutCss(emittedCss);

let largestChunk = { name: '', size: 0 };
for (const assetName of javascriptAssets) {
  const size = (await stat(join(assetsDirectory, assetName))).size;
  if (size > largestChunk.size) largestChunk = { name: assetName, size };
  assert(
    size <= maximumChunkBytes,
    `${assetName} is ${size} bytes, exceeding the ${maximumChunkBytes}-byte chunk budget`,
  );
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Manifest;
const initialFiles = collectExampleStartupFiles(manifest, javascriptAssets);

let initialBytes = 0;
let initialGzipBytes = 0;
for (const file of initialFiles) {
  const content = await readFile(join(outputDirectory, file));
  initialBytes += content.byteLength;
  initialGzipBytes += gzipSync(content).byteLength;
}

assert(
  initialBytes <= maximumInitialBytes,
  `Initial JavaScript is ${initialBytes} bytes, exceeding the ${maximumInitialBytes}-byte budget`,
);
assert(
  initialGzipBytes <= maximumInitialGzipBytes,
  `Initial gzip JavaScript is ${initialGzipBytes} bytes, exceeding the ${maximumInitialGzipBytes}-byte budget`,
);

console.info(
  `Example bundle verified: ${javascriptAssets.length} chunks, ` +
  `${initialBytes} initial bytes (${initialGzipBytes} gzip), ` +
  `largest ${largestChunk.name} is ${largestChunk.size} bytes`,
);
