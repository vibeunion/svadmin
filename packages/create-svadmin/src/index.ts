#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import prompts from 'prompts';
import pc from 'picocolors';
import {
  createProjectPackageJson,
  loadScaffoldManifest,
  pruneUnusedTemplatePatches,
  type AuthProviderChoice,
  type DataProviderChoice,
  type ScaffoldManifest,
} from './project-manifest';
import { inferCommand, executeInfer } from "./infer-command";
import { generateCommand } from './generate-command';
import { mockCommand } from './mock-command';
import { swizzleCommand } from './swizzle-command';
import { ejectCommand } from './eject-command';
import { liteInitCommand } from './lite-init';
import { parseInitArguments, resolvePresetSelections, INIT_PRESETS } from './init-arguments';
import { buildInitWizardQuestions, type InitWizardAnswers } from './init-wizard';
import { migrateCommand } from './migrate-command';
import {
  applySvelteKitPackageJson,
  buildSvelteKitScaffoldFiles,
  resolveSvadminPackageRange,
} from './sveltekit-scaffold';
import { buildEnterpriseStarterFiles } from './enterprise-starter';
import { buildProStarterFiles } from './pro-starter';
import { addCommand, buildRegistryInstallInvocation, writeRegistryNpmrc } from './add-command';
import { surfaceCommand } from './surface-command';
import { vibeCommand } from './vibe-command';
import { mcpDesignSystemCommand } from './agent-mcp-installer';
import { designLintCommand } from './design-lint-command';
import { tokensCommand } from './tokens-command';
import {
  blockCommand,
  buildAgentSkillBundle,
  executeSetupAgent,
  setupAgentCommand,
  themeCommand,
  type GeneratedAgentSkillBundle,
  type SetupAgentOptions,
  type SetupAgentTarget,
} from './setup-agent-command';
import { buildScaffoldPlatformFiles, checkAdminManifest } from './scaffold-platform';
import {
  doctorProjectFiles,
  doctorProjectPackageJson,
  planProjectPackageFileUpgrade,
  readMaintainedPackageJson,
  runDoctorDiagnostics,
  writeProjectPackageJsonUpgrade,
  type DoctorIssue,
  type DoctorReport,
  type UpgradeChange,
  type UpgradeResult,
} from './project-maintenance';

export {
  buildSchemaMockStore,
  createBlockGalleryDevBridge,
  createBlockGalleryDevBridgeMiddleware,
  createMockMiddleware,
  createMockPlugin,
  executeBlockGalleryLocalInstall,
  executeMockGraphql,
  invalidateMockCache,
  loadCustomMockRoutes,
  svadminMockVitePlugin,
  viteMockPlugin,
  type BlockGalleryDevBridgeOptions,
  type BlockGalleryInstallPayload,
  type BlockGalleryInstallResult,
  type CustomMockHandler,
  type CustomMockRouteInput,
  type LoadedCustomMockRoute,
  type MockEnvelopeConfig,
  type MockEnvelopeOptions,
  type MockIncomingMessage,
  type ViteMockAuthOptions,
  type ViteMockDevServerLike,
  type ViteMockPluginOptions,
} from './vite-mock-plugin';
export {
  normalizeThemeSource,
  renderThemeStylesheet,
  scaffoldPublishableThemePackage,
  tokensCommand,
  type ParsedThemeBundle,
  type ScaffoldThemePackageOptions,
} from './tokens-command';
export {
  blockCommand,
  buildAgentSkillBundle,
  executeSetupAgent,
  setupAgentCommand,
  themeCommand,
  type GeneratedAgentSkillBundle,
  type SetupAgentOptions,
  type SetupAgentTarget,
};
export { buildCliSurfaceCatalog, compileSurfaceDirectory, compileSurfaceSourceInput, detectSurfaceInputFormat, diffSurfaceProjectBlock, discoverSurfaceDirectoryEntries, parseSurfaceCommandArguments, planSurfaceProjectBlock, surfaceCommand, type CompiledSurfaceBatchItem, type CompiledSurfaceCliOutput, type CompiledSurfaceDirectoryOutput, type DiscoverSurfaceDirectoryOptions, type DiscoveredSurfaceDirectoryEntry, type SurfaceCommandArguments, type SurfaceInputFormat } from './surface-command';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Types ─────────────────────────────────────────────────────
interface InitResponse {
  projectName: string;
  dataProvider: DataProviderChoice;
  authProvider: AuthProviderChoice;
  installDeps: boolean;
}

