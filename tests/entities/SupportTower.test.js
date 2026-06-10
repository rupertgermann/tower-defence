import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    GameObjects: {
      Container: class {},
    },
    Math: {
      Distance: {
        Between: () => 0,
      },
    },
  },
}));

describe('SupportTower buff modifiers', () => {
  it('adds and removes fire-rate modifiers without mutating tower base stats', async () => {
    const { default: SupportTower } = await import(
      '../../src/entities/SupportTower.js'
    );
    const baseTowerData = {
      damage: 20,
      range: 150,
      fireRate: 1000,
      projectileSpeed: 300,
    };
    const addedModifiers = [];
    const removedModifiers = [];
    const tower = {
      baseTowerData,
      towerData: { ...baseTowerData },
      addStatModifier(modifier) {
        addedModifiers.push(modifier);
      },
      removeStatModifier(modifierId) {
        removedModifiers.push(modifierId);
      },
    };
    const support = {
      buffType: 'fireRate',
      buffAmount: 0.2,
      buffModifierId: Symbol('support-test'),
    };

    SupportTower.prototype.applyBuffToTower.call(support, tower);
    SupportTower.prototype.removeBuff.call(support, tower);

    expect(addedModifiers).toEqual([
      {
        id: support.buffModifierId,
        stat: 'fireRate',
        operation: 'multiply',
        value: 0.8,
      },
    ]);
    expect(removedModifiers).toEqual([support.buffModifierId]);
    expect(tower.baseTowerData).toEqual(baseTowerData);
    expect(tower.towerData).toEqual(baseTowerData);
  });

  it('removes active modifiers when destroyed', async () => {
    const { default: SupportTower } = await import(
      '../../src/entities/SupportTower.js'
    );
    const removedModifiers = [];
    const tower = {
      removeStatModifier(modifierId) {
        removedModifiers.push(modifierId);
      },
    };
    const support = Object.create(SupportTower.prototype);
    support.activeBuffs = new Set([tower]);
    support.buffModifierId = Symbol('support-destroy-test');
    const originalDestroy = Object.getPrototypeOf(SupportTower.prototype).destroy;
    Object.getPrototypeOf(SupportTower.prototype).destroy = vi.fn();

    try {
      SupportTower.prototype.destroy.call(support, false);
    } finally {
      Object.getPrototypeOf(SupportTower.prototype).destroy = originalDestroy;
    }

    expect(removedModifiers).toEqual([support.buffModifierId]);
    expect(support.activeBuffs.size).toBe(0);
  });
});
