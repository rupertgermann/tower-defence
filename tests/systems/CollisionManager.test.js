import { describe, expect, it } from 'vitest';
import CollisionManager from '../../src/systems/CollisionManager.js';

function createRect(x, y, width = 10, height = 10) {
  return { x, y, width, height };
}

function installPhaserRectIntersection() {
  globalThis.Phaser = {
    Geom: {
      Intersects: {
        RectangleToRectangle(a, b) {
          return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
          );
        },
      },
    },
  };
}

describe('CollisionManager', () => {
  it('records a killing hit through the economy API exactly once', () => {
    installPhaserRectIntersection();

    const events = [];
    const removedEnemies = [];
    const removedProjectiles = [];
    const effects = [];
    const sounds = [];
    const economyCalls = [];
    const slowEffects = [];

    const projectile = {
      active: true,
      projectileData: {
        damage: 10,
        canHitFlying: true,
        slowFactor: 0.5,
        slowDuration: 2000,
      },
      getBounds: () => createRect(0, 0),
      destroy() {
        this.destroyed = true;
      },
    };
    const enemy = {
      active: true,
      data: { reward: 25 },
      x: 5,
      y: 5,
      health: 10,
      getBounds: () => createRect(0, 0),
      takeDamage(amount) {
        this.health -= amount;
      },
      isDead() {
        return this.health <= 0;
      },
      applySlowEffect: (...args) => slowEffects.push(args),
    };

    const scene = {
      projectileManager: {
        getAll: () => [projectile],
        removeProjectile: (item) => removedProjectiles.push(item),
      },
      enemyManager: {
        getAll: () => [enemy],
        removeEnemy: (item) => removedEnemies.push(item),
      },
      economyManager: {
        recordEnemyKill: (...args) => economyCalls.push(args),
        getMoney: () => 325,
        getScore: () => 442,
        getLives: () => 20,
      },
      events: {
        emit: (name, payload) => events.push({ name, payload }),
      },
      effectSpawner: {
        createHitEffect: (...args) => effects.push(['hit', ...args]),
        createExplosionEffect: (...args) => effects.push(['explosion', ...args]),
      },
      audioManager: {
        playSound: (name) => sounds.push(name),
      },
    };

    new CollisionManager(scene).checkCollisions();

    expect(economyCalls).toEqual([[25]]);
    expect(slowEffects).toEqual([[0.5, 2000]]);
    expect(events).toEqual([
      {
        name: 'updateUI',
        payload: { money: 325, score: 442, lives: 20 },
      },
    ]);
    expect(removedEnemies).toEqual([enemy]);
    expect(removedProjectiles).toEqual([projectile]);
    expect(projectile.destroyed).toBeUndefined();
    expect(effects).toEqual([
      ['hit', 5, 5],
      ['explosion', 5, 5, 32],
    ]);
    expect(sounds).toEqual(['attack', 'enemy_death']);
  });

  it('uses Arcade overlap groups when physics is available', () => {
    const projectile = {
      active: true,
      projectileData: {
        damage: 1,
        canHitFlying: true,
      },
    };
    const enemy = {
      active: true,
      data: { reward: 0 },
      x: 10,
      y: 20,
      health: 5,
      takeDamage(amount) {
        this.health -= amount;
      },
    };
    const overlaps = [];
    const removedProjectiles = [];
    const projectileGroup = { name: 'projectiles' };
    const enemyGroup = { name: 'enemies' };

    const scene = {
      physics: {
        overlap(groupA, groupB, callback, process, context) {
          overlaps.push([groupA, groupB]);
          if (process(projectile, enemy)) {
            callback.call(context, projectile, enemy);
          }
        },
      },
      projectileManager: {
        projectileGroup,
        removeProjectile: (item) => removedProjectiles.push(item),
      },
      enemyManager: {
        enemyGroup,
      },
      events: { emit: () => {} },
    };

    new CollisionManager(scene).checkCollisions();

    expect(overlaps).toEqual([[projectileGroup, enemyGroup]]);
    expect(enemy.health).toBe(4);
    expect(removedProjectiles).toEqual([projectile]);
  });

  it('does not apply duplicate hits when many overlap candidates are reported', () => {
    const projectiles = Array.from({ length: 20 }, (_, index) => ({
      active: true,
      id: `projectile-${index}`,
      projectileData: {
        damage: 3,
        canHitFlying: true,
      },
    }));
    const enemies = Array.from({ length: 30 }, (_, index) => ({
      active: true,
      id: `enemy-${index}`,
      data: { reward: 0 },
      x: 10 + index,
      y: 20,
      health: 10000,
      takeDamage(amount) {
        this.health -= amount;
      },
    }));
    const removedProjectiles = [];

    const scene = {
      physics: {
        overlap(groupA, groupB, callback, process, context) {
          groupA.items.forEach(projectile => {
            groupB.items.forEach(enemy => {
              if (process(projectile, enemy)) {
                callback.call(context, projectile, enemy);
              }
            });
          });
        },
      },
      projectileManager: {
        projectileGroup: { items: projectiles },
        removeProjectile(projectile) {
          projectile.active = false;
          removedProjectiles.push(projectile.id);
        },
      },
      enemyManager: {
        enemyGroup: { items: enemies },
      },
      events: { emit: () => {} },
    };

    new CollisionManager(scene).checkCollisions();

    expect(removedProjectiles).toHaveLength(projectiles.length);
    expect(new Set(removedProjectiles).size).toBe(projectiles.length);
    expect(enemies.reduce((sum, enemy) => sum + (10000 - enemy.health), 0))
      .toBe(projectiles.length * 3);
  });
});
