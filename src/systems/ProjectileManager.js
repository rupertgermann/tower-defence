import Projectile from '../entities/Projectile.js';
import {
  acquire,
  clearPool,
  createPool,
  release,
} from '../utils/objectPool.js';
import { releaseExpiredProjectiles } from '../utils/projectileLifecycle.js';

export default class ProjectileManager {
  constructor(scene) {
    this.scene = scene;
    this.projectileGroup = this.scene.physics?.add?.group
      ? this.scene.physics.add.group()
      : this.scene.add.group();
    this.projectilePool = createPool((tower, target, type, data) => {
      const projectile = new Projectile(
        this.scene,
        tower.x,
        tower.y,
        type,
        data,
        target
      );
      this.projectileGroup.add(projectile);
      return projectile;
    });
  }

  update(time, delta) {
    const projectiles = this.projectileGroup.getChildren();
    projectiles.forEach(projectile => {
      if (!projectile.active) return;
      projectile.update(time, delta);
    });
    releaseExpiredProjectiles(projectiles, projectile => this.releaseProjectile(projectile));
  }

  spawnProjectile(tower, target, type, data) {
    const projectile = acquire(this.projectilePool, tower, target, type, data);
    projectile.reset(tower.x, tower.y, type, data, target);
    return projectile;
  }

  addProjectile(projectile) {
    this.projectileGroup.add(projectile);
    this.projectilePool.active.add(projectile);
  }

  removeProjectile(projectile) {
    this.releaseProjectile(projectile);
  }

  releaseProjectile(projectile) {
    projectile.deactivate?.();
    release(this.projectilePool, projectile);
  }

  getAll() {
    return this.projectileGroup.getChildren().filter(projectile => projectile.active);
  }

  clear() {
    this.projectileGroup.clear(true, true);
    clearPool(this.projectilePool);
  }
}
