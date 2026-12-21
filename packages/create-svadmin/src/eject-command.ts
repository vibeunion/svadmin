import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { ejectUiComponentFiles } from './swizzle-command';

export const EJECT_COMPONENTS = [
  'Layout', 'Sidebar', 'Header', 'LoginPage',
  'AutoTable', 'AutoForm', 'ShowPage', 'ProfilePage',
  'StatsCard', 'AuditLogDrawer', 'LiveIndicator',
  'CommandPalette',
  'PasswordInput', 'BooleanField', 'FieldRenderer',
  'AnomalyBadge', 'Toast',
  'ConfirmDialog', 'TooltipButton', 'Breadcrumbs',
  'ConfigErrorScreen', 'DevTools',
] as const;

export async function ejectCommand(args: string[]): Promise<void> {
  console.log();
  console.log(pc.cyan('  svadmin eject') + pc.dim(' — copy internal components for deep customization'));
  console.log();

  const requested = args.filter((a) => !a.startsWith('-'));
  const toEject = requested.length > 0
    ? requested.filter((name) => {
        if (!(EJECT_COMPONENTS as readonly string[]).includes(name)) {
          console.log(pc.yellow(`  ⚠ Unknown component: ${name} (skipped)`));
          return false;
        }
        return true;
      })
    : [...EJECT_COMPONENTS];

  if (toEject.length === 0) {
    console.log(pc.red('  No valid components to eject.'));
    console.log(`  Available: ${EJECT_COMPONENTS.join(', ')}`);
    return;
  }

  const destDir = path.join(process.cwd(), 'src', 'components', 'svadmin');
  fs.mkdirSync(destDir, { recursive: true });

  let copied = 0;
  for (const name of toEject) {
    const files = ejectUiComponentFiles(`${name}.svelte`, process.cwd(), 'src/components/svadmin');
    if (files.length === 0) {
      console.log(pc.yellow(`  ⚠ ${name}.svelte not found in @svadmin/ui (skipped)`));
      continue;
    }

    for (const file of files) {
      fs.mkdirSync(path.dirname(file.targetFilePath), { recursive: true });
      fs.writeFileSync(file.targetFilePath, file.content, 'utf8');
    }
    console.log(pc.green('  ✔') + ` ${name}.svelte → src/components/svadmin/`);
    copied++;
  }

  console.log();
  if (copied > 0) {
    console.log(pc.green(pc.bold(`  ✔ Ejected ${copied} component(s)`)));
    console.log();
    console.log('  Usage: import overrides in your AdminApp and pass via `components` prop:');
    console.log();
    console.log(pc.dim('    import CustomLayout from "./components/svadmin/Layout.svelte";'));
    console.log(pc.dim('    <AdminApp components={{ Layout: CustomLayout }} ... />'));
  } else {
    console.log(pc.yellow('  No components were ejected.'));
  }
  console.log();
}
