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

function takeValue(args: string[], index: number, option: string): string {
  const value = args[index + 1];
  if (value === undefined || value.startsWith('-')) {
    throw new Error(`${option} requires a value`);
  }
  return value;
}

function splitLongFlag(argument: string): { flag: string; inlineValue?: string } {
  const eqIndex = argument.indexOf('=');
  if (eqIndex === -1) return { flag: argument };
  const flag = argument.slice(0, eqIndex);
  const inlineValue = argument.slice(eqIndex + 1);
  if (!inlineValue) {
    throw new Error(`${flag} requires a value`);
  }
  return { flag, inlineValue };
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
  let validator: ValidatorChoice | undefined;
  let locale: string | undefined;
  let registry: string | undefined;

  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument === undefined) continue;

    if (!argument.startsWith('-')) {
      if (projectName === undefined) {
        projectName = argument;
        continue;
      }
      throw new Error(`Unexpected argument: ${argument}`);
    }

    const { flag, inlineValue } = argument.startsWith('--')
      ? splitLongFlag(argument)
      : { flag: argument, inlineValue: undefined };

    const consumeValue = (): string => {
      if (inlineValue !== undefined) return inlineValue;
      const value = takeValue(args, index, flag);
      index++;
      return value;
    };

    if (flag === '--preset' || flag === '--template') {
      const value = consumeValue();
      if (!isPresetName(value)) {
        throw new Error(`Unknown preset "${value}"; expected one of: ${PRESET_NAMES.join(', ')}`);
      }
      preset = value;
    } else if (flag === '--framework') {
      const value = consumeValue();
      if (!isFrameworkChoice(value)) {
        throw new Error(`Unknown framework "${value}"; expected one of: ${FRAMEWORK_CHOICES.join(', ')}`);
      }
      framework = value;
    } else if (flag === '--from-openapi') {
      fromOpenApi = consumeValue();
    } else if (flag === '--validator') {
      const value = consumeValue();
      if (!isValidatorChoice(value)) {
        throw new Error(`Unknown validator "${value}"; expected one of: ${VALIDATOR_CHOICES.join(', ')}`);
      }
      validator = value;
    } else if (flag === '--locale') {
      locale = consumeValue();
    } else if (flag === '--registry') {
      registry = consumeValue();
    } else if (flag === '--data-provider') {
      const value = consumeValue();
      if (!isDataProviderChoice(value)) {
        throw new Error(`Unknown data provider "${value}"; expected one of: ${DATA_PROVIDER_CHOICES.join(', ')}`);
      }
      dataProvider = value;
    } else if (flag === '--auth-provider') {
      const value = consumeValue();
      if (!isAuthProviderChoice(value)) {
        throw new Error(`Unknown auth provider "${value}"; expected one of: ${AUTH_PROVIDER_CHOICES.join(', ')}`);
      }
      authProvider = value;
    } else if (flag === '--install' && inlineValue === undefined) {
      installDependencies = true;
    } else if (flag === '--no-install' && inlineValue === undefined) {
      installDependencies = false;
    } else if (flag === '--ssr' && inlineValue === undefined) {
      ssr = true;
    } else if (flag === '--no-ssr' && inlineValue === undefined) {
      ssr = false;
    } else {
      throw new Error(`Unknown option: ${argument}`);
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
