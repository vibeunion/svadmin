<script module lang="ts">
  const BUILTIN_PREFIXES = ['/public-profile', '/account/', '/network/', '/settings'] as const;

  export function isBuiltinAdminRoute(route: string): boolean {
    return BUILTIN_PREFIXES.some((prefix) => route === prefix || route.startsWith(prefix));
  }
</script>

<script lang="ts">
  import type { MenuItem } from '@svadmin/core';
  import LazyPage from './LazyPage.svelte';
  import SettingsPage from './LazySettingsPage.svelte';
  import RouteAccessGuard from './RouteAccessGuard.svelte';
  import { resolveCustomRouteAccess } from './custom-route-access.js';
  import type { NotificationPreferencesProvider } from './NotificationsSettings.svelte';
  import type { MemberDirectoryProvider } from './account/MemberDirectory.svelte';

  const loadPublicProfilePage = () => import('./profile/PublicProfilePage.svelte');
  const loadGetStartedPage = () => import('./account/GetStartedPage.svelte');
  const loadUserProfilePage = () => import('./account/UserProfilePage.svelte');
  const loadCompanyProfilePage = () => import('./account/CompanyProfilePage.svelte');
  const loadSettingsPlainPage = () => import('./account/SettingsPlainPage.svelte');
  const loadSettingsSidebarPage = () => import('./account/SettingsSidebarPage.svelte');
  const loadSettingsEnterprisePage = () => import('./account/SettingsEnterprisePage.svelte');
  const loadImportMembersPage = () => import('./account/ImportMembersPage.svelte');
  const loadMembersStarterPage = () => import('./account/MembersStarterPage.svelte');
  const loadTeamMembersPage = () => import('./account/TeamMembersPage.svelte');
  const loadSecurityLogPage = () => import('./account/SecurityLogPage.svelte');
  const loadUserCardsNFTPage = () => import('./network/UserCardsNFTPage.svelte');
  const loadTeamCrewTablePage = () => import('./network/TeamCrewTablePage.svelte');

  interface Props {
    renderedRoute: string;
    renderedPath?: string | undefined;
    renderedParams: Record<string, string | undefined>;
    menu?: readonly MenuItem[] | undefined;
    notificationPreferencesProvider?: NotificationPreferencesProvider | undefined;
    memberDirectoryProvider?: MemberDirectoryProvider | undefined;
  }

  let {
    renderedRoute,
    renderedPath,
    renderedParams,
    menu,
    notificationPreferencesProvider,
    memberDirectoryProvider,
  }: Props = $props();

  const builtinAccess = $derived(
    menu ? resolveCustomRouteAccess({}, renderedPath ?? renderedRoute, menu, renderedParams) : undefined,
  );
</script>

{#snippet builtinContent()}

{#if renderedRoute === '/public-profile'}
  <LazyPage loader={loadPublicProfilePage} props={{ variant: 'default', initialTab: 'projects' } as const} />
{:else if renderedRoute === '/public-profile/projects/:columns'}
  <LazyPage loader={loadPublicProfilePage} props={{ variant: 'default', initialTab: 'projects', columns: renderedParams['columns']?.includes('3') ? 3 : 2 } as const} />
{:else if renderedRoute === '/public-profile/activity'}
  <LazyPage loader={loadPublicProfilePage} props={{ variant: 'default', initialTab: 'activity' } as const} />
{:else if renderedRoute === '/public-profile/teams'}
  <LazyPage loader={loadPublicProfilePage} props={{ variant: 'default', initialTab: 'teams' } as const} />
{:else if renderedRoute === '/public-profile/profiles/:variant'}
  <LazyPage loader={loadPublicProfilePage} props={{ variant: (renderedParams['variant'] === 'company' || renderedParams['variant'] === 'gamer' || renderedParams['variant'] === 'default' ? renderedParams['variant'] : 'default') as 'company' | 'gamer' | 'default', showSections: true } as const} />
{:else if renderedRoute === '/account/get-started' || renderedRoute === '/account/home/get-started'}
  <LazyPage loader={loadGetStartedPage} props={{}} />
{:else if renderedRoute === '/account/home/user-profile'}
  <LazyPage loader={loadUserProfilePage} props={{}} />
{:else if renderedRoute === '/account/company-profile' || renderedRoute === '/account/home/company-profile'}
  <LazyPage loader={loadCompanyProfilePage} props={{}} />
{:else if renderedRoute === '/account/settings-plain' || renderedRoute === '/account/home/settings-plain'}
  <LazyPage loader={loadSettingsPlainPage} props={notificationPreferencesProvider ? { preferencesProvider: notificationPreferencesProvider } : {}} />
{:else if renderedRoute === '/account/settings-sidebar' || renderedRoute === '/account/home/settings-sidebar'}
  <LazyPage loader={loadSettingsSidebarPage} props={{}} />
{:else if renderedRoute === '/account/settings-enterprise' || renderedRoute === '/account/home/settings-enterprise'}
  <LazyPage loader={loadSettingsEnterprisePage} props={{}} />
{:else if renderedRoute === '/account/:tab'}
  <SettingsPage {...notificationPreferencesProvider ? { preferencesProvider: notificationPreferencesProvider } : {}} />
{:else if renderedRoute === '/account/import-members' || renderedRoute === '/account/members/import-members'}
  <LazyPage loader={loadImportMembersPage} props={{}} />
{:else if renderedRoute === '/account/members-starter' || renderedRoute === '/account/members/members-starter'}
  <LazyPage loader={loadMembersStarterPage} props={memberDirectoryProvider ? { memberProvider: memberDirectoryProvider } : {}} />
{:else if renderedRoute === '/account/team-members' || renderedRoute === '/account/members/team-members'}
  <LazyPage loader={loadTeamMembersPage} props={memberDirectoryProvider ? { memberProvider: memberDirectoryProvider } : {}} />
{:else if renderedRoute === '/account/security-log' || renderedRoute === '/account/security/security-log'}
  <LazyPage loader={loadSecurityLogPage} props={{}} />
{:else if renderedRoute === '/network/user-cards' || renderedRoute === '/network/user-cards/nft'}
  <LazyPage loader={loadUserCardsNFTPage} props={{}} />
{:else if renderedRoute === '/network/team-crew' || renderedRoute === '/network/user-table/team-crew'}
  <LazyPage loader={loadTeamCrewTablePage} props={{}} />
{:else if renderedRoute.startsWith('/settings')}
  <SettingsPage {...notificationPreferencesProvider ? { preferencesProvider: notificationPreferencesProvider } : {}} />
{/if}
{/snippet}

{#if builtinAccess}
  <RouteAccessGuard resource={builtinAccess.resource} action={builtinAccess.action} {...builtinAccess.id === undefined ? {} : { id: builtinAccess.id }}>
    {@render builtinContent()}
  </RouteAccessGuard>
{:else}
  {@render builtinContent()}
{/if}
