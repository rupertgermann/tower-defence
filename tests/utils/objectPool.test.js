import { describe, expect, it } from 'vitest';
import {
  acquire,
  createPool,
  getActiveCount,
  getInactiveCount,
  release,
} from '../../src/utils/objectPool.js';

describe('objectPool', () => {
  it('creates an item when empty and tracks active count', () => {
    const pool = createPool((name) => ({ name }));

    const item = acquire(pool, 'first');

    expect(item).toEqual({ name: 'first', __poolSeen: true });
    expect(getActiveCount(pool)).toBe(1);
    expect(getInactiveCount(pool)).toBe(0);
    expect(pool.createdCount).toBe(1);
  });

  it('reuses released instances instead of creating new ones', () => {
    const pool = createPool((name) => ({ name }));
    const first = acquire(pool, 'first');

    expect(release(pool, first)).toBe(true);
    expect(getActiveCount(pool)).toBe(0);
    expect(getInactiveCount(pool)).toBe(1);

    const reused = acquire(pool, 'second');

    expect(reused).toBe(first);
    expect(pool.createdCount).toBe(1);
    expect(getActiveCount(pool)).toBe(1);
    expect(getInactiveCount(pool)).toBe(0);
  });

  it('ignores duplicate releases', () => {
    const pool = createPool(() => ({}));
    const item = acquire(pool);

    expect(release(pool, item)).toBe(true);
    expect(release(pool, item)).toBe(false);
    expect(getInactiveCount(pool)).toBe(1);
  });
});
