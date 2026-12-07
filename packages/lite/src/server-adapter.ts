import { definedOptions } from '@svadmin/core/options';
/**
 * @svadmin/lite — Server Adapter
 *
 * Bridges @svadmin/core DataProvider into SvelteKit server loaders and form actions.
 * All data fetching happens on the server; optional client-side enhancement is
 * limited to interaction affordances such as dynamic array rows.
 */
import type {
  DataProvider, AuthProvider, AuthActionResult,
  ResourceDefinition, Sort,
} from '@svadmin/core';
import { redirect, isRedirect, type RequestEvent } from '@sveltejs/kit';
import {
  listRequestFilters,
  listRequestFilterValues,
  listRequestState,
} from './server-adapter-filters';
import {
  formDataToObject,
  formValuesForResponse,
  readRecordId,
  toSafeLocalRedirect,
  validateFormVariables,
} from './server-adapter-form';

// ─── List Loader ──────────────────────────────────────────────

export interface ListLoaderResult {
  records: Record<string, unknown>[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  /** Aliases consumed directly by LiteListPage. */
  pagination: { page: number; perPage: number };
  currentSort?: string;
  currentOrder?: 'asc' | 'desc';
  currentSearch?: string;
  currentFilters?: Record<string, string>;
  resource: ResourceDefinition;
}

/**
 * Creates a SvelteKit `load` function that fetches a resource list
 * via the DataProvider. All state is driven by URL search params.
 */
export function createListLoader(
  dp: DataProvider,
  resource: ResourceDefinition,
) {
  return async ({ url }: { url: URL }): Promise<ListLoaderResult> => {
    const { page, pageSize, sort, order, search } = listRequestState(url, resource);
    const sorters: Sort[] = sort ? [{ field: sort, order }] : [];
    const listResponse = await dp.getList({
      resource: resource.name,
      pagination: { current: page, pageSize },
      sorters,
      filters: listRequestFilters(resource, url),
    });

    return definedOptions({
      records: listResponse.data as Record<string, unknown>[],
      total: listResponse.total,
      page,
      pageSize,
      totalPages: Math.ceil(listResponse.total / pageSize),
      sort,
      order,
      search,
      pagination: { page, perPage: pageSize },
      currentSort: sort,
      currentOrder: order,
      currentSearch: search,
      currentFilters: listRequestFilterValues(resource, url),
      resource,
    });
  };
}

// ─── Detail Loader ────────────────────────────────────────────

export function createDetailLoader(
  dp: DataProvider,
  resource: ResourceDefinition,
) {
  return async ({ params }: { params: { id: string } }) => {
    const result = await dp.getOne({
      resource: resource.name,
      id: params.id,
    });
    return { record: result.data as Record<string, unknown>, resource };
  };
}

// ─── CRUD Form Actions ────────────────────────────────────────

/**
 * Creates SvelteKit form actions for create / update / delete.
 * Works with standard `<form method="POST">` submissions — no JS needed.
 */
export function createCrudActions(
  dp: DataProvider,
  resource: ResourceDefinition,
) {
  const pk = resource.primaryKey ?? 'id';

  return {
    create: async ({ request }: RequestEvent) => {
      if (resource.canCreate === false) {
        return { success: false, error: 'Create is disabled for this resource' };
      }
      const formData = await request.formData();
      const submittedValues = formDataToObject(formData, resource.fields);
      const validation = validateFormVariables(resource, 'create', submittedValues);
      if (!validation.success) return validation.failure;
      const variables = validation.data;
      try {
        const result = await dp.create({ resource: resource.name, variables });
        return { success: true, id: (result.data as Record<string, unknown>)[pk] };
      } catch (caughtError) {
        if (isRedirect(caughtError)) throw caughtError;
        return {
          success: false,
          error: 'Create failed',
          values: formValuesForResponse(resource.fields, variables),
        };
      }
    },

    update: async ({ request }: RequestEvent) => {
      if (resource.canEdit === false) {
        return { success: false, error: 'Edit is disabled for this resource' };
      }
      const formData = await request.formData();
      const id = readRecordId(formData.get('_id'));
      if (!id) return { success: false, error: 'Missing record id' };
      formData.delete('_id');
      const submittedValues = formDataToObject(formData, resource.fields);
      const validation = validateFormVariables(resource, 'edit', submittedValues);
      if (!validation.success) return validation.failure;
      const variables = validation.data;
      try {
        await dp.update({ resource: resource.name, id, variables });
        return { success: true };
      } catch (caughtError) {
        if (isRedirect(caughtError)) throw caughtError;
        return {
          success: false,
          error: 'Update failed',
          values: formValuesForResponse(resource.fields, variables),
        };
      }
    },

    delete: async ({ request }: RequestEvent) => {
      if (resource.canDelete === false) {
        return { success: false, error: 'Delete is disabled for this resource' };
      }
      const formData = await request.formData();
      const id = readRecordId(formData.get('id'));
      if (!id) return { success: false, error: 'Missing record id' };
      const redirectTo = toSafeLocalRedirect(formData.get('redirect'));
      try {
        await dp.deleteOne({ resource: resource.name, id });
        if (redirectTo) throw redirect(303, redirectTo);
        return { success: true };
      } catch (caughtError) {
        if (isRedirect(caughtError)) throw caughtError;
        return { success: false, error: 'Delete failed' };
      }
    },

    batchDelete: async ({ request }: RequestEvent) => {
      if (resource.canDelete === false) {
        return { success: false, error: 'Delete is disabled for this resource' };
      }
      const formData = await request.formData();
      const ids = formData.getAll('ids').map(v => String(v).trim()).filter(Boolean);
      if (ids.length === 0) return { success: false, error: 'No records selected' };
      const redirectTo = toSafeLocalRedirect(formData.get('redirect'));
      try {
        if (dp.deleteMany) {
          await dp.deleteMany({ resource: resource.name, ids });
        } else {
          await Promise.all(ids.map(id => dp.deleteOne({ resource: resource.name, id })));
        }
        if (redirectTo) throw redirect(303, redirectTo);
        return { success: true };
      } catch (caughtError) {
        if (isRedirect(caughtError)) throw caughtError;
        return { success: false, error: 'Batch delete failed' };
      }
    },
  };
}

// ─── Auth Helpers ─────────────────────────────────────────────

/**
 * Creates a SvelteKit server hook that checks auth via AuthProvider
 * and redirects unauthenticated users to a login page.
 */
export function createAuthGuard(
  authProvider: AuthProvider,
  loginPath = '/lite/login',
) {
  const loginSegmentStart = loginPath.lastIndexOf('/');
  const authBasePath = loginSegmentStart > 0
    ? loginPath.slice(0, loginSegmentStart)
    : '';
  const allowedPublicPaths = new Set([
    loginPath,
    `${authBasePath}/register`,
    `${authBasePath}/forgot-password`,
    `${authBasePath}/update-password`,
  ]);

  return async ({ event, resolve }: { event: RequestEvent; resolve: (event: RequestEvent) => Promise<Response> }) => {
    if (allowedPublicPaths.has(event.url.pathname)) {
      return resolve(event);
    }

    try {
      const check = await authProvider.check();
      if (!check.authenticated) {
        event.cookies.delete('svadmin-session', { path: '/' });
        return new Response(null, {
          status: 302,
          headers: { Location: toSafeLocalRedirect(check.redirectTo) ?? loginPath },
        });
      }
    } catch {
      // Authentication checks fail closed so provider errors never expose a protected page.
      event.cookies.delete('svadmin-session', { path: '/' });
      return new Response(null, {
        status: 302,
        headers: { Location: loginPath },
      });
    }
    return resolve(event);
  };
}

/**
 * Creates the form actions used by all exported Lite authentication pages.
 */
export function createAuthActions(authProvider: AuthProvider) {
  type AuthFormMethod = (params: Record<string, unknown>) => Promise<AuthActionResult>;

  async function readAuthParams(request: Request): Promise<Record<string, unknown>> {
    return Object.fromEntries(await request.formData());
  }

  function validatePasswordConfirmation(authParams: Record<string, unknown>):
    | { valid: true; providerParams: Record<string, unknown> }
    | { valid: false; error: string } {
    const { confirmPassword, ...providerParams } = authParams;
    const password = authParams['password'];
    if (typeof password !== 'string'
      || password.length === 0
      || typeof confirmPassword !== 'string'
      || confirmPassword.length === 0) {
      return { valid: false, error: 'Password and confirmation are required' };
    }
    if (password !== confirmPassword) {
      return { valid: false, error: 'Passwords do not match' };
    }
    return { valid: true, providerParams };
  }

  async function runAuthFormAction(
    providerMethod: AuthFormMethod | undefined,
    authParams: Record<string, unknown>,
    unsupportedMessage: string,
    failureMessage: string,
  ) {
    if (!providerMethod) return { success: false, error: unsupportedMessage };
    try {
      const authResult = await providerMethod.call(authProvider, authParams);
      if (!authResult.success) {
        return { success: false, error: authResult.error?.message ?? 'Authentication action failed' };
      }
      if (authResult.redirectTo) throw redirect(303, authResult.redirectTo);
      return { success: true };
    } catch (caughtError) {
      if (isRedirect(caughtError)) throw caughtError;
      return { success: false, error: failureMessage };
    }
  }

  return {
    login: async ({ request, cookies, url }: RequestEvent) => {
      const authParams = await readAuthParams(request);
      try {
        const loginResult = await authProvider.login(authParams);
        if (loginResult.success) {
          cookies.set('svadmin-session', 'active', {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: url.protocol === 'https:',
            maxAge: 60 * 60 * 24 * 7, // 7 days
          });
          throw redirect(303, loginResult.redirectTo ?? '/lite');
        }
        return { success: false, error: loginResult.error?.message ?? 'Login failed' };
      } catch (caughtError) {
        if (isRedirect(caughtError)) throw caughtError;
        return { success: false, error: 'Login failed' };
      }
    },

    logout: async ({ cookies }: RequestEvent) => {
      let logoutResult: AuthActionResult;
      try {
        logoutResult = await authProvider.logout();
      } catch {
        cookies.delete('svadmin-session', { path: '/' });
        return { success: false, error: 'Logout failed' };
      }
      cookies.delete('svadmin-session', { path: '/' });
      if (!logoutResult.success) {
        return { success: false, error: logoutResult.error?.message ?? 'Logout failed' };
      }
      if (logoutResult.redirectTo) throw redirect(303, logoutResult.redirectTo);
      return { success: true };
    },

    register: async ({ request }: RequestEvent) => {
      const confirmation = validatePasswordConfirmation(await readAuthParams(request));
      if (!confirmation.valid) return { success: false, error: confirmation.error };
      return runAuthFormAction(
        authProvider.register,
        confirmation.providerParams,
        'Registration is not supported by this AuthProvider',
        'Registration failed',
      );
    },

    forgot_password: async ({ request }: RequestEvent) => runAuthFormAction(
      authProvider.forgotPassword,
      await readAuthParams(request),
      'Password recovery is not supported by this AuthProvider',
      'Password recovery failed',
    ),

    update_password: async ({ request }: RequestEvent) => {
      const confirmation = validatePasswordConfirmation(await readAuthParams(request));
      if (!confirmation.valid) return { success: false, error: confirmation.error };
      return runAuthFormAction(
        authProvider.updatePassword,
        confirmation.providerParams,
        'Password updates are not supported by this AuthProvider',
        'Password update failed',
      );
    },

    update_profile: async ({ request }: RequestEvent) => runAuthFormAction(
      (authProvider.updateProfile ?? authProvider.updateIdentity) as AuthFormMethod | undefined,
      await readAuthParams(request),
      'Profile updates are not supported by this AuthProvider',
      'Profile update failed',
    ),
  };
}

// ─── UA Detection ─────────────────────────────────────────────

export {
  createLegacyRedirectHook,
  getLegacyRedirectLocation,
  isLegacyBrowser,
  type LegacyRedirectOptions,
} from './server-adapter-form';
