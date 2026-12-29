/**
 * Non-interactive argument parsing for `svadmin init`.
 *
 * Supports the golden-path presets advertised in the platform model:
 * `svadmin init my-app --preset supabase|rest|graphql|simple|pro|enterprise|minimal|lite`.
 * Explicit `--data-provider` / `--auth-provider` override the preset.
 * Both `--flag value` and `--flag=value` forms are supported consistently.
 */
import {
  AUTH_PROVIDER_CHOICES,
  DATA_PROVIDER_CHOICES,
  type AuthProviderChoice,
  type DataProviderChoice,
} from './project-manifest';

export const PRESET_NAMES = [
  'supabase',
  'rest',
  'graphql',
  'simple',
  'pro',
  'enterprise',
  'minimal',
  'lite',
] as const;
export type PresetName = (typeof PRESET_NAMES)[number];

export const FRAMEWORK_CHOICES = ['vite', 'sveltekit'] as const;
export type FrameworkChoice = (typeof FRAMEWORK_CHOICES)[number];

export const VALIDATOR_CHOICES = ['typebox', 'zod'] as const;
export type ValidatorChoice = (typeof VALIDATOR_CHOICES)[number];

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
  minimal: { dataProvider: 'none', authProvider: 'none' },
  lite: { dataProvider: 'simple-rest', authProvider: 'none' },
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
  validator?: ValidatorChoice;
  locale?: string;
  registry?: string;
}

function isPresetName(value: string): value is PresetName {
  return (PRESET_NAMES as readonly string[]).includes(value);
}

function isFrameworkChoice(value: string): value is FrameworkChoice {
  return (FRAMEWORK_CHOICES as readonly string[]).includes(value);
}

function isValidatorChoice(value: string): value is ValidatorChoice {
  return (VALIDATOR_CHOICES as readonly string[]).includes(value);
}

function isDataProviderChoice(value: string): value is DataProviderChoice {
  return (DATA_PROVIDER_CHOICES as readonly string[]).includes(value);
}

function isAuthProviderChoice(value: string): value is AuthProviderChoice {
  return (AUTH_PROVIDER_CHOICES as readonly string[]).includes(value);
}

import { parseArgs } from 'node:util';

export function parseInitArguments(args: string[]): InitArguments {
  const terminatorIndex = args.indexOf('--');
  const optionSlice = terminatorIndex === -1 ? args : args.slice(0, terminatorIndex);
  for (let i = 0; i < optionSlice.length; i += 1) {
    const token = optionSlice[i] ?? '';
    if (token.startsWith('--') && token.endsWith('=')) {
      throw new Error(`${token.slice(0, -1)} requires a value`);
    }
  }

  let parsedResult: ReturnType<typeof parseArgs>;
  try {
    parsedResult = parseArgs({
      args: [...args],
      strict: true,
      allowPositionals: true,
      tokens: true,
      options: {
        preset: { type: 'string' },
        template: { type: 'string' },
        framework: { type: 'string' },
        'from-openapi': { type: 'string' },
        validator: { type: 'string' },
        locale: { type: 'string' },
        registry: { type: 'string' },
        'data-provider': { type: 'string' },
        'auth-provider': { type: 'string' },
        install: { type: 'boolean' },
        'no-install': { type: 'boolean' },
        ssr: { type: 'boolean' },
        'no-ssr': { type: 'boolean' },
      },
    });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    const msg = error instanceof Error ? error.message : String(error);
    if (code === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE') {
      throw new Error(`${msg} (option requires a value)`, { cause: error });
    }
    throw new Error(msg, { cause: error });
  }

  const tokens = parsedResult.tokens ?? [];
  let projectName: string | undefined;
  let preset: PresetName | undefined;
  let framework: FrameworkChoice | undefined;
  let ssr: boolean | undefined;
  let dataProvider: DataProviderChoice | undefined;
  let authProvider: AuthProviderChoice | undefined;
  let installDependencies: boolean | undefined;
  let fromOpenApi: string | undefined;
  let validator: ValidatorChoice | undefined;
  let locale: string | undefined;
  let registry: string | undefined;
  let pastTerminator = false;

  for (const token of tokens) {
    if (token.kind === 'option-terminator') {
      pastTerminator = true;
      continue;
    }
    if (token.kind === 'positional') {
      if (projectName === undefined) {
        projectName = token.value;
        continue;
      }
      throw new Error(`Unexpected argument: ${token.value}`);
    }
    if (token.kind !== 'option') continue;

    const requireNonFlagValue = (flag: string, val: string | undefined): string => {
      if (val === undefined || val === '' || (!pastTerminator && !token.inlineValue && val.startsWith('-'))) {
        throw new Error(`--${flag} requires a value`);
      }
      return val;
    };

    switch (token.name) {
      case 'preset':
      case 'template': {
        const value = requireNonFlagValue(token.name, token.value);
        if (!isPresetName(value)) {
          throw new Error(`Unknown preset "${value}"; expected one of: ${PRESET_NAMES.join(', ')}`);
        }
        preset = value;
        break;
      }
      case 'framework': {
        const value = requireNonFlagValue(token.name, token.value);
        if (!isFrameworkChoice(value)) {
          throw new Error(`Unknown framework "${value}"; expected one of: ${FRAMEWORK_CHOICES.join(', ')}`);
        }
        framework = value;
        break;
      }
      case 'from-openapi':
        fromOpenApi = requireNonFlagValue(token.name, token.value);
        break;
      case 'validator': {
        const value = requireNonFlagValue(token.name, token.value);
        if (!isValidatorChoice(value)) {
          throw new Error(`Unknown validator "${value}"; expected one of: ${VALIDATOR_CHOICES.join(', ')}`);
        }
        validator = value;
        break;
      }
      case 'locale':
        locale = requireNonFlagValue(token.name, token.value);
        break;
      case 'registry':
        registry = requireNonFlagValue(token.name, token.value);
        break;
      case 'data-provider': {
        const value = requireNonFlagValue(token.name, token.value);
        if (!isDataProviderChoice(value)) {
          throw new Error(`Unknown data provider "${value}"; expected one of: ${DATA_PROVIDER_CHOICES.join(', ')}`);
        }
        dataProvider = value;
        break;
      }
      case 'auth-provider': {
        const value = requireNonFlagValue(token.name, token.value);
        if (!isAuthProviderChoice(value)) {
          throw new Error(`Unknown auth provider "${value}"; expected one of: ${AUTH_PROVIDER_CHOICES.join(', ')}`);
        }
        authProvider = value;
        break;
      }
      case 'install':
        installDependencies = true;
        break;
      case 'no-install':
        installDependencies = false;
        break;
      case 'ssr':
        ssr = true;
        break;
      case 'no-ssr':
        ssr = false;
        break;
      default:
        throw new Error(`Unknown option: ${token.rawName}`);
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
  if (validator !== undefined) resolved.validator = validator;
  if (locale !== undefined) resolved.locale = locale;
  if (registry !== undefined) resolved.registry = registry;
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
