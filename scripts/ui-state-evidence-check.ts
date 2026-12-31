import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const matrixPath = 'docs/ui-state-matrix.md';
const e2ePath = 'e2e/ui-state-contracts.spec.ts';
const workflowPath = '.github/workflows/ci.yml';
const pullRequestTemplatePath = '.github/pull_request_template.md';

if (!existsSync(matrixPath) || !existsSync(e2ePath) || !existsSync(workflowPath) || !existsSync(pullRequestTemplatePath)) {
  throw new Error('UI evidence contract files are missing');
}

const matrix = readFileSync(matrixPath, 'utf8');
const e2e = readFileSync(e2ePath, 'utf8');
const workflow = readFileSync(workflowPath, 'utf8');
const pullRequestTemplate = readFileSync(pullRequestTemplatePath, 'utf8');

for (const heading of ['MediaThumbnail', 'FilterToolbar', 'Button', 'Collapsible containers', 'Browser evidence', 'Repository audit']) {
  if (!matrix.includes(`## ${heading}`)) throw new Error(`Missing state matrix section: ${heading}`);
}
for (const token of ['1440, height: 900', '1920, height: 1080', 'page.screenshot', 'media-state', 'aria-expanded', 'command-action-fixture']) {
  if (!e2e.includes(token)) throw new Error(`Missing browser evidence token: ${token}`);
}
if (!workflow.includes('bun scripts/ui-state-evidence-check.ts') || !workflow.includes('git diff --check') || !workflow.includes('two distinct screenshot attachments')) {
  throw new Error('CI must run the UI evidence contract and git diff --check');
}
for (const token of ['状态矩阵', '1440x900', '1920x1080', 'git diff --check', 'Playwright']) {
  if (!pullRequestTemplate.includes(token)) throw new Error(`Missing PR evidence requirement: ${token}`);
}

const pageDirectory = 'example/src/features';
const pageFiles = (function collect(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collect(path);
    return entry.isFile() && entry.name.endsWith('.svelte') ? [path] : [];
  });
})(pageDirectory);
const violations: string[] = [];
for (const pageFile of pageFiles) {
  const source = readFileSync(pageFile, 'utf8');
  const label = relative(process.cwd(), pageFile);
  if (/<img\b/u.test(source)) violations.push(`${label}: use MediaThumbnail or a semantic media component instead of a page-level img preview`);
  if (/<details\b(?![^>]*(?:svadmin-collapsible|data-svadmin-collapsible))/u.test(source)) violations.push(`${label}: scope details collapse styling with an svadmin hook`);
  if (/<DataState\b(?=[^>]*\bstate="error")[^>]*\/>\s*<Button\b/u.test(source)) {
    violations.push(`${label}: keep error recovery inside DataState instead of rendering a sibling retry button`);
  }
  for (const match of source.matchAll(/min-h-\[(\d+)px\]/gu)) {
    if (Number(match[1]) >= 160) violations.push(`${label}: remove fixed empty-shell minimum height ${match[0]}`);
  }
}
const workspaceStateContracts = [
  ['example/src/features/domain/DomainWorkspacePage.svelte', 'rawRows.length === 0'],
  ['example/src/features/operations/OperationsWorkspacePage.svelte', 'rawRows.length === 0'],
] as const;
for (const [pageFile, emptyBoundary] of workspaceStateContracts) {
  const source = readFileSync(pageFile, 'utf8');
  if (!source.includes(`{:else if ${emptyBoundary}}`) || !source.includes('<DataState state="empty"')) {
    violations.push(`${pageFile}: keep the primary empty state at the query boundary`);
  }
}
for (const sharedFile of ['packages/ui/src/components/EmptyState.svelte', 'packages/ui/src/components/ErrorComponent.svelte', 'packages/ui/src/components/account/MembersStarterPage.svelte', 'packages/ui/src/components/content/SystemErrorState.svelte', 'packages/ui/src/components/TaskQueueDrawer.svelte']) {
  const source = readFileSync(sharedFile, 'utf8');
  if (/min-h-\[(?:160|[2-9]\d{2,}|\d{4,})px\]/u.test(source) || /min-h-\[(?:2|3|4|5|6|7|8)\drem\]/u.test(source)) {
    violations.push(`${sharedFile}: remove fixed empty-state minimum height`);
  }
}
const repeatedMediaSource = readFileSync('packages/ui/src/components/content/ProjectCard.svelte', 'utf8');
if (/<img\b/u.test(repeatedMediaSource) || !repeatedMediaSource.includes('MediaThumbnail')) {
  violations.push('packages/ui/src/components/content/ProjectCard.svelte: use the shared MediaThumbnail state machine');
}
for (const liteFile of ['packages/lite/src/components/LiteShowField.svelte', 'packages/lite/src/components/fields/LiteImageField.svelte']) {
  const source = readFileSync(liteFile, 'utf8');
  if (/<img\b/u.test(source) || !source.includes('LiteMediaThumbnail')) violations.push(`${liteFile}: use LiteMediaThumbnail for repeated lite media states`);
}
if (violations.length > 0) throw new Error(`UI repository audit failed:\n${violations.join('\n')}`);

