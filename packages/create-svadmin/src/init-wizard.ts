import fs from 'node:fs';
import {
  type FrameworkChoice,
  type InitArguments,
  type PresetName,
  type ResolvedInitSelections,
} from './init-arguments';
import type { AuthProviderChoice, DataProviderChoice } from './project-manifest';

export const INIT_LOCALE_CHOICES = [
  { title: 'English (en)', value: 'en' },
  { title: '简体中文 (zh-CN)', value: 'zh-CN' },
  { title: '繁體中文 (zh-TW)', value: 'zh-TW' },
  { title: '日本語 (ja-JP)', value: 'ja-JP' },
  { title: '한국어 (ko-KR)', value: 'ko-KR' },
  { title: 'العربية (ar-EG, RTL)', value: 'ar-EG' },
  { title: 'Deutsch (de-DE)', value: 'de-DE' },
  { title: 'Français (fr-FR)', value: 'fr-FR' },
] as const;

export interface InitWizardAnswers {
  projectName?: string;
  framework?: FrameworkChoice;
  preset?: PresetName;
  locale?: string;
  dataProvider?: DataProviderChoice;
  authProvider?: AuthProviderChoice;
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
