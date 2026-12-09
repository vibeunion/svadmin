import fs from 'node:fs';
import {
  type FrameworkChoice,
  type InitArguments,
  type PresetName,
  type ResolvedInitSelections,
  type ValidatorChoice,
} from './init-arguments';
import type { AuthProviderChoice, DataProviderChoice } from './project-manifest';

export interface InitLocaleEntry {
  readonly code: string;
  readonly displayName: string;
  readonly direction: 'ltr' | 'rtl';
}

/** All 17 locales supported by `@svadmin/core` (kept pure-TS so the CLI runs without Svelte compiler). */
export const SUPPORTED_CORE_LOCALES: readonly InitLocaleEntry[] = [
  { code: 'en', displayName: 'English', direction: 'ltr' },
  { code: 'zh-CN', displayName: '简体中文', direction: 'ltr' },
  { code: 'zh-TW', displayName: '繁體中文', direction: 'ltr' },
  { code: 'ja-JP', displayName: '日本語', direction: 'ltr' },
  { code: 'ko-KR', displayName: '한국어', direction: 'ltr' },
  { code: 'ar-EG', displayName: 'العربية', direction: 'rtl' },
  { code: 'he-IL', displayName: 'עברית', direction: 'rtl' },
  { code: 'de-DE', displayName: 'Deutsch', direction: 'ltr' },
  { code: 'fr-FR', displayName: 'Français', direction: 'ltr' },
  { code: 'es-ES', displayName: 'Español', direction: 'ltr' },
  { code: 'pt-BR', displayName: 'Português (BR)', direction: 'ltr' },
  { code: 'ru-RU', displayName: 'Русский', direction: 'ltr' },
  { code: 'it-IT', displayName: 'Italiano', direction: 'ltr' },
  { code: 'nl-NL', displayName: 'Nederlands', direction: 'ltr' },
  { code: 'vi-VN', displayName: 'Tiếng Việt', direction: 'ltr' },
  { code: 'th-TH', displayName: 'ไทย', direction: 'ltr' },
  { code: 'id-ID', displayName: 'Bahasa Indonesia', direction: 'ltr' },
];

export const INIT_LOCALE_CHOICES: ReadonlyArray<{ title: string; value: string }> = SUPPORTED_CORE_LOCALES.map(
  (entry) => ({
    title: `${entry.displayName} (${entry.code}${entry.direction === 'rtl' ? ', RTL' : ''})`,
    value: entry.code,
  }),
);

export interface InitWizardAnswers {
  projectName?: string;
  framework?: FrameworkChoice;
  ssr?: boolean;
  preset?: PresetName;
  locale?: string;
  dataProvider?: DataProviderChoice;
  authProvider?: AuthProviderChoice;
  fromOpenApi?: string;
  validator?: ValidatorChoice;
  installDeps?: boolean;
}

