/**
 * `svadmin` 顶层开发者人机工学子命令扩展：
 * - `svadmin block <add|diff|list|pack>` — 一键拉取页面区块源码与三方变更冲突比对
 * - `svadmin theme build` — 从品牌种子色 / W3C DTCG / Figma 双模变量一键构建双模 CSS 与独立主题包
 * - `svadmin setup-agent` — 从单源组件目录自动生成零幻觉编码智能体技能包（`SKILL.md` + 领域参考手册）
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { DESIGN_COMPONENT_CATALOG, type DesignComponentSpec } from '@svadmin/mcp';
import { addCommand } from './add-command';
import type { ScaffoldManifest } from './project-manifest';
import {
  normalizeThemeSource,
  renderThemeStylesheet,
  scaffoldPublishableThemePackage,
} from './tokens-command';

export type SetupAgentTarget = 'default' | 'claude' | 'cursor' | 'all';

export interface SetupAgentOptions {
  projectDirectory: string;
  outDir?: string | undefined;
  target: SetupAgentTarget;
  write: boolean;
  catalog?: readonly DesignComponentSpec[] | undefined;
}

export interface GeneratedAgentSkillBundle {
  readonly files: ReadonlyArray<{ readonly relativePath: string; readonly content: string }>;
  readonly componentCount: number;
}

function readCliFlag(args: readonly string[], flag: string): string | undefined {
  for (let i = 0; i < args.length; i += 1) {
    const cur = args[i];
    if (cur === flag && i + 1 < args.length) {
      return args[i + 1];
    }
    if (cur?.startsWith(`${flag}=`)) {
      return cur.slice(flag.length + 1);
    }
  }
  return undefined;
}

function buildComponentsReferenceMarkdown(catalog: readonly DesignComponentSpec[]): string {
  const byCategory = new Map<string, DesignComponentSpec[]>();
  for (const item of catalog) {
    const bucket = byCategory.get(item.category) ?? [];
    bucket.push(item);
    byCategory.set(item.category, bucket);
  }

  const lines: string[] = [
    '# SVAdmin Component Catalog Quick Reference',
    '',
    `Total indexed components: **${catalog.length}**`,
    '',
  ];

  for (const [category, items] of [...byCategory.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`## ${category} (${items.length})`);
    lines.push('');
    lines.push('| Component | Import Path | Key Props | Bindables | Anatomy Slots |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const comp of items.sort((a, b) => a.name.localeCompare(b.name))) {
      const keyProps = comp.keyProps.slice(0, 6).join(', ') || '—';
      const bindables = comp.bindableProps.join(', ') || '—';
      const slots = comp.anatomySlots.slice(0, 5).join(', ') || 'root';
      lines.push(`| \`${comp.name}\` | \`${comp.importPath}\` | \`${keyProps}\` | \`${bindables}\` | \`${slots}\` |`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function buildPitfallsAndGatesMarkdown(): string {
  return [
    '# SVAdmin Engineering Invariants, Pitfalls & Verification Gates',
    '',
    '## 1. Styling & OKLCH Semantic Tokens',
    '- Import Tailwind v4 styles once at the application root: `@import "tailwindcss";` followed by `@import "@svadmin/ui/tailwind.css";`.',
    '- Never hardcode hex palette utilities when semantic CSS variables (`var(--background)`, `var(--card)`, `var(--foreground)`, `var(--primary)`, `var(--border)`) exist.',
    '- Customize internal DOM sub-elements via `classNames` and `styles` semantic slot resolvers (`resolveSemanticAnatomy`) rather than brittle `:global()` descendant selectors.',
    '- Inject `buildZeroFoucThemeScript()` in SSR `<head>` to eliminate light/dark hydration flash.',
    '',
    '## 2. Svelte 5 Runes & Pure-Node SSR Rules',
    '- Author components strictly with Svelte 5 Runes (`$props()`, `$state()`, `$derived`, `$derived.by`, `Snippet`) — never legacy `export let` or `<slot>`.',
    '- Guard all browser globals (`typeof window !== "undefined"`, `typeof document !== "undefined"`, `typeof ResizeObserver !== "undefined"`, `typeof ShadowRoot !== "undefined"`) so pure-Node zero-DOM `render()` passes cleanly.',
    '- Keep every non-test `.ts` and `.svelte` module at or under **800 lines**.',
    '',
    '## 3. Enterprise Data Table, Select & ProForm Patterns',
    '- **True `.xlsx` Export**: Use `serializeTableExportXlsx` / `buildStyledMultiSheetXlsxBytes` (or `<AutoTable exportFormat="xlsx" />`) for multi-sheet workbooks with frozen headers, merged cells, number formats, and live summary formulas.',
    '- **Hierarchical Row Merging**: Pass `autoRowSpan={["region", "department"]}` on `<AutoTable>` so consecutive equal values merge vertically without bleeding across parent group boundaries.',
    '- **Batch Paste Tokenization**: `<RichSelect mode="multiple">` and `<ComboboxField multiple>` automatically split multi-line/comma/tab clipboard text against existing options in O(1); customize delimiters via `tokenSeparators`.',
    '- **Timezone Determinism**: Pass explicit IANA `timeZone` (e.g. `"Asia/Singapore"`, `"America/New_York"`) to `<DatePicker>` / `<DateRangePanel>` and use `zonedDateTimeToUtcIso` / `utcIsoToZonedDateTime` + `createBusinessDateRangePresets({ fiscalYearStartMonth })`.',
    '- **Scoped vs Global Form Dependencies**: Inside `<ProFormList>`, `<ProFormDependency name="qty">` observes the current row by default; pass `ignoreFormListField` to observe top-level root form fields.',
    '',
    '## 4. Streaming OpenUI & Multi-Session Copilot',
    '- Install the live generative UI bridge via `installLiveOpenUISurfaceBridge({ policy, dataProvider })` or mount `<LiveOpenUISurfaceBridge>` directly.',
    '- OpenUI Lang supports pure client `@` computed calls (`@Count`, `@Sum`, `@Avg`, `@Min`, `@Max`, `@Round`, `@Filter`, `@Sort`, `@Pluck`), dot-path column plucking (`orders.items.amount`), policy-governed `Query(...)` / `Mutation(...)`, sequential `Action([...])`, and 1-click `.svelte` eject (`compileOpenUIProgramToSvelte`).',
    '- Debug streaming chunks, autofix diffs, `$params` state, and mocked mutations visually with `<OpenUIDevtools>` from `@svadmin/surface/svelte`.',
    '- Project OpenUI surfaces to A2UI `v0.9` or Matrix `com.xigu.app.card` v1 cards via `projectOpenUIToA2UIMessages` and `projectOpenUIToMatrixAppCard`.',
    '',
  ].join('\n');
}

function buildMainSkillMarkdown(catalog: readonly DesignComponentSpec[]): string {
  const categoryCounts = new Map<string, number>();
  for (const c of catalog) {
    categoryCounts.set(c.category, (categoryCounts.get(c.category) ?? 0) + 1);
  }
  const summaryBullets = [...categoryCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cat, count]) => `- \`${cat}\`: **${count}** components`)
    .join('\n');

  return [
    '---',
    'name: svadmin',
    'description: Build, customize, and debug enterprise Svelte 5 admin applications, ProTable/ProForm workflows, streaming OpenUI generative surfaces, and multi-session AI Copilots with SVAdmin.',
    '---',
    '',
    '# SVAdmin Coding-Agent Skill',
    '',
    'Use this skill whenever writing or modifying Svelte 5 pages, resources, data tables, forms, themes, or generative OpenUI / Copilot workflows built on `@svadmin/*`.',
    '',
    '## Architecture & Package Map',
    '- `@svadmin/core`: Headless `DataProvider`, `AuthProvider`, `AccessControlProvider`, TypeBox resource contracts, and `svadmin-block-registry/v1` diff engine.',
    '- `@svadmin/ui` & `@svadmin/ui/pro`: 86 semantic-slot Svelte 5 components (`AdminApp`, `AutoTable`, `VirtualTable`, `AutoForm`, `ProForm`, `StepsForm`, `RichSelect`, `ComboboxField`, `DatePicker`, `ThemeStudio`), styled `.xlsx` export, hierarchical `autoRowSpan`, and dual-`ResizeObserver` Shadow DOM-safe overlays.',
    '- `@svadmin/surface` & `@svadmin/surface/svelte`: Policy-governed streaming OpenUI Lang runtime, client `@` computed expressions, controlled `Query`/`Mutation` loop, `<LiveOpenUISurfaceBridge>`, `<OpenUIDevtools>`, 1-click `.svelte` eject, and A2UI `v0.9` / Matrix card projection.',
    '- `@svadmin/ai-elements`: Multi-session persistent `<CopilotPanel>`, `<CopilotConversationsDrawer>`, custom `toolRenderers` domain cards, `<CopilotSkillBar>`, `<ThoughtChain>`, and O(log N) virtualized long threads.',
    '',
    '## Indexed Component Coverage',
    summaryBullets,
    '',
    'Read `references/components-catalog.md` for exact import paths, key props, `$bindable` properties, snippets, and semantic `anatomySlots`.',
    'Read `references/pitfalls-and-gates.md` before writing custom CSS, SSR routes, time-zone pickers, or OpenUI prompts.',
    '',
    '## Workspace CLI Quick Commands',
    '- Pull a page block into local source: `svadmin block add <block-name> --write`',
    '- Compare local edits against upstream block registry: `svadmin block diff <block-name>`',
    '- Compile dual-mode OKLCH / DTCG / Figma theme CSS: `svadmin theme build --seed "#2563eb" --out src/theme.css`',
    '- Refresh this AI coding skill pack: `svadmin setup-agent --write`',
    '',
  ].join('\n');
}

/**
 * 构建零幻觉编码智能体技能包文件集合（支持 `skills/svadmin`、`.claude/skills/svadmin` 与 `.cursor/rules/svadmin.mdc`）。
 */
