import { describe, expect, it } from 'vitest';
import EffectSpawner from '../../src/systems/EffectSpawner.js';

function createScene() {
  const emitters = [];
  const delayedCalls = [];

  return {
    emitters,
    delayedCalls,
    add: {
      particles(x, y, texture, config) {
        const emitter = {
          x,
          y,
          texture,
          config,
          explosions: [],
          stopped: 0,
          destroyed: false,
          setConfig(nextConfig) {
            this.config = nextConfig;
          },
          explode(quantity, px, py) {
            this.explosions.push({ quantity, x: px, y: py });
          },
          stop() {
            this.stopped++;
          },
          destroy() {
            this.destroyed = true;
          },
        };
        emitters.push(emitter);
        return emitter;
      },
    },
    time: {
      delayedCall(delay, callback) {
        delayedCalls.push({ delay, callback });
      },
    },
  };
}

describe('EffectSpawner', () => {
  it('reuses pooled hit emitters after their release delay', () => {
    const scene = createScene();
    const spawner = new EffectSpawner(scene);
    const warmedCount = scene.emitters.length;

    spawner.createHitEffect(12, 24, 'slow');
    expect(scene.emitters.length).toBe(warmedCount);
    expect(scene.delayedCalls.at(-1).delay).toBe(350);

    scene.delayedCalls.at(-1).callback();
    spawner.createHitEffect(30, 40, 'aoe');

    expect(scene.emitters.length).toBe(warmedCount);
    expect(spawner.hitPool.createdCount).toBe(8);
  });

  it('destroys pooled emitters on clear', () => {
    const scene = createScene();
    const spawner = new EffectSpawner(scene);

    spawner.createExplosionEffect(10, 20, 48);
    spawner.clear();

    expect(scene.emitters.every(emitter => emitter.destroyed)).toBe(true);
    expect(spawner.hitPool.active.size).toBe(0);
    expect(spawner.explosionPool.active.size).toBe(0);
  });
});