const allowedImageOwners = new Set([
  'packages/ui/src/components/ProfilePage.svelte',
  'packages/ui/src/components/TenantSwitcher.svelte',
  'packages/ui/src/components/TenantContextSwitcher.svelte',
  'packages/ui/src/components/ThemedTitle.svelte',
  'packages/ui/src/components/fields/AvatarField.svelte',
  'packages/ui/src/components/profile/ProfileCard.svelte',
  'packages/ui/src/components/ui/avatar/avatar.svelte',
  'packages/ui/src/components/content/MediaThumbnail.svelte',
  'packages/ui/src/components/EmptyState.svelte',
  'packages/ui/src/components/Image.svelte',
  // 固定尺寸的品牌/应用图标是装饰资源，不承担媒体预览与失败回退状态。
  'packages/ui/src/components/AppListSwitcher.svelte',
  'packages/ui/src/components/LoginForm.svelte',
  // 图标资源是装饰性且尺寸固定；远程 SVG 不回退到占位状态，加载失败由 alt/空图呈现。
  'packages/ui/src/components/Icon.svelte',
  // 布局背景图是 aria-hidden 的固定装饰层，不承担媒体预览与失败回退。
  'packages/ui/src/components/Layout.svelte',
  'packages/ui/src/components/ImageCropper.svelte',
  // 裁切弹窗内部使用受控隐藏 img 作为 Canvas 绘制源，与 ImageCropper 同属图像裁切状态机。
  'packages/ui/src/components/ImageCropModal.svelte',
  // 原件核对工作台使用受控 img 与 0..1000 SVG 锚点图层叠加对齐，归属专用影像核对状态机。
  'packages/ui/src/components/DocumentVerifyWorkbench.svelte',
  // 检验证据标注工作台使用受控 img 与归一化 SVG 标注图层叠加对齐，归属专用影像标注状态机。
  'packages/ui/src/components/ImageAnnotator.svelte',
  // ProList 头像缩略图是固定尺寸身份展示，允许自定义渲染与首字母回退。
  'packages/ui/src/components/ProList.svelte',
  'packages/ui/src/components/ImagePreview.svelte',
  'packages/ui/src/components/MediaGallery.svelte',
  'packages/ui/src/components/MediaLibraryModal.svelte',
  // 二维码中心图标是固定尺寸的装饰资源，不承担媒体预览状态。
  'packages/ui/src/components/QRCode.svelte',
  'packages/ui/src/components/OrgChart.svelte',
  'packages/ui/src/components/PresenceAvatarGroup.svelte',
  'packages/ui/src/components/VirtualCardGrid.svelte',
  'packages/lite/src/components/LiteCommentThread.svelte',
  // Presence avatars are fixed-size decorated identity chips, matching the reference UI owner.
  'packages/lite/src/components/LitePresenceAvatarGroup.svelte',
  'packages/lite/src/components/LiteEmptyState.svelte',
  'packages/lite/src/components/LiteImage.svelte',
  'packages/lite/src/components/LiteImagePreview.svelte',
  'packages/lite/src/components/LiteMediaThumbnail.svelte',
  'packages/lite/src/components/LiteCanvasAnnotation.svelte',
  'packages/lite/src/components/LiteImageCropper.svelte',
  'packages/lite/src/components/LiteSignaturePad.svelte',
  'packages/lite/src/components/fields/LiteAvatarField.svelte',
  'packages/lite/src/components/compatibility/LiteVisualFallback.svelte',
]);
const mediaFiles = [
  ...readdirSync('packages/ui/src/components', { recursive: true }).map((name) => join('packages/ui/src/components', String(name))),
  ...readdirSync('packages/lite/src/components', { recursive: true }).map((name) => join('packages/lite/src/components', String(name))),
].filter((name) => name.endsWith('.svelte'));
for (const mediaFile of mediaFiles) {
  if (/<img\b/u.test(readFileSync(mediaFile, 'utf8')) && !allowedImageOwners.has(mediaFile)) {
    throw new Error(`Unowned image state machine: ${mediaFile}`);
  }
}

