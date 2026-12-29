/**
 * @svadmin/sso — OIDC/OAuth2 SSO AuthProvider plugin
 *
 * Usage:
 * ```ts
 * import { createSSOAuthProvider, createGoogleAuth } from '@svadmin/sso';
 * ```
 */

export { createSSOAuthProvider } from './auth-provider';
export type {
  AuthStateChangeCallback,
  AuthStateChangeEvent,
  GetAccessTokenOptions,
  RefreshLock,
  SSOPermissionResolver,
  SSOPermissionResolverContext,
  SSOAuthProvider,
  SSOConfig,
  SSOIdTokenVerificationConfig,
  SSOSession,
  TokenStorage,
  UpdateSSOSessionOptions,
} from './auth-provider';
export {
  createOIDCJWKSet,
  createPKCEChallenge,
  decodeOIDCIdToken,
  verifyOIDCIdToken,
} from './auth-protocol';
export type {
  OIDCConfig,
  OIDCIdTokenVerificationOptions,
  OIDCVerificationKey,
} from './auth-protocol';
export { SSOAuthError } from './errors';

// Social login presets
export {
  createGoogleAuth,
  createMicrosoftAuth,
  createGitHubAuth,
  createGitLabAuth,
  createKeycloakAuth,
  createAuth0Auth,
  createSupauthAuth,
} from './presets';
export type { PresetOptions } from './presets';

// Auth helpers (PKCE, OIDC discovery, redirect validation)
export {
  generateState,
  generateNonce,
  generateVerifier,
  generateChallenge,
  generateRandomString,
  isValidReturnTo,
  getForwardedOrigin,
  resolveAuthorizeUrl,
  resolveTokenUrl,
} from './auth-helpers';
export type { ForwardedOriginOptions } from './auth-helpers';
