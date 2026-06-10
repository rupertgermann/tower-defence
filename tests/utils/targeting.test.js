import { describe, expect, it } from 'vitest';
import { selectTargetsByProgress } from '../../src/utils/targeting.js';

function enemy(name, x, progress, overrides = {}) {
  return {
    name,
    x,
    y: 0,
    data: {},
    getPathProgress: () => progress,
    isDead: () => false,
    ...overrides,
  };
}

describe('selectTargetsByProgress', () => {
  it('filters targets outside range', () => {
    const targets = selectTargetsByProgress(
      [enemy('near', 4, 0.1), enemy('far', 12, 0.9)],
      {
        origin: { x: 0, y: 0 },
        range: 5,
        count: 3,
      }
    );

    expect(targets.map((target) => target.name)).toEqual(['near']);
  });

  it('filters flying enemies when the tower cannot target flying', () => {
    const ground = enemy('ground', 3, 0.2);
    const flying = enemy('flying', 2, 0.9, { data: { flying: true } });

    const targets = selectTargetsByProgress([ground, flying], {
      origin: { x: 0, y: 0 },
      range: 5,
      count: 3,
      canTargetFlying: false,
    });

    expect(targets).toEqual([ground]);
  });

  it('keeps flying enemies when the tower can target flying', () => {
    const ground = enemy('ground', 3, 0.2);
    const flying = enemy('flying', 2, 0.9, { data: { flying: true } });

    const targets = selectTargetsByProgress([ground, flying], {
      origin: { x: 0, y: 0 },
      range: 5,
      count: 3,
      canTargetFlying: true,
    });

    expect(targets).toEqual([flying, ground]);
  });

  it('orders targets by furthest path progress', () => {
    const first = enemy('first', 1, 0.8);
    const second = enemy('second', 1, 0.35);
    const third = enemy('third', 1, 0.6);

    const targets = selectTargetsByProgress([second, first, third], {
      origin: { x: 0, y: 0 },
      range: 5,
      count: 3,
    });

    expect(targets).toEqual([first, third, second]);
  });

  it('takes only the requested number of targets', () => {
    const first = enemy('first', 1, 0.8);
    const second = enemy('second', 1, 0.7);
    const third = enemy('third', 1, 0.6);

    const targets = selectTargetsByProgress([third, first, second], {
      origin: { x: 0, y: 0 },
      range: 5,
      count: 2,
    });

    expect(targets).toEqual([first, second]);
  });

  it('returns an empty result when no enemies are targetable', () => {
    const targets = selectTargetsByProgress(
      [
        enemy('dead', 1, 0.8, { isDead: () => true }),
        enemy('outside', 20, 0.9),
      ],
      {
        origin: { x: 0, y: 0 },
        range: 5,
        count: 3,
      }
    );

    expect(targets).toEqual([]);
  });
});
