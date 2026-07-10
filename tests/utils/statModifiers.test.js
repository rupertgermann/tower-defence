import { describe, expect, it } from 'vitest';
import {
  MIN_FIRE_INTERVAL_MS,
  applyStatModifiers,
  createMultiplierModifier,
} from '../../src/utils/statModifiers.js';

describe('applyStatModifiers', () => {
  it('returns exactly to base stats after repeated add/remove cycles', () => {
    const baseStats = {
      damage: 20,
      range: 150,
      fireRate: 1000,
      projectileSpeed: 300,
    };
    const buff = createMultiplierModifier('support-a', 'fireRate', 0.8);

    let modifiers = [];

    for (let i = 0; i < 100; i++) {
      modifiers = [buff];
      expect(applyStatModifiers(baseStats, modifiers).fireRate).toBe(800);

      modifiers = [];
      expect(applyStatModifiers(baseStats, modifiers)).toEqual(baseStats);
    }
  });

  it('combines simultaneous buffs deterministically from base stats', () => {
    const baseStats = {
      damage: 20,
      range: 150,
      fireRate: 1000,
      projectileSpeed: 300,
    };
    const supportA = createMultiplierModifier('support-a', 'fireRate', 0.8);
    const supportB = createMultiplierModifier('support-b', 'fireRate', 0.75);
    const damageAura = createMultiplierModifier('damage-aura', 'damage', 1.5);

    expect(
      applyStatModifiers(baseStats, [supportA, supportB, damageAura])
    ).toEqual({
      ...baseStats,
      damage: 30,
      fireRate: 600,
    });
    expect(
      applyStatModifiers(baseStats, [damageAura, supportB, supportA])
    ).toEqual({
      ...baseStats,
      damage: 30,
      fireRate: 600,
    });
  });

  it('clamps the effective fire interval above zero', () => {
    const baseStats = {
      damage: 20,
      range: 150,
      fireRate: 1000,
      projectileSpeed: 300,
    };

    expect(
      applyStatModifiers(baseStats, [
        createMultiplierModifier('upgrade-stack', 'fireRate', 0),
        createMultiplierModifier('support-a', 'fireRate', 0.5),
      ]).fireRate
    ).toBe(MIN_FIRE_INTERVAL_MS);
  });
});
