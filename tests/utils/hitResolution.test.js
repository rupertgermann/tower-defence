import { describe, expect, it } from 'vitest';
import { resolveProjectileHit } from '../../src/utils/hitResolution.js';

describe('resolveProjectileHit', () => {
  it('returns damage and projectile consumption for a normal hit', () => {
    expect(
      resolveProjectileHit(
        { damage: 20, canHitFlying: true },
        { health: 100, reward: 15, flying: false }
      )
    ).toEqual({
      hit: true,
      projectileConsumed: true,
      damage: 20,
      killed: false,
      healthAfterDamage: 80,
    });
  });

  it('marks killing hits and carries the reward event data', () => {
    expect(
      resolveProjectileHit(
        { damage: 100, canHitFlying: true },
        { health: 75, reward: 25, flying: false }
      )
    ).toEqual({
      hit: true,
      projectileConsumed: true,
      damage: 100,
      killed: true,
      healthAfterDamage: -25,
      reward: 25,
    });
  });

  it('skips flying enemies when the projectile cannot hit flying targets', () => {
    expect(
      resolveProjectileHit(
        { damage: 100, canHitFlying: false },
        { health: 75, reward: 25, flying: true }
      )
    ).toEqual({
      hit: false,
      projectileConsumed: false,
      damage: 0,
      killed: false,
    });
  });

  it('returns slow-effect data for slowing projectiles', () => {
    expect(
      resolveProjectileHit(
        { damage: 10, canHitFlying: true, slowFactor: 0.5, slowDuration: 2000 },
        { health: 50, reward: 15, flying: false }
      )
    ).toEqual({
      hit: true,
      projectileConsumed: true,
      damage: 10,
      killed: false,
      healthAfterDamage: 40,
      slowEffect: {
        factor: 0.5,
        duration: 2000,
      },
    });
  });

  it('consumes the projectile without damage when the enemy is invulnerable', () => {
    expect(
      resolveProjectileHit(
        { damage: 100, canHitFlying: true },
        { health: 75, reward: 25, flying: false, invulnerable: true }
      )
    ).toEqual({
      hit: true,
      projectileConsumed: true,
      damage: 0,
      killed: false,
      healthAfterDamage: 75,
    });
  });
});
