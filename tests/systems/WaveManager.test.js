import { describe, expect, it } from 'vitest';
import WaveManager from '../../src/systems/WaveManager.js';

function createSettings() {
  return {
    DIFFICULTY: {
      EASY: { name: 'Easy', enemyCountMultiplier: 1, waveCountAdjustment: 0 },
      NORMAL: { name: 'Normal', enemyCountMultiplier: 1.2, waveCountAdjustment: 1 },
      HARD: { name: 'Hard', enemyCountMultiplier: 1.5, waveCountAdjustment: 2 },
      EXPERT: { name: 'Expert', enemyCountMultiplier: 1.8, waveCountAdjustment: 2 },
      INSANE: { name: 'Insane', enemyCountMultiplier: 2, waveCountAdjustment: 2 },
    },
    WAVES: [
      { enemies: ['BASIC'], count: 10, interval: 1000 },
      { enemies: ['BASIC', 'FAST'], count: 20, interval: 900 },
    ],
    EXTRA_WAVES: [
      { enemies: ['ARMORED'], count: 30, interval: 800 },
      { enemies: ['BOSS'], count: 1, interval: 700, bossWave: true },
    ],
  };
}

function createScene(settings, difficulty = 'EASY') {
  const events = [];
  const bonuses = [];

  return {
    settings,
    registry: {
      get(key) {
        if (key === 'selectedDifficulty') return difficulty;
        if (key === 'settings') return settings;
        return undefined;
      },
    },
    events: {
      emit(name, payload) {
        events.push({ name, payload });
      },
    },
    enemyManager: {
      getAll: () => [],
    },
    economyManager: {
      addWaveCompleted: () => bonuses.push('wave'),
    },
    time: {
      delayedCall: () => {},
      addEvent: () => ({ remove: () => {} }),
    },
    spawnEnemy: () => {},
    eventsSeen: events,
    bonuses,
  };
}

describe('WaveManager', () => {
  it('calculates total wave count from base plus difficulty extras', () => {
    const settings = createSettings();

    expect(new WaveManager(createScene(settings, 'EASY')).getTotalWaves()).toBe(2);
    expect(new WaveManager(createScene(settings, 'NORMAL')).getTotalWaves()).toBe(3);
    expect(new WaveManager(createScene(settings, 'HARD')).getTotalWaves()).toBe(4);
  });

  it('scales enemy count and adjusts early enemy mixes by difficulty', () => {
    const manager = new WaveManager(createScene(createSettings(), 'HARD'));

    expect(manager.getWaveData(1)).toMatchObject({
      count: 15,
      enemies: ['BASIC', 'FAST', 'ARMORED'],
    });
    expect(manager.getWaveData(2)).toMatchObject({
      count: 30,
      enemies: ['BASIC', 'FAST'],
    });
  });

  it('looks up extra waves after the base wave list', () => {
    const manager = new WaveManager(createScene(createSettings(), 'HARD'));

    expect(manager.getWaveData(3)).toMatchObject({
      count: 45,
      enemies: ['ARMORED'],
      interval: 800,
    });
    expect(manager.getWaveData(4)).toMatchObject({
      count: 2,
      enemies: ['BOSS'],
      interval: 700,
      bossWave: true,
    });
  });

  it('awards the wave completion bonus through the economy API exactly once', () => {
    const scene = createScene(createSettings());
    const manager = new WaveManager(scene);
    manager.currentWave = 1;
    manager.waveInProgress = true;
    manager.waveData = { count: 3 };
    manager.spawnIndex = 3;

    manager.checkWaveCompletion();
    manager.checkWaveCompletion();

    expect(scene.eventsSeen).toEqual([{ name: 'waveCompleted', payload: 1 }]);
    expect(scene.bonuses).toEqual(['wave']);
  });
});