export function buildAgentSkillBundle(
  options: Pick<SetupAgentOptions, 'target' | 'outDir' | 'catalog'>,
): GeneratedAgentSkillBundle {
  const catalog = options.catalog ?? DESIGN_COMPONENT_CATALOG;
  const skillMd = buildMainSkillMarkdown(catalog);
  const catalogRefMd = buildComponentsReferenceMarkdown(catalog);
  const pitfallsRefMd = buildPitfallsAndGatesMarkdown();

  const files: Array<{ relativePath: string; content: string }> = [];
  const baseDir = options.outDir ?? 'skills/svadmin';

  if (options.target === 'default' || options.target === 'all') {
    files.push(
      { relativePath: path.posix.join(baseDir, 'SKILL.md'), content: skillMd },
      { relativePath: path.posix.join(baseDir, 'references/components-catalog.md'), content: catalogRefMd },
      { relativePath: path.posix.join(baseDir, 'references/pitfalls-and-gates.md'), content: pitfallsRefMd },
    );
  }

  if (options.target === 'claude' || options.target === 'all') {
    files.push(
      { relativePath: '.claude/skills/svadmin/SKILL.md', content: skillMd },
      { relativePath: '.claude/skills/svadmin/references/components-catalog.md', content: catalogRefMd },
      { relativePath: '.claude/skills/svadmin/references/pitfalls-and-gates.md', content: pitfallsRefMd },
    );
  }

  if (options.target === 'cursor' || options.target === 'all') {
    const cursorMdc = [
      '---',
      'description: SVAdmin Svelte 5 enterprise UI, OpenUI Lang, and ProTable/ProForm coding conventions',
      'globs: ["**/*.svelte", "**/*.ts"]',
      'alwaysApply: false',
      '---',
      '',
      skillMd.replace(/^---[\s\S]*?---\n+/u, ''),
      pitfallsRefMd,
    ].join('\n');
    files.push({ relativePath: '.cursor/rules/svadmin.mdc', content: cursorMdc });
  }

  return {
    files,
    componentCount: catalog.length,
  };
}

