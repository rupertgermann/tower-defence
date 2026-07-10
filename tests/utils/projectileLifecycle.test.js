import { describe, expect, it } from 'vitest';
import { releaseExpiredProjectiles } from '../../src/utils/projectileLifecycle.js';

describe('projectileLifecycle', () => {
  it('releases active out-of-bounds projectiles without touching inactive or live ones', () => {
    const released = [];
    const expired = {
      active: true,
      isOutOfBounds: () => true,
    };
    const live = {
      active: true,
      isOutOfBounds: () => false,
    };
    const inactive = {
      active: false,
      isOutOfBounds() {
        throw new Error('inactive projectile should not be checked');
      },
    };

    releaseExpiredProjectiles([expired, live, inactive], projectile => {
      released.push(projectile);
    });

    expect(released).toEqual([expired]);
  });
});
