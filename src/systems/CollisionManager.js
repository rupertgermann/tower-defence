import { resolveProjectileHit } from '../utils/hitResolution.js';

export default class CollisionManager {
  constructor(scene) {
    this.scene = scene;
  }

  checkCollisions() {
    const projectileGroup = this.scene.projectileManager.projectileGroup;
    const enemyGroup = this.scene.enemyManager.enemyGroup;

    if (this.scene.physics?.overlap) {
      this.scene.physics.overlap(
        projectileGroup,
        enemyGroup,
        this.handleProjectileHit,
        (projectile, enemy) => projectile.active !== false && enemy.active !== false,
        this
      );
      return;
    }

    const projectiles = this.scene.projectileManager.getAll();
    const enemies = this.scene.enemyManager.getAll();
    projectiles.forEach(projectile => {
      enemies.forEach(enemy => {
        if (projectile.active === false || enemy.active === false) return;
        if (this.boundsOverlap(projectile, enemy)) {
          this.handleProjectileHit(projectile, enemy);
        }
      });
    });
  }

  boundsOverlap(projectile, enemy) {
    return Phaser.Geom.Intersects.RectangleToRectangle(
      projectile.getBounds(),
      enemy.getBounds()
    );
  }

  handleProjectileHit(projectile, enemy) {
    if (projectile.active === false || enemy.active === false) return;

    const outcome = resolveProjectileHit(projectile.projectileData, {
      health: enemy.health,
      reward: enemy.data.reward || 0,
      flying: Boolean(enemy.data.flying),
      invulnerable: Boolean(enemy.shieldActive),
    });

    if (!outcome.hit) return;

    if (this.scene.effectSpawner) {
      this.scene.effectSpawner.createHitEffect(enemy.x, enemy.y);
    }

    if (typeof enemy.takeDamage === 'function') {
      enemy.takeDamage(outcome.damage);
    }

    if (outcome.slowEffect && typeof enemy.applySlowEffect === 'function') {
      enemy.applySlowEffect(outcome.slowEffect.factor, outcome.slowEffect.duration);
    }

    if (this.scene.audioManager) {
      this.scene.audioManager.playSound('attack');
    }

    if (outcome.killed) {
      if (this.scene.economyManager) {
        this.scene.economyManager.recordEnemyKill(outcome.reward || 0);
        this.scene.events.emit('updateUI', {
          money: this.scene.economyManager.getMoney(),
          score: this.scene.economyManager.getScore(),
          lives: this.scene.economyManager.getLives(),
        });
      }
      this.scene.enemyManager.removeEnemy(enemy);
      if (this.scene.effectSpawner) {
        this.scene.effectSpawner.createExplosionEffect(enemy.x, enemy.y, 32);
      }
      if (this.scene.audioManager) {
        this.scene.audioManager.playSound('enemy_death');
      }
    }

    this.scene.projectileManager.removeProjectile(projectile);
  }
}