export function executeSetupAgent(options: SetupAgentOptions): {
  written: string[];
  bundle: GeneratedAgentSkillBundle;
} {
  const bundle = buildAgentSkillBundle(options);
  const written: string[] = [];
  if (options.write) {
    for (const file of bundle.files) {
      const absPath = path.resolve(options.projectDirectory, file.relativePath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, file.content, 'utf8');
      written.push(absPath);
    }
  }
  return { written, bundle };
}

/** `svadmin setup-agent [--target default|claude|cursor|all] [--out-dir <dir>] [--project-dir <dir>] [--write]` */
export function setupAgentCommand(args: readonly string[]): void {
  const projectDirectory = path.resolve(process.cwd(), readCliFlag(args, '--project-dir') ?? '.');
  const rawTarget = (readCliFlag(args, '--target') ?? 'default') as SetupAgentTarget;
  if (!['default', 'claude', 'cursor', 'all'].includes(rawTarget)) {
    throw new Error(`Invalid --target "${rawTarget}". Expected one of: default, claude, cursor, all`);
  }
  const outDir = readCliFlag(args, '--out-dir');
  const write = args.includes('--write');

  const { written, bundle } = executeSetupAgent({
    projectDirectory,
    target: rawTarget,
    ...(outDir ? { outDir } : {}),
    write,
  });

  console.log(pc.bold(`\nsvadmin setup-agent (${bundle.componentCount} components indexed)`));
  for (const f of bundle.files) {
    console.log(`  ${write ? pc.green('✔ wrote') : pc.cyan('• plan ')} ${f.relativePath}`);
  }
  if (!write) {
    console.log(pc.yellow('\n  Dry run only; re-run with --write to materialize skill files.\n'));
  } else {
    console.log(pc.green(`\n  ✔ Generated ${written.length} coding-agent skill file(s).\n`));
  }
}

