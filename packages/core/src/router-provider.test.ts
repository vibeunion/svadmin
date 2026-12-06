// Unit tests for RouterProvider implementations
// Router provider tests need a DOM environment or a mock.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createHashRouterProvider, createHistoryRouterProvider } from './router-provider';

describe('createHashRouterProvider (unit — no DOM)', () => {

  test('returns provider with go, back, parse methods', () => {
    const provider = createHashRouterProvider();
    expect(typeof provider.go).toBe('function');
    expect(typeof provider.back).toBe('function');
    expect(typeof provider.parse).toBe('function');
  });
});

describe('createHistoryRouterProvider (unit — no DOM)', () => {
  test('returns provider with go, back, parse methods', () => {
    const provider = createHistoryRouterProvider();
    expect(typeof provider.go).toBe('function');
    expect(typeof provider.back).toBe('function');
    expect(typeof provider.parse).toBe('function');
  });

  test('accepts basePath argument', () => {
    const provider = createHistoryRouterProvider('/admin');
    expect(typeof provider.parse).toBe('function');
  });
});

// DOM-dependent tests — mocked window if not exists
describe('createHashRouterProvider (with mock DOM)', () => {
  let installedWindow = false;

  beforeEach(() => {
    if (typeof globalThis.window === 'undefined') {
      installedWindow = true;
      let _hash = '';
      (globalThis as typeof globalThis & { window: Window & typeof globalThis }).window = {
        location: {
          get hash() { return _hash ? (_hash.startsWith('#') ? _hash : '#' + _hash) : ''; },
          set hash(val) { _hash = val; }
        } as unknown as Location
      } as unknown as Window & typeof globalThis;
    }
  });

  afterEach(() => {
    if (!installedWindow) return;
    delete (globalThis as { window?: unknown }).window;
    installedWindow = false;
  });

  test('parse returns empty segments for root', () => {
    window.location.hash = '';
    const provider = createHashRouterProvider();
    const parsed = provider.parse();
    expect(parsed.pathname).toBe('/');
  });

  test('parse extracts resource from hash', () => {
    window.location.hash = '#/posts';
    const provider = createHashRouterProvider();
    const parsed = provider.parse();
    expect(parsed.pathname).toBe('/posts');
    expect(parsed.resource).toBe('posts');
  });

  test('parse extracts resource, action, and id', () => {
    window.location.hash = '#/posts/edit/42';
    const provider = createHashRouterProvider();
    const parsed = provider.parse();
    expect(parsed.resource).toBe('posts');
    expect(parsed.action).toBe('edit');
    expect(parsed.id).toBe('42');
  });

  test('parse extracts query params from hash', () => {
    window.location.hash = '#/posts?page=2&sort=name';
    const provider = createHashRouterProvider();
    const parsed = provider.parse();
    expect(parsed.params['page']).toBe('2');
    expect(parsed.params['sort']).toBe('name');
  });

  test('go sets window.location.hash', () => {
    const provider = createHashRouterProvider();
    provider.go({ to: '/users' });
    expect(window.location.hash).toBe('#/users');
  });
});
