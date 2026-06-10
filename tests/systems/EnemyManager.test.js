import { describe, expect, it } from 'vitest';
import EnemyManager from '../../src/systems/EnemyManager.js';

function createGroup() {
  const children = [];
  return {
    add(item) {
      children.push(item);
    },
    getChildren() {
      return children;
    },
    remove(item) {
      const index = children.indexOf(item);
      if (index !== -1) children.splice(index, 1);
      item.removed = true;
    },
    clear() {
      children.length = 0;
    },
  };
}

describe('EnemyManager', () => {
  it('applies reached-end damage once and removes the enemy', () => {
    const group = createGroup();
    const damage = [];
    const events = [];
    const enemy = {
      data: { damage: 7 },
      update() {},
      hasReachedEnd: () => true,
      destroy() {
        this.destroyed = true;
      },
    };
    const manager = new EnemyManager({
      add: { group: () => group },
      economyManager: {
        takeDamage: amount => damage.push(amount),
        getLives: () => 13,
      },
      events: {
        emit: (name, payload) => events.push({ name, payload }),
      },
      gameOver: () => events.push({ name: 'gameOver' }),
    });

    manager.addEnemy(enemy);
    manager.update(0, 16);
    manager.update(16, 16);

    expect(damage).toEqual([7]);
    expect(enemy.destroyed).toBe(true);
    expect(enemy.removed).toBe(true);
    expect(group.getChildren()).toEqual([]);
    expect(events).toEqual([
      { name: 'updateUI', payload: { lives: 13 } },
    ]);
  });
});
