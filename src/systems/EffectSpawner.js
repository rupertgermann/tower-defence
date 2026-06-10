import {
  acquire,
  clearPool,
  createPool,
  release,
} from '../utils/objectPool.js';

const HIT_POOL_SIZE = 8;
const EXPLOSION_POOL_SIZE = 4;

export default class EffectSpawner {
  constructor(scene) {
    this.scene = scene;
    this.hitPool = createPool(config => this.createEmitter(config));
    this.explosionPool = createPool(config => this.createEmitter(config));

    this.warmPool(this.hitPool, HIT_POOL_SIZE, this.hitConfig('basic'));
    this.warmPool(this.explosionPool, EXPLOSION_POOL_SIZE, this.explosionConfig(32));
  }

  createHitEffect(x, y, type = 'basic') {
    const config = this.hitConfig(type);
    const emitter = this.acquireEmitter(this.hitPool, config);

    emitter.explode(10, x, y);
    this.releaseLater(this.hitPool, emitter, 350);
  }

  createExplosionEffect(x, y, radius) {
    const config = this.explosionConfig(radius);
    const emitter = this.acquireEmitter(this.explosionPool, config);

    emitter.explode(20, x, y);
    this.releaseLater(this.explosionPool, emitter, 550);
  }

  hitConfig(type = 'basic') {
    let tint;
    if (type === 'aoe') {
      tint = 0xff6600;
    } else if (type === 'slow') {
      tint = 0x00ffff;
    } else {
      tint = 0xffff00;
    }

    return {
      tint,
      lifespan: 350,
      speed: { min: 80, max: 160 },
      scale: { start: 0.4, end: 0 },
      quantity: 10,
      alpha: { start: 1, end: 0 },
      angle: { min: 0, max: 360 },
      blendMode: 'ADD',
    };
  }

  explosionConfig(radius) {
    return {
      lifespan: 500,
      speed: { min: 100, max: 220 },
      scale: { start: radius / 120, end: 0 },
      quantity: 20,
      alpha: { start: 0.9, end: 0 },
      angle: { min: 0, max: 360 },
      blendMode: 'ADD',
    };
  }

  createEmitter(config) {
    const emitter = this.scene.add.particles(0, 0, 'explosion', config);
    emitter.stop?.();
    return emitter;
  }

  warmPool(pool, size, config) {
    const emitters = [];
    for (let i = 0; i < size; i++) {
      emitters.push(acquire(pool, config));
    }
    emitters.forEach(emitter => release(pool, emitter));
  }

  acquireEmitter(pool, config) {
    const emitter = acquire(pool, config);
    emitter.stop?.();
    emitter.setConfig?.(config);
    return emitter;
  }

  releaseLater(pool, emitter, delay) {
    this.scene.time.delayedCall(delay, () => {
      if (emitter.active === false || emitter.destroyed) return;
      emitter.stop?.();
      release(pool, emitter);
    });
  }

  clear() {
    this.destroyPool(this.hitPool);
    this.destroyPool(this.explosionPool);
  }

  destroyPool(pool) {
    [...pool.active, ...pool.inactive].forEach(emitter => {
      emitter.stop?.();
      emitter.destroy?.();
    });
    clearPool(pool);
  }
}