/**
 * `svadmin block <add|diff|list|pack> ...`
 * 提供比 `add block <name> --diff` 更直观的一级区块生命周期命令，同时 100% 复用底层冲突感知状态机。
 */
export function blockCommand(args: readonly string[], scaffold: ScaffoldManifest): void | Promise<void> {
  const [action, ...rest] = args;
  if (!action || action === 'list' || action === '--list') {
    return addCommand(['block', '--list', ...rest], scaffold);
  }
  if (action === 'add') {
    return addCommand(['block', ...rest], scaffold);
  }
  if (action === 'diff') {
    const forwarded = rest.includes('--diff') ? rest : [...rest, '--diff'];
    return addCommand(['block', ...forwarded], scaffold);
  }
  if (action === 'upgrade') {
    const forwarded = rest.includes('--upgrade') ? rest : [...rest, '--upgrade'];
    return addCommand(['block', ...forwarded], scaffold);
  }
  if (action === 'remove') {
    const forwarded = rest.includes('--remove') ? rest : [...rest, '--remove'];
    return addCommand(['block', ...forwarded], scaffold);
  }
  if (action === 'pack') {
    return addCommand(['--pack-block', ...rest], scaffold);
  }
  throw new Error(
    'Usage: svadmin block <add|diff|upgrade|remove|list|pack> [block-name] [--project-dir <dir>] [--block-registry <source>] [--write] [--json]',
  );
}

/**
 * `svadmin theme build [--seed <#hex>] [--from <tokens.json>] [--out <theme.css>] [--package <@org/theme-name>] [--package-dir <dir>]`
 */
export function themeCommand(args: readonly string[]): void {
  const [action, ...rest] = args;
  if (action !== 'build') {
    throw new Error(
      'Usage: svadmin theme build [--seed <#hex>] [--from <tokens.json>] [--out <theme.css>] [--package <package-name>] [--package-dir <dir>]',
    );
  }

  const fromFile = readCliFlag(rest, '--from');
  const seed = readCliFlag(rest, '--seed') ?? readCliFlag(rest, '--brand');
  const outCss = readCliFlag(rest, '--out');
  const pkgName = readCliFlag(rest, '--package');
  const pkgDir = readCliFlag(rest, '--package-dir');

  const rawJson = fromFile
    ? (JSON.parse(fs.readFileSync(path.resolve(process.cwd(), fromFile), 'utf8')) as Record<string, unknown>)
    : undefined;
  const bundle = normalizeThemeSource(rawJson, seed);
  const css = renderThemeStylesheet(bundle);

  if (pkgName) {
    const slug = pkgName.replace(/^@[^/]+\//u, '');
    const targetDir = path.resolve(process.cwd(), pkgDir ?? slug);
    const written = scaffoldPublishableThemePackage({
      packageName: pkgName,
      outDir: targetDir,
      bundle,
    });
    console.log(pc.green(`  ✔ Built publishable theme package ${pkgName} (${written.length} files) → ${targetDir}`));
  }

  if (outCss) {
    const absOut = path.resolve(process.cwd(), outCss);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, css, 'utf8');
    console.log(pc.green(`  ✔ Built dual-mode theme CSS (${bundle.brandPrimary}) → ${absOut}`));
  } else if (!pkgName) {
    process.stdout.write(css);
  }
}