interface UpgradeCommandArguments {
  projectDirectory: string;
  write: boolean;
}

function loadShippedScaffoldManifest(): ScaffoldManifest {
  return loadScaffoldManifest(path.join(__dirname, '..', 'scaffold-manifest.json'));
}

function shippedCliVersion(): string {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8');
    const parsed: unknown = JSON.parse(raw);
    const version = typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'version') : undefined;
    return typeof version === 'string' ? version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function projectDirectoryFromArguments(positional: string[]): string {
  if (positional.length > 1) {
    throw new Error(`Expected at most one project directory, received: ${positional.join(', ')}`);
  }
  return path.resolve(process.cwd(), positional[0] ?? '.');
}

import { parseArgs } from 'node:util';
import cac from 'cac';

function doctorProjectDirectory(args: string[]): string {
  const { positionals } = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: true,
    options: {},
  });
  return projectDirectoryFromArguments(positionals);
}

function parseUpgradeArguments(args: string[]): UpgradeCommandArguments {
  const { values, positionals } = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: true,
    options: {
      write: { type: 'boolean' },
    },
  });
  return { projectDirectory: projectDirectoryFromArguments(positionals), write: Boolean(values.write) };
}

function doctorIssueMessage(issue: DoctorIssue): string {
  const actualDescription = issue.actualVersion === undefined
    ? 'missing'
    : `${issue.actualVersion}${issue.actualSection ? ` in ${issue.actualSection}` : ''}`;
  return `${issue.packageName}: ${issue.kind}; expected ${issue.expectedVersion} in ` +
    `${issue.expectedSection}, found ${actualDescription}`;
}

function upgradeChangeMessage(change: UpgradeChange): string {
  if (change.action === 'add') {
    return `add ${change.packageName}@${change.to} to ${change.section}`;
  }
  if (change.action === 'move') {
    return `move ${change.packageName} to ${change.section} and set ${change.to}`;
  }
  return `update ${change.packageName} from ${change.from ?? 'missing'} to ${change.to}`;
}

function printDoctorIssue(issue: DoctorIssue): void {
  const marker = issue.kind === 'drift' || issue.kind === 'section'
    ? pc.yellow('  ⚠')
    : pc.red('  ✗');
  console.log(`${marker} ${doctorIssueMessage(issue)}`);
  console.log(pc.dim(`    → ${issue.action}`));
}

function printDoctorReport(report: DoctorReport, projectDirectory: string): void {
  console.log();
  console.log(pc.bold(`svadmin doctor — ${projectDirectory}`));
  if (report.status === 'clean') {
    console.log(pc.green('  ✔ Dependencies match the shipped svadmin scaffold.'));
  } else {
    for (const issue of report.issues) printDoctorIssue(issue);
    console.log();
    console.log(pc.yellow(`  ${report.issues.length} actionable issue(s) found.`));
  }
  console.log();
}

function doctor(args: string[]): void {
  const projectDirectory = doctorProjectDirectory(args);
  const project = readMaintainedPackageJson(path.join(projectDirectory, 'package.json'));
  const report = doctorProjectPackageJson(project, loadShippedScaffoldManifest());
  printDoctorReport(report, projectDirectory);
  const fileWarnings = doctorProjectFiles(projectDirectory);
  if (fileWarnings.length > 0) {
    console.log(pc.bold('  Project files:'));
    for (const warning of fileWarnings) {
      console.log(pc.yellow(`  ⚠ ${warning}`));
    }
    console.log();
  }
  const manifestIssues = checkAdminManifest(projectDirectory, project);
  if (manifestIssues.length > 0) {
    console.log(pc.bold('  Platform entrypoints:'));
    for (const issue of manifestIssues) {
      console.log(pc.yellow(`  ⚠ ${issue.message}`));
      console.log(pc.dim(`    → ${issue.action}`));
    }
    console.log();
  }
  const envIssues = runDoctorDiagnostics(projectDirectory, project);
  if (envIssues.length > 0) {
    console.log(pc.bold('  Environment & project health:'));
    for (const issue of envIssues) {
      const marker = issue.severity === 'error' ? pc.red('  ✗') : pc.yellow('  ⚠');
      console.log(`${marker} [${issue.category}] ${issue.message}`);
      console.log(pc.dim(`    → ${issue.action}`));
    }
    console.log();
  }
  const hasCorruptJson = fileWarnings.some((w) => w.startsWith('Malformed JSON'));
  const hasEnvErrors = envIssues.some((issue) => issue.severity === 'error');
  process.exitCode = report.exitCode === 0 && manifestIssues.length === 0 && !hasCorruptJson && !hasEnvErrors ? 0 : 1;
}

