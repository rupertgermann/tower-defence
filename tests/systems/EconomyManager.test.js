import { describe, expect, it } from 'vitest';
import EconomyManager from '../../src/systems/EconomyManager.js';

function createEmitter() {
  const events = [];

  return {
    events,
    emit(name, payload) {
      events.push({ name, payload });
    },
  };
}

function createManager(overrides = {}) {
  const emitter = createEmitter();
  const settings = {
    PLAYER: {
      lives: 20,
      money: 300,
      ...overrides.player,
    },
  };

  return {
    emitter,
    manager: new EconomyManager({ settings, events: emitter }),
    settings,
  };
}

describe('EconomyManager', () => {
  it('starts from injected player settings without a browser global', () => {
    const { manager } = createManager({
      player: { lives: 12, money: 175 },
    });

    expect(manager.getLives()).toBe(12);
    expect(manager.getMoney()).toBe(175);
    expect(manager.getScore()).toBe(0);
    expect(manager.getStats()).toEqual({
      lives: 12,
      money: 175,
      score: 0,
      enemiesKilled: 0,
      towersBuilt: 0,
      wavesCompleted: 0,
    });
  });

  it('adds money and updates score from observable balances', () => {
    const { manager } = createManager();

    manager.addMoney(50);

    expect(manager.getMoney()).toBe(350);
    expect(manager.getScore()).toBe(435);
  });

  it('spends money when affordable and refuses without mutating when too expensive', () => {
    const { manager } = createManager();

    expect(manager.spendMoney(120)).toBe(true);
    expect(manager.getStats()).toMatchObject({
      money: 180,
      towersBuilt: 1,
      score: 423,
    });

    expect(manager.spendMoney(999)).toBe(false);
    expect(manager.getStats()).toMatchObject({
      money: 180,
      towersBuilt: 1,
      score: 423,
    });
  });

  it('clamps lives at zero after damage and updates score', () => {
    const { manager } = createManager();

    manager.takeDamage(7);
    expect(manager.getLives()).toBe(13);
    expect(manager.getScore()).toBe(290);

    manager.takeDamage(99);
    expect(manager.getLives()).toBe(0);
    expect(manager.getScore()).toBe(30);
  });

  it('counts kills and applies the score formula', () => {
    const { manager } = createManager();

    manager.addEnemyKill();
    manager.addEnemyKill(2);

    expect(manager.getStats()).toMatchObject({
      enemiesKilled: 3,
      score: 460,
    });
  });

  it('records an enemy kill with its reward through a single economy path', () => {
    const { manager } = createManager();

    manager.recordEnemyKill(25);

    expect(manager.getStats()).toMatchObject({
      enemiesKilled: 1,
      money: 325,
      score: 442,
    });
  });

  it('awards the wave-completion bonus once per call', () => {
    const { manager } = createManager();

    manager.addWaveCompleted();
    expect(manager.getStats()).toMatchObject({
      wavesCompleted: 1,
      money: 360,
      score: 536,
    });

    manager.addWaveCompleted();
    expect(manager.getStats()).toMatchObject({
      wavesCompleted: 2,
      money: 430,
      score: 643,
    });
  });

  it('emits a bonus message while applying bonus money', () => {
    const { emitter, manager } = createManager();

    manager.awardBonus(25, 'Clean wave');

    expect(manager.getMoney()).toBe(325);
    expect(emitter.events).toEqual([
      {
        name: 'showMessage',
        payload: 'Bonus: +25 gold\nClean wave',
      },
    ]);
  });

  it('resets resources and counters to injected starting values', () => {
    const { manager } = createManager({
      player: { lives: 9, money: 90 },
    });

    manager.addMoney(25);
    manager.spendMoney(50);
    manager.addEnemyKill(3);
    manager.addWaveCompleted();
    manager.takeDamage(4);

    manager.reset();

    expect(manager.getStats()).toEqual({
      lives: 9,
      money: 90,
      score: 0,
      enemiesKilled: 0,
      towersBuilt: 0,
      wavesCompleted: 0,
    });
  });
});
