import ConfigurationExample from './ConfigurationExample.svelte';

export default {
  title: 'Page Patterns / Configuration',
  component: ConfigurationExample,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'inline-radio',
      options: ['signatures', 'theme-settings'],
      description: 'Configuration surface variant.',
    },
    theme: {
      control: 'inline-radio',
      options: ['light', 'dark'],
      description: 'Preview theme mode.',
    },
    drawerOpen: {
      control: 'boolean',
      description: 'Open state of ThemeSettingsDrawer.',
    },
    showTrigger: {
      control: 'boolean',
      description: 'Show ThemeSettingsDrawer trigger button.',
    },
    drawerTitle: {
      control: 'text',
      description: 'Title displayed in ThemeSettingsDrawer.',
    },
    drawerDescription: {
      control: 'text',
      description: 'Description displayed in ThemeSettingsDrawer.',
    },
  },
  args: {
    kind: 'signatures',
    theme: 'light',
    drawerOpen: false,
    showTrigger: true,
    drawerTitle: 'Theme & Layout Studio',
    drawerDescription: 'Customize color palette, density, radius, and RTL direction.',
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'System configuration forms and ThemeSettingsDrawer interactive token studio.',
      },
    },
  },
};

export const Signatures = {
  args: {
    kind: 'signatures',
  },
};

export const ThemeSettings = {
  args: {
    kind: 'theme-settings',
    drawerOpen: false,
    showTrigger: true,
  },
};