function printUpgradeChanges(upgradeExecution: UpgradeResult): void {
  for (const change of upgradeExecution.plan.changes) {
    console.log(`  ${pc.cyan('•')} ${upgradeChangeMessage(change)}`);
  }
  console.log();
}

function printUpgradeOutcome(upgradeExecution: UpgradeResult, packagePath: string): void {
  if (upgradeExecution.wrote) {
    console.log(pc.green('  ✔ package.json updated.'));
    console.log(`  Backup: ${pc.cyan(upgradeExecution.backupPath)}`);
    console.log(`  Restore by copying the backup over: ${pc.cyan(packagePath)}`);
  } else {
    console.log(pc.yellow('  Dry run only; package.json was not changed.'));
    console.log('  Re-run this command with --write to apply the plan.');
  }
  console.log();
}

function printUpgradeExecution(
  upgradeExecution: UpgradeResult,
  projectDirectory: string,
  packagePath: string,
): void {
  console.log();
  console.log(pc.bold(`svadmin upgrade — ${projectDirectory}`));
  if (upgradeExecution.plan.changes.length === 0) {
    console.log(pc.green('  ✔ package.json already matches the shipped scaffold.'));
    console.log();
    return;
  }
  printUpgradeChanges(upgradeExecution);
  printUpgradeOutcome(upgradeExecution, packagePath);
}

function upgrade(args: string[]): void {
  const commandArguments = parseUpgradeArguments(args);
  const packagePath = path.join(commandArguments.projectDirectory, 'package.json');
  const scaffoldManifest = loadShippedScaffoldManifest();
  const upgradeExecution = commandArguments.write
    ? writeProjectPackageJsonUpgrade(packagePath, scaffoldManifest, new Date())
    : planProjectPackageFileUpgrade(packagePath, scaffoldManifest);
  printUpgradeExecution(upgradeExecution, commandArguments.projectDirectory, packagePath);
}

const GUIDANCE_FILES = ['DESIGN.md', 'AGENTS.md', 'PRODUCT.md'] as const;
type GuidanceFile = (typeof GUIDANCE_FILES)[number];

function missingGuidanceFiles(projectDirectory: string): GuidanceFile[] {
  return GUIDANCE_FILES.filter(
    (fileName) => !fs.existsSync(path.join(projectDirectory, fileName)),
  );
}

function printGuidancePlan(projectDirectory: string, missingFiles: readonly string[]): void {
  console.log();
  console.log(pc.bold(`svadmin guidance — ${projectDirectory}`));
  for (const fileName of missingFiles) {
    console.log(`  ${pc.cyan('•')} add ${fileName}`);
  }
  console.log();
}

function installMissingGuidanceFiles(
  guidanceDirectory: string,
  projectDirectory: string,
  missingFiles: readonly string[],
): void {
  for (const fileName of missingFiles) {
    fs.copyFileSync(
      path.join(guidanceDirectory, fileName),
      path.join(projectDirectory, fileName),
    );
  }
}

