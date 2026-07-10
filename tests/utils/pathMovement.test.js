import { describe, expect, it } from 'vitest';
import {
  getPathMetrics,
  getPathProgress,
  stepPath,
  teleportPath,
} from '../../src/utils/pathMovement.js';

describe('pathMovement', () => {
  it('steps normally along a segment', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];

    const state = stepPath(path, { currentPathIndex: 0, t: 0 }, 4);

    expect(state).toMatchObject({
      currentPathIndex: 0,
      t: 0.4,
      reachedEnd: false,
      x: 4,
      y: 0,
      angle: 0,
    });
    expect(getPathProgress(path, state)).toBeCloseTo(0.4);
  });

  it('carries leftover distance across a segment boundary', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ];

    const state = stepPath(path, { currentPathIndex: 0, t: 0.8 }, 5);

    expect(state.currentPathIndex).toBe(1);
    expect(state.t).toBeCloseTo(0.3);
    expect(state.x).toBeCloseTo(10);
    expect(state.y).toBeCloseTo(3);
    expect(state.reachedEnd).toBe(false);
    expect(getPathProgress(path, state)).toBeCloseTo(0.65);
  });

  it('steps across a zero-length segment with finite position', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];

    const state = stepPath(path, { currentPathIndex: 0, t: 0 }, 4);

    expect(Number.isFinite(state.x)).toBe(true);
    expect(Number.isFinite(state.y)).toBe(true);
    expect(Number.isFinite(state.t)).toBe(true);
    expect(state.currentPathIndex).toBe(1);
    expect(state.t).toBeCloseTo(0.4);
    expect(state.x).toBeCloseTo(4);
    expect(state.y).toBeCloseTo(0);
    expect(getPathProgress(path, state)).toBeCloseTo(0.4);
  });

  it('detects the end of the path and clamps progress', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
    ];

    const state = stepPath(path, { currentPathIndex: 0, t: 0.5 }, 20);

    expect(state).toMatchObject({
      currentPathIndex: 1,
      t: 0,
      reachedEnd: true,
      x: 3,
      y: 4,
    });
    expect(getPathProgress(path, state)).toBe(1);
  });

  it('keeps progress within the normalized path range', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];

    expect(getPathProgress(path, { currentPathIndex: 0, t: -0.5 })).toBe(0);
    expect(getPathProgress(path, { currentPathIndex: 0, t: 1.5 })).toBe(1);
  });

  it('reuses cached path metrics for a path representation', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 6, y: 8 },
      { x: 6, y: 8 },
    ];

    const firstMetrics = getPathMetrics(path);
    const secondMetrics = getPathMetrics(path);

    expect(secondMetrics).toBe(firstMetrics);
    expect(firstMetrics.totalLength).toBe(10);
  });

  it('teleports forward to the requested segment and preserves progress', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 0 },
    ];

    const state = teleportPath(path, { currentPathIndex: 0, t: 0.4 }, 2);

    expect(state).toMatchObject({
      currentPathIndex: 2,
      t: 0,
      reachedEnd: false,
      x: 20,
      y: 0,
    });
    expect(getPathProgress(path, state)).toBeCloseTo(2 / 3);
  });

  it('marks teleport jumps past the final segment as reached end', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
    ];

    const state = teleportPath(path, { currentPathIndex: 1, t: 0.2 }, 2);

    expect(state).toMatchObject({
      currentPathIndex: 2,
      t: 0,
      reachedEnd: true,
      x: 20,
      y: 0,
    });
    expect(getPathProgress(path, state)).toBe(1);
  });
});