/** Build interactive CLI prompt definitions for missing `svadmin init` options. */
export function buildInitWizardQuestions(
  parsed: InitArguments,
  presetSelections: ResolvedInitSelections | undefined,
): Array<Record<string, unknown>> {
  const questions: Array<Record<string, unknown>> = [];

  if (parsed.projectName === undefined) {
    questions.push({
      type: 'text',
      name: 'projectName',
      message: 'Project name:',
      initial: 'svadmin-app',
      validate: (value: string) => {
        if (!value.trim()) return 'Project name is required';
        if (fs.existsSync(value.trim()) && fs.readdirSync(value.trim()).length > 0) {
          return 'Directory already exists and is not empty';
        }
        return true;
      },
    });
  }

  const isInteractiveWizard = parsed.projectName === undefined || presetSelections === undefined;

  if (parsed.framework === undefined && isInteractiveWizard) {
    questions.push({
      type: 'select',
      name: 'framework',
      message: 'Framework runtime:',
      choices: [
        { title: 'Vite SPA', value: 'vite', description: 'Fast client/SPA bundle with Vite' },
        { title: 'SvelteKit', value: 'sveltekit', description: 'Full-stack SSR + Vite integration' },
      ],
      initial: 0,
    });
  }

  if (parsed.ssr === undefined && isInteractiveWizard) {
    questions.push({
      type: (_prev: unknown, values: Record<string, unknown>) =>
        (parsed.framework ?? values['framework']) === 'sveltekit' ? 'confirm' : null,
      name: 'ssr',
      message: 'Enable SvelteKit SSR?',
      initial: false,
    });
  }

  if (parsed.preset === undefined && parsed.dataProvider === undefined && parsed.authProvider === undefined) {
    questions.push({
      type: 'select',
      name: 'preset',
      message: 'Project preset:',
      choices: [
        { title: 'Simple Demo', value: 'simple', description: 'Simple REST + Demo Auth' },
        { title: 'REST + JWT', value: 'rest', description: 'Production REST API + JWT auth' },
        { title: 'Supabase', value: 'supabase', description: 'Supabase Data + Auth' },
        { title: 'GraphQL', value: 'graphql', description: 'GraphQL DataProvider starter' },
        { title: 'Pro Starter', value: 'pro', description: 'Pro layout, multi-tabs & workflows' },
        { title: 'Enterprise Starter', value: 'enterprise', description: 'Pro + governance & audit modules' },
        { title: 'Minimal', value: 'minimal', description: 'Minimal starter without prewired data/auth providers' },
        { title: 'Lite', value: 'lite', description: 'Lightweight REST CRUD starter without auth' },
      ],
      initial: 0,
    });
  } else if (presetSelections === undefined) {
    if (parsed.dataProvider === undefined) {
      questions.push({
        type: 'select',
        name: 'dataProvider',
        message: 'Data Provider:',
        choices: [
          { title: 'Simple REST', value: 'simple-rest', description: 'Standard JSON APIs / JSON Server' },
          { title: 'Supabase', value: 'supabase', description: 'PostgreSQL Backend-as-a-Service' },
          { title: 'GraphQL', value: 'graphql', description: 'Generic GraphQL endpoints' },
          { title: 'Custom', value: 'none', description: 'Implement your own DataProvider' },
        ],
        initial: 0,
      });
    }
    if (parsed.authProvider === undefined) {
      questions.push({
        type: 'select',
        name: 'authProvider',
        message: 'Auth Provider:',
        choices: [
          { title: 'Mock (Demo)', value: 'mock', description: 'Built-in mock for development' },
          { title: 'Simple REST JWT', value: 'jwt', description: 'JWT-based auth via REST API' },
          { title: 'Supabase Auth', value: 'supabase', description: 'Supabase authentication' },
          { title: 'None', value: 'none', description: 'No authentication' },
        ],
        initial: 0,
      });
    }
  }

  if (parsed.fromOpenApi === undefined && isInteractiveWizard) {
    questions.push({
      type: 'text',
      name: 'fromOpenApi',
      message: 'OpenAPI spec path or URL (optional, press Enter to skip):',
      initial: '',
    });
  }

  if (parsed.validator === undefined && isInteractiveWizard) {
    questions.push({
      type: (_prev: unknown, values: Record<string, unknown>) => {
        const openApiSource = parsed.fromOpenApi ?? (typeof values['fromOpenApi'] === 'string' ? values['fromOpenApi'].trim() : '');
        return openApiSource ? 'select' : null;
      },
      name: 'validator',
      message: 'OpenAPI validation schema generator:',
      choices: [
        { title: 'TypeBox', value: 'typebox', description: 'Zero-overhead JSON Schema & TypeBox contracts' },
        { title: 'Zod', value: 'zod', description: 'Zod validation schemas & inferred types' },
      ],
      initial: 0,
    });
  }

  if (parsed.locale === undefined && isInteractiveWizard) {
    questions.push({
      type: 'select',
      name: 'locale',
      message: 'Default locale:',
      choices: [...INIT_LOCALE_CHOICES],
      initial: 0,
    });
  }

  if (parsed.installDependencies === undefined) {
    questions.push({
      type: 'confirm',
      name: 'installDeps',
      message: 'Install dependencies now?',
      initial: true,
    });
  }

  return questions;
}