function guidance(args: string[]): void {
  const { projectDirectory, write } = parseUpgradeArguments(args);
  const guidanceDirectory = path.join(__dirname, '..', 'guidance');
  if (!fs.existsSync(projectDirectory)) throw new Error(`Project directory does not exist: ${projectDirectory}`);
  if (!fs.existsSync(guidanceDirectory)) throw new Error('Shipped svadmin guidance files are missing');

  const missingFiles = missingGuidanceFiles(projectDirectory);
  if (missingFiles.length === 0) {
    console.log(pc.green('\n  ✔ DESIGN.md and AGENTS.md already exist; nothing was changed.\n'));
    return;
  }
  printGuidancePlan(projectDirectory, missingFiles);
  if (!write) {
    console.log(pc.yellow('  Dry run only; re-run with --write to add missing guidance files.\n'));
    return;
  }
  installMissingGuidanceFiles(guidanceDirectory, projectDirectory, missingFiles);
  console.log(pc.green(`  ✔ Added ${missingFiles.length} guidance file(s); existing files were preserved.`));
  console.log();
}

// ─── Scaffold (init) ───────────────────────────────────────────
async function init(args: string[]): Promise<void> {
  console.log();
  console.log(pc.cyan('  ╔═══════════════════════════════════╗'));
  console.log(pc.cyan('  ║  ') + pc.bold('create-svadmin') + pc.cyan('                    ║'));
  console.log(pc.cyan('  ║  ') + pc.dim('Headless Admin for Svelte 5') + pc.cyan('    ║'));
  console.log(pc.cyan('  ╚═══════════════════════════════════╝'));
  console.log();

  const parsed = parseInitArguments(args);
  const presetSelections = resolvePresetSelections(parsed);
  const questions = buildInitWizardQuestions(parsed, presetSelections);

  const answers = questions.length > 0
    ? await prompts(questions as unknown as Parameters<typeof prompts>[0]) as InitWizardAnswers
    : {};

  const resolvedPreset = parsed.preset ?? answers.preset;
  const effectiveSelections = presetSelections
    ?? (resolvedPreset ? INIT_PRESETS[resolvedPreset] : undefined);
  const resolvedFramework = parsed.framework ?? answers.framework ?? 'vite';
  const resolvedSsr = parsed.ssr ?? answers.ssr ?? false;
  const resolvedFromOpenApi = parsed.fromOpenApi ?? (answers.fromOpenApi?.trim() || undefined);
  const resolvedValidator = parsed.validator ?? answers.validator;
  const resolvedLocale = parsed.locale ?? answers.locale ?? 'en';
  const resolvedDataProvider = parsed.dataProvider ?? effectiveSelections?.dataProvider;
  const resolvedAuthProvider = parsed.authProvider ?? effectiveSelections?.authProvider;
  const projectName = parsed.projectName ?? answers.projectName;

  if (!projectName || resolvedDataProvider === undefined || resolvedAuthProvider === undefined) {
    console.log(pc.red('\nOperation cancelled.\n'));
    return;
  }

  const response: InitResponse = {
    projectName,
    dataProvider: resolvedDataProvider,
    authProvider: resolvedAuthProvider,
    installDeps: parsed.installDependencies ?? answers.installDeps ?? true,
  };

  const projectDir = path.resolve(process.cwd(), response.projectName.trim());

  if (!fs.existsSync(projectDir)) {
    fs.mkdirSync(projectDir, { recursive: true });
  }

  console.log(`\n${pc.bold('Scaffolding')} project in ${pc.green(projectDir)}...\n`);

  // 1. Copy template files
  const templateDir = path.join(__dirname, '..', 'template');
  const guidanceDir = path.join(__dirname, '..', 'guidance');
  const scaffoldManifest = loadShippedScaffoldManifest();

  function copyDir(src: string, dest: string): void {
    fs.mkdirSync(dest, { recursive: true });
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      if (srcPath === path.join(templateDir, 'src', 'providers', 'supabase.ts')
        && response.dataProvider !== 'supabase' && response.authProvider !== 'supabase') continue;
      const destPath = path.join(dest, entry.name === '_gitignore' ? '.gitignore' : entry.name);
      if (entry.isDirectory()) {
        copyDir(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  if (fs.existsSync(templateDir)) {
    copyDir(templateDir, projectDir);
    console.log(pc.green('  ✔') + ' Template files copied');
  }

  if (fs.existsSync(guidanceDir)) {
    copyDir(guidanceDir, projectDir);
    console.log(pc.green('  ✔') + ' AI and design guidance copied');
  }

  // 2. Generate the platform entrypoints (svadmin.config.ts + svadmin.ai.json)
  const platformFiles = buildScaffoldPlatformFiles({
    projectName: response.projectName.trim(),
    dataProvider: response.dataProvider,
    authProvider: response.authProvider,
    scaffoldVersion: shippedCliVersion(),
    ...(scaffoldManifest.dependencies['@svadmin/core'] === undefined
      ? {}
      : { coreVersionRange: scaffoldManifest.dependencies['@svadmin/core'] }),
  });
  for (const file of [platformFiles.config, platformFiles.aiManifest, platformFiles.schema]) {
    const target = path.join(projectDir, file.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file.content);
  }
  console.log(pc.green('  ✔') + ' svadmin.config.ts, svadmin.ai.json and svadmin.schema.json generated');

  // 2. Generate package.json
  const basePackageJson = createProjectPackageJson(scaffoldManifest, {
    projectName: response.projectName,
    dataProvider: response.dataProvider,
    authProvider: response.authProvider,
  });
  let packageJson = resolvedFramework === 'sveltekit'
    ? applySvelteKitPackageJson(basePackageJson)
    : basePackageJson;
  if (resolvedPreset === 'pro' || resolvedPreset === 'enterprise') {
    packageJson = {
      ...packageJson,
      dependencies: {
        ...packageJson.dependencies,
        ...(resolvedPreset === 'enterprise'
          ? { '@svadmin/charts': resolveSvadminPackageRange('@svadmin/charts') }
          : {}),
      },
      scripts: {
        ...packageJson.scripts,
        mock: 'npx @svadmin/create mock',
      },
    };
  }

  fs.writeFileSync(path.join(projectDir, 'package.json'), `${JSON.stringify(packageJson, null, 2)}\n`);
  pruneUnusedTemplatePatches(projectDir, packageJson);
  console.log(pc.green('  ✔') + ' package.json generated');

  if (resolvedPreset === 'pro' || resolvedPreset === 'enterprise') {
    const isEnterprise = resolvedPreset === 'enterprise';
    const proPreferences = isEnterprise
      ? {
          navigation: 'mix',
          showTabs: true,
          searchableSidebar: true,
          fixSiderbar: true,
          fixedHeader: true,
          showWatermark: true,
          sidebarAccordion: true,
          borderRadiusPx: 6,
          fontSizePx: 14,
          densityPreset: 'default',
        }
      : {
          navigation: 'side',
          showTabs: true,
          searchableSidebar: true,
          fixSiderbar: true,
          fixedHeader: true,
          borderRadiusPx: 4,
          fontSizePx: 14,
          densityPreset: 'default',
        };
    const proPreferencesContent = `${JSON.stringify(proPreferences, null, 2)}\n`;
    fs.writeFileSync(path.join(projectDir, 'svadmin.preferences.json'), proPreferencesContent);
    fs.mkdirSync(path.join(projectDir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(projectDir, 'src', 'svadmin.preferences.json'), proPreferencesContent);
    const isSvelteKit = resolvedFramework === 'sveltekit';
    const routerImport = isSvelteKit ? "\n  import { createAppRouter } from './lib/router';" : '';
    const routerSetup = isSvelteKit ? '\n  const routerProvider = createAppRouter();' : '';
    const routerProp = isSvelteKit ? '\n  {routerProvider}' : '';
    const starterImports = isEnterprise
      ? "\n  import { enterpriseCustomRoutes, enterpriseMenu } from './lib/enterprise-routes';"
      : "\n  import { proCustomRoutes, proMenu } from './lib/pro-routes';";
    const menuItemsExpr = isEnterprise ? '...enterpriseMenu' : '...proMenu';
    const routesPropExpr = isEnterprise ? 'enterpriseCustomRoutes' : 'proCustomRoutes';
    const menuLoaderBlock = `\n  const menuLoader = async () => [
    ${menuItemsExpr},
    ...resolved.resources.map((res) => ({
      name: res.name,
      label: res.label,
      href: \`/\${res.name}\`,
      meta: { resource: res.name, action: 'list' },
    })),
  ];\n`;
    const menuLoaderProp = `\n  pageRoutes={${routesPropExpr}}\n  {menuLoader}`;
    const starterFiles = isEnterprise
      ? buildEnterpriseStarterFiles(response.projectName.trim())
      : buildProStarterFiles(response.projectName.trim());
    for (const file of starterFiles) {
      const target = path.join(projectDir, file.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, file.content);
    }
    fs.writeFileSync(
      path.join(projectDir, 'src', 'App.svelte'),
      `<script lang="ts">
  import { AdminApp } from '@svadmin/ui';
  import { resolveAdminConfig } from '@svadmin/app';
  import config from './svadmin.config';
  import initialPreferences from './svadmin.preferences.json';
  import Dashboard from './pages/Dashboard.svelte';
  import Login from './pages/Login.svelte';${routerImport}${starterImports}

  const resolved = resolveAdminConfig(config);${routerSetup}${menuLoaderBlock}
</script>

<AdminApp
  providerBundle={resolved.providers}
  resources={[...resolved.resources]}
  title="${response.projectName.trim()}"
  locale="${resolvedLocale}"
  {initialPreferences}${routerProp}
  keepAliveTabs
  enableLockScreen${menuLoaderProp}
>
  {#snippet dashboard()}<Dashboard />{/snippet}
  {#snippet loginPage()}<Login />{/snippet}
</AdminApp>
`,
    );
    console.log(pc.green('  ✔') + ` svadmin.preferences.json & ${isEnterprise ? 'Enterprise' : 'Pro'} App.svelte wiring generated`);
  } else if (resolvedFramework === 'sveltekit') {
    const defaultAppPath = path.join(projectDir, 'src', 'App.svelte');
    if (fs.existsSync(defaultAppPath)) {
      const existingApp = fs.readFileSync(defaultAppPath, 'utf8')
        .replace(
          "import Login from './pages/Login.svelte';",
          "import Login from './pages/Login.svelte';\n  import { createAppRouter } from './lib/router';\n  const routerProvider = createAppRouter();",
        )
        .replace('locale="en"', `locale="${resolvedLocale}"\n  {routerProvider}`);
      fs.writeFileSync(defaultAppPath, existingApp);
    }
  } else if (resolvedLocale !== 'en') {
    const defaultAppPath = path.join(projectDir, 'src', 'App.svelte');
    if (fs.existsSync(defaultAppPath)) {
      fs.writeFileSync(
        defaultAppPath,
        fs.readFileSync(defaultAppPath, 'utf8').replace('locale="en"', `locale="${resolvedLocale}"`),
      );
    }
  }

  if (resolvedFramework === 'sveltekit') {
    const kitFiles = buildSvelteKitScaffoldFiles(response.projectName.trim(), {
      enterprise: resolvedPreset === 'enterprise',
      ssr: resolvedSsr,
    });
    for (const file of kitFiles) {
      const target = path.join(projectDir, file.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, file.content);
    }
    console.log(pc.green('  ✔') + ' SvelteKit routes and svelte.config.js generated');
  }

  if (resolvedFromOpenApi) {
    const isHttp = resolvedFromOpenApi.startsWith('http://') || resolvedFromOpenApi.startsWith('https://');
    const inferResult = await executeInfer({
      ...(isHttp ? { url: resolvedFromOpenApi } : { file: path.resolve(process.cwd(), resolvedFromOpenApi) }),
      type: 'openapi',
      ...(resolvedValidator ? { validator: resolvedValidator } : {}),
      outDir: path.join(projectDir, 'src', 'resources'),
      write: true,
    });
    const resourcesEntryPath = path.join(projectDir, 'src', 'resources.ts');
    if (fs.existsSync(resourcesEntryPath) && inferResult.resources.length > 0) {
      const existing = fs.readFileSync(resourcesEntryPath, 'utf8');
      if (!existing.includes('./resources/index')) {
        const updated = `import { inferredResources } from './resources/index';\n${existing}`.replace(
          'export const resources: ResourceDefinition[] = [',
          'export const resources: ResourceDefinition[] = [\n  ...inferredResources,',
        );
        fs.writeFileSync(resourcesEntryPath, updated);
      }
    }
    if (fs.existsSync(path.join(projectDir, 'src', 'resources', 'api-client.ts'))) {
      const apiDir = path.join(projectDir, 'src', 'api');
      fs.mkdirSync(apiDir, { recursive: true });
      fs.copyFileSync(
        path.join(projectDir, 'src', 'resources', 'api-client.ts'),
        path.join(apiDir, 'client.ts'),
      );
    }
    if (fs.existsSync(path.join(projectDir, 'src', 'resources', 'svadmin.schema.json'))) {
      fs.copyFileSync(
        path.join(projectDir, 'src', 'resources', 'svadmin.schema.json'),
        path.join(projectDir, 'svadmin.schema.json'),
      );
    }
    console.log(pc.green('  ✔') + ' OpenAPI resources generated into src/resources and registered in src/resources.ts');
  }

  // 3. Generate .gitignore
  fs.writeFileSync(path.join(projectDir, '.gitignore'), `node_modules
dist
.svelte-kit
.env
.env.local
*.local
`);
  console.log(pc.green('  ✔') + ' .gitignore generated');

  // 4. Generate README
  const dpLabel = response.dataProvider === 'simple-rest' ? 'Simple REST'
    : response.dataProvider === 'supabase' ? 'Supabase'
    : response.dataProvider === 'graphql' ? 'GraphQL' : 'Custom';
  const authLabel = response.authProvider === 'mock' ? 'Mock (demo)'
    : response.authProvider === 'jwt' ? 'JWT'
    : response.authProvider === 'supabase' ? 'Supabase Auth' : 'None';

  fs.writeFileSync(path.join(projectDir, 'README.md'), `# ${response.projectName}

Built with [svadmin](https://github.com/vibeunion/svadmin) — Headless Admin Framework for Svelte 5.

## Getting Started

\`\`\`bash
bun install
bun run dev
\`\`\`

## Stack

- **UI**: Svelte 5 + Bits UI + Tailwind semantic recipes (precompiled CSS)
- **Data**: ${dpLabel} DataProvider
- **Auth**: ${authLabel}
- **State**: TanStack Query v6
`);
  console.log(pc.green('  ✔') + ' README.md generated');

  // 5. Install dependencies
  const effectiveRegistry = parsed.registry ?? process.env['SVADMIN_REGISTRY'];
  if (effectiveRegistry) {
    writeRegistryNpmrc(projectDir, effectiveRegistry);
    console.log(pc.green('  ✔') + ` .npmrc configured for registry ${effectiveRegistry}`);
  }
  let dependenciesInstalled = false;
  if (response.installDeps) {
    console.log(`\n${pc.bold('Installing dependencies...')}\n`);
    const invocation = buildRegistryInstallInvocation('bun', effectiveRegistry);
    const bunInstall = spawnSync(invocation.command, invocation.args, {
      cwd: projectDir,
      env: invocation.env,
      stdio: 'inherit',
    });
    dependenciesInstalled = bunInstall.status === 0;
    if (!dependenciesInstalled) {
      console.log(pc.yellow('\n  ⚠ Auto-install failed. Run `bun install` manually; this template requires Bun to apply dependency patches.'));
    }
  }

  // 6. Done!
  console.log();
  console.log(pc.green(pc.bold(dependenciesInstalled ? '  ✔ Project ready!' : '  ✔ Project generated. Dependencies still need installation.')));
  console.log();
  console.log('  Next steps:');
  console.log(`    ${pc.cyan(`cd ${response.projectName}`)}`);
  if (!dependenciesInstalled) {
    console.log(`    ${pc.cyan('bun install')}`);
  }
  console.log(`    ${pc.cyan('bun run dev')}`);
  console.log();
  console.log(`  Docs: ${pc.blue('https://github.com/vibeunion/svadmin')}`);
  console.log();
}

// ─── CLI dispatch ──────────────────────────────────────────────
function isCliEntrypoint(): boolean {
  const invoked = process.argv[1];
  if (!invoked) return false;
  const base = path.basename(invoked);
  if (base === 'create-svadmin' || base === 'create-svadmin.cmd' || base === 'svadmin' || base === 'svadmin.cmd') return true;
  try {
    return fs.realpathSync(invoked) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(invoked) === path.resolve(__filename);
  }
}

if (isCliEntrypoint()) {
  const [,, subcommand, ...rest] = process.argv;
  const runCommand = (command: () => void | Promise<void>): void => {
    Promise.resolve()
      .then(command)
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        console.error(pc.red(`\n  ✗ ${message}\n`));
        process.exitCode = 2;
      });
  };

  if (subcommand === '--help' || subcommand === '-h' || subcommand === '--version' || subcommand === '-v') {
    const cli = cac('create-svadmin');
    cli.usage('[project-directory] [options] | <subcommand> [options]');
    cli.command('init [dir]', 'Scaffold a new SVAdmin workspace');
    cli.command('add <kind> <target>', 'Add resource, provider, auth, or block');
    cli.command('infer', 'Infer resources and typed client from OpenAPI/GraphQL/REST');
    cli.command('generate', 'Generate resource CRUD contracts and pages').alias('gen');
    cli.command('mock', 'Start local Simple-REST & GraphQL mock server');
    cli.command('doctor [dir]', 'Audit project dependencies, CSS entries, and health');
    cli.command('upgrade [dir]', 'Upgrade SVAdmin dependencies to shipped manifest');
    cli.command('migrate [dir]', 'Codemod legacy imports and Tailwind v4 entries');
    cli.command('surface', 'Compile and validate OpenUI / Surface specs');
    cli.command('vibe <action>', 'Inspect shipped Vibe blueprints or run Vibe MCP');
    cli.command('mcp', 'Run standalone zero-DataProvider design-system MCP server');
    cli.command('setup-agent', 'Install IDE MCP config and SVAdmin agent skills');
    cli.help();
    cli.version(shippedCliVersion());
    cli.parse(process.argv, { run: false });
  } else if (subcommand === 'eject') {
    runCommand(() => ejectCommand(rest));
  } else if (subcommand === 'doctor') {
    runCommand(() => doctor(rest));
  } else if (subcommand === 'design-lint') {
    runCommand(() => designLintCommand(rest));
  } else if (subcommand === 'tokens') {
    runCommand(() => tokensCommand(rest));
  } else if (subcommand === 'block') {
    runCommand(() => blockCommand(rest, loadShippedScaffoldManifest()));
  } else if (subcommand === 'theme') {
    runCommand(() => themeCommand(rest));
  } else if (subcommand === 'setup-agent') {
    runCommand(() => setupAgentCommand(rest));
  } else if (subcommand === 'mcp') {
    runCommand(() => mcpDesignSystemCommand(rest));
  } else if (subcommand === 'upgrade') {
    runCommand(() => upgrade(rest));
  } else if (subcommand === 'migrate') {
    runCommand(() => migrateCommand(rest));
  } else if (subcommand === 'guidance') {
    runCommand(() => guidance(rest));
  } else if (subcommand === 'vibe') {
    runCommand(() => vibeCommand(rest, path.join(__dirname, '..'), loadShippedScaffoldManifest()));
  } else if (subcommand === 'infer') {
    runCommand(() => inferCommand(rest));
  } else if (subcommand === 'swizzle') {
    runCommand(() => swizzleCommand(rest));
  } else if (subcommand === 'surface' || subcommand === 'compile-surface') {
    runCommand(() => surfaceCommand(rest));
  } else if (subcommand === 'add') {
    runCommand(() => addCommand(rest, loadShippedScaffoldManifest()));
  } else if (subcommand === 'generate' || subcommand === 'gen') {
    runCommand(() => generateCommand(rest));
  } else if (subcommand === 'mock') {
    runCommand(async () => {
      await mockCommand(rest);
    });
  } else if (subcommand === 'lite') {
    if (rest[0] !== 'init') {
      runCommand(() => {
        throw new Error('Usage: create-svadmin lite init [project-directory] [--write]');
      });
    } else {
      runCommand(() => liteInitCommand(rest.slice(1)));
    }
  } else if (subcommand === 'init') {
    runCommand(() => init(rest));
  } else {
    runCommand(() => init(subcommand === undefined ? rest : [subcommand, ...rest]));
  }
}
