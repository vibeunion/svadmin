import { describe, expect, it } from 'vitest';
import { templateRoutes } from '../src/features/templates/template-routes';

describe('template route registry', () => {
  it('keeps every gallery entry uniquely addressable', () => {
    const ids = templateRoutes.map((route) => route.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('result-error');
    expect(ids).toContain('exception-404');
    expect(ids).toContain('exception-500');
  });
});
