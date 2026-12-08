import { afterEach, describe, expect, it } from 'vitest';
import { captureAdminContext, resetContext, setResources } from './context.svelte';
import type { ResourceDefinition } from './types';

function makeResource(name: string, identifier?: string): ResourceDefinition {
  return {
    name,
    label: name,
    fields: [],
    ...(identifier ? { identifier } : {}),
  };
}

describe('AdminContext O(1) resource lookup cache', () => {
  afterEach(() => {
    resetContext();
  });

  it('resolves resources by name and identifier while preserving first-match priority', () => {
    const first = makeResource('orders', 'primary-orders');
    const second = makeResource('orders', 'archived-orders');
    const users = makeResource('users');
    setResources([first, second, users]);

    const ctx = captureAdminContext();
    expect(ctx.getResource('orders')).toBe(first);
    expect(ctx.getResource('primary-orders')).toBe(first);
    expect(ctx.getResource('archived-orders')).toBe(second);
    expect(ctx.getResource('users')).toBe(users);
    expect(() => ctx.getResource('missing')).toThrow('Resource "missing" not found');
  });

  it('stays consistent after replacing or mutating the resources array', () => {
    const list: ResourceDefinition[] = [makeResource('posts')];
    setResources(list);
    const ctx = captureAdminContext();
    expect(ctx.getResource('posts')).toBe(list[0]);

    // 原地 push 新资源时缓存因 length 变化自动重建
    const comments = makeResource('comments', 'post-comments');
    list.push(comments);
    expect(ctx.getResource('comments')).toBe(comments);
    expect(ctx.getResource('post-comments')).toBe(comments);

    // 替换为新数组引用时独立索引
    const next = [makeResource('invoices')];
    setResources(next);
    expect(ctx.getResource('invoices')).toBe(next[0]);
    expect(() => ctx.getResource('posts')).toThrow('Resource "posts" not found');
  });
});