const fixedFormatOwners = new Set([
  'example/src/features/planning/TodoWorkspacePage.svelte',
  'packages/ui/src/components/PermissionMatrix.svelte',
  'packages/ui/src/components/ResourceOperationsPage.svelte',
  'packages/ui/src/components/LazyPage.svelte',
  'packages/ui/src/components/AdminApp.svelte',
  'packages/ui/src/components/SplitPaneLayout.svelte',
  'packages/ui/src/components/TreeTransfer.svelte',
  'packages/ui/src/components/MasterDetailView.svelte',
  'packages/ui/src/components/MediaLibraryModal.svelte',
  'packages/ui/src/components/PdfDocumentViewer.svelte',
  'packages/ui/src/components/PrintableReportLayout.svelte',
  'packages/ui/src/components/GeoScatterMap.svelte',
  'packages/ui/src/components/DataLineageGraph.svelte',
  'packages/ui/src/components/DashboardGridLayout.svelte',
  'packages/ui/src/components/LiveStreamLogViewer.svelte',
  'packages/ui/src/components/DataScreenContainer.svelte',
  'packages/ui/src/components/StepForm.svelte',
  'packages/ui/src/components/StepWizard.svelte',
  'packages/ui/src/components/VirtualList.svelte',
  'packages/ui/src/components/content/WorkspaceInspector.svelte',
  'packages/ui/src/components/account/GetStartedPage.svelte',
  'packages/ui/src/components/BlockGalleryDiffPanel.svelte',
  'packages/ui/src/components/ComponentPlayground.svelte',
  'packages/lite/src/components/LiteChatDialog.svelte',
  'packages/lite/src/components/LiteTransfer.svelte',
  'packages/lite/src/components/LiteSplitPaneLayout.svelte',
  'packages/lite/src/components/LiteDataScreenContainer.svelte',
  'packages/lite/src/components/LiteMasterDetailView.svelte',
  'packages/lite/src/components/fields/LiteMarkdownField.svelte',
  'packages/lite/src/components/fields/LiteMultiSelectField.svelte',
  'packages/lite/src/components/fields/LiteRichTextField.svelte',
]);
const layoutFiles = [
  ...pageFiles,
  ...mediaFiles,
];
for (const layoutFile of layoutFiles) {
  if (fixedFormatOwners.has(layoutFile)) continue;
  const source = readFileSync(layoutFile, 'utf8');
  const fixedHeight = /min-h-\[(?:(?:1[6-9]\d|[2-9]\d{2,}|\d{4,})px|(?:1\d|[2-9]\d+)rem)\]|min-height:\s*(?:(?:1[6-9]\d|[2-9]\d{2,}|\d{4,})px|(?:1\d|[2-9]\d+)rem)/u.test(source);
  const largeTailwindMinHeight = /\bmin-h-(?:40|4[0-9]|[5-9]\d|\d{3,})\b/u.test(source);
  if (fixedHeight || largeTailwindMinHeight) {
    throw new Error(`Unowned fixed-height layout: ${layoutFile}`);
  }
}

process.stdout.write('UI state evidence contract: PASS\n');
