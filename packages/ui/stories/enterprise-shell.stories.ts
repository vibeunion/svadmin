import EnterpriseShellStory from './EnterpriseShellStory.svelte';

const meta = {
  title: 'Shell/Lock Screen & Theme Studio',
  component: EnterpriseShellStory,
  parameters: {
    docs: {
      description: {
        component:
          'Admin shell session lock overlay and live design-token settings drawer (radius, base font size, grayscale mode, high contrast).',
      },
    },
  },
};

export default meta;

export const SessionLockScreen = {
  render: () => ({ Component: EnterpriseShellStory, props: { kind: 'lock-screen' } }),
};

export const ThemeTokenDrawer = {
  render: () => ({ Component: EnterpriseShellStory, props: { kind: 'theme-settings' } }),
};
