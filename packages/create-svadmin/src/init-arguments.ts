/**
 * Non-interactive argument parsing for `svadmin init`.
 *
 * Supports the golden-path presets advertised in the platform model:
 * `svadmin init my-app --preset supabase|rest|graphql`. Explicit
 * `--data-provider` / `--auth-provider` override the preset.
 */
import {
  AUTH_PROVIDER_CHOICES,
  DATA_PROVIDER_CHOICES,
  type AuthProviderChoice,
  type DataProviderChoice,
} from './project-manifest';

export const PRESET_NAMES = ['supabase', 'rest', 'graphql', 'simple', 'pro', 'enterprise'] as const;
export type PresetName = (typeof PRESET_NAMES)[number];

export const FRAMEWORK_CHOICES = ['vite', 'sveltekit'] as const;
export type FrameworkChoice = (typeof FRAMEWORK_CHOICES)[number];

export interface PresetSelection {
  dataProvider: DataProviderChoice;
  authProvider: AuthProviderChoice;
}

/** Curated golden paths; see docs/architecture/admin-platform.md. */
export const INIT_PRESETS: Record<PresetName, PresetSelection> = {
  supabase: { dataProvider: 'supabase', authProvider: 'supabase' },
  rest: { dataProvider: 'simple-rest', authProvider: 'jwt' },
  graphql: { dataProvider: 'graphql', authProvider: 'mock' },
  simple: { dataProvider: 'simple-rest', authProvider: 'mock' },
  pro: { dataProvider: 'simple-rest', authProvider: 'jwt' },
  enterprise: { dataProvider: 'simple-rest', authProvider: 'jwt' },
};

export interface InitArguments {
  projectName?: string;
  preset?: PresetName;
  framework?: FrameworkChoice;
  ssr?: boolean;
  dataProvider?: DataProviderChoice;
  authProvider?: AuthProviderChoice;
  installDependencies?: boolean;
  fromOpenApi?: string;
}

function isPresetName(value: string): value is PresetName {
  return (PRESET_NAMES as readonly string[]).includes(value);
}

function isFrameworkChoice(value: string): value is FrameworkChoice {
  return (FRAMEWORK_CHOICES as readonly string[]).includes(value);
}

function isDataProviderChoice(value: string): value is DataProviderChoice {
  return (DATA_PROVIDER_CHOICES as readonly string[]).includes(value);
}

function isAuthProviderChoice(value: string): value is AuthProviderChoice {
  return (AUTH_PROVIDER_CHOICES as readonly string[]).includes(value);
}

function takeValue(args: string[], index: number, option: string): string {
  const value = args[index + 1];
  if (value === undefined || value.startsWith('-')) {
    throw new Error(`${option} requires a value`);
  }
  return value;
}

export function parseInitArguments(args: string[]): InitArguments {
  let projectName: string | undefined;
  let preset: PresetName | undefined;
  let framework: FrameworkChoice | undefined;
  let ssr: boolean | undefined;
  let dataProvider: DataProviderChoice | undefined;
  let authProvider: AuthProviderChoice | undefined;
  let installDependencies: boolean | undefined;
  let fromOpenApi: string | undefined;

  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument === undefined) continue;
    if (argument === '--preset') {
      const value = takeValue(args, index, '--preset');
      if (!isPresetName(value)) {
        throw new Error(`Unknown preset "${value}"; expected one of: ${PRESET_NAMES.join(', ')}`);
      }
      preset = value;
      index++;
    } else if (argument === '--framework') {
      const value = takeValue(args, index, '--framework');
      if (!isFrameworkChoice(value)) {
        throw new Error(`Unknown framework "${value}"; expected one of: ${FRAMEWORK_CHOICES.join(', ')}`);
      }
      framework = value;
      index++;
    } else if (argument.startsWith('--framework=')) {
      const value = argument.slice(12);
      if (!value) throw new Error('--framework requires a value');
      if (!isFrameworkChoice(value)) {
        throw new Error(`Unknown framework "${value}"; expected one of: ${FRAMEWORK_CHOICES.join(', ')}`);
      }
      framework = value;
    } else if (argument === '--from-openapi') {
      fromOpenApi = takeValue(args, index, '--from-openapi');
      index++;
    } else if (argument.startsWith('--from-openapi=')) {
      const value = argument.slice(15);
      if (!value) throw new Error('--from-openapi requires a value');
      fromOpenApi = value;
    } else if (argument === '--data-provider') {
      const value = takeValue(args, index, '--data-provider');
      if (!isDataProviderChoice(value)) {
        throw new Error(`Unknown data provider "${value}"; expected one of: ${DATA_PROVIDER_CHOICES.join(', ')}`);
      }
      dataProvider = value;
      index++;
    } else if (argument === '--auth-provider') {
      const value = takeValue(args, index, '--auth-provider');
      if (!isAuthProviderChoice(value)) {
        throw new Error(`Unknown auth provider "${value}"; expected one of: ${AUTH_PROVIDER_CHOICES.join(', ')}`);
      }
      authProvider = value;
      index++;
    } else if (argument === '--install') {
      installDependencies = true;
    } else if (argument === '--ssr') {
      ssr = true;
    } else if (argument === '--no-ssr') {
      ssr = false;
    } else if (argument === '--no-install') {
      installDependencies = false;
    } else if (argument.startsWith('-')) {
      throw new Error(`Unknown option: ${argument}`);
    } else if (projectName === undefined) {
      projectName = argument;
    } else {
      throw new Error(`Unexpected argument: ${argument}`);
    }
  }

  const resolved: InitArguments = {};
  if (projectName !== undefined) resolved.projectName = projectName;
  if (preset !== undefined) resolved.preset = preset;
  if (framework !== undefined) resolved.framework = framework;
  if (ssr !== undefined) resolved.ssr = ssr;
  if (dataProvider !== undefined) resolved.dataProvider = dataProvider;
  if (authProvider !== undefined) resolved.authProvider = authProvider;
  if (installDependencies !== undefined) resolved.installDependencies = installDependencies;
  if (fromOpenApi !== undefined) resolved.fromOpenApi = fromOpenApi;
  return resolved;
}

export interface ResolvedInitSelections {
  dataProvider: DataProviderChoice;
  authProvider: AuthProviderChoice;
}

/**
 * Applies the preset unless an explicit provider choice overrides it. Returns
 * `undefined` when the caller still needs to prompt.
 */
export function resolvePresetSelections(
  args: InitArguments,
): ResolvedInitSelections | undefined {
  const preset = args.preset === undefined ? undefined : INIT_PRESETS[args.preset];
  const dataProvider = args.dataProvider ?? preset?.dataProvider;
  const authProvider = args.authProvider ?? preset?.authProvider;
  if (dataProvider === undefined || authProvider === undefined) return undefined;
  return { dataProvider, authProvider };
}