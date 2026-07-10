import Phaser from 'phaser';
import {
  getPathMetrics,
  getPathProgress,
  stepPath,
} from '../utils/pathMovement.js';

export default class Enemy extends Phaser.GameObjects.Container {
  /**
   * Override the destroy method to handle the data property correctly
   * @param {boolean} fromScene - Whether this Game Object is being destroyed by the Scene
   */
  destroy(fromScene) {
    // Set data to null to prevent Phaser from trying to destroy it
    this.data = null;

    // Call parent destroy method
    super.destroy(fromScene);
  }

  constructor(scene, x, y, type, data, path, options = {}) {
    super(scene, x, y);

    // Add to scene
    scene.add.existing(this);

    // Get difficulty multipliers
    this.settings =
      options.settings ||
      scene.settings ||
      scene.registry?.get?.('settings') ||
      {};
    this.difficultyMultipliers = this.getDifficultyMultipliers(scene);

    // Store enemy data
    this.type = type;
    this.data = { ...data }; // Clone data to avoid modifying original
    this.path = path;
    this.pathMetrics = getPathMetrics(path);

    // Apply difficulty multipliers to enemy stats
    this.applyDifficultyMultipliers();

    // Enemy state
    this.health = this.data.health;
    this.maxHealth = this.data.health;
    this.currentPathIndex = 0;
    this.t = 0; // Position along current path segment (0-1)
    this.reachedEnd = false;
    this.isDying = false;
    this.slowEffects = []; // Array of active slow effects

    // Create enemy sprite
    this.sprite = scene.add.image(0, 0, `enemy_${type}`);
    this.add(this.sprite);

    // Create health bar
    this.createHealthBar();

    // Set up physics body
    scene.physics.world.enable(this);
    this.body.setCircle(16); // Adjust size as needed
    this.syncBody();
  }

  /**
   * Get difficulty multipliers from the scene registry
   * @param {Phaser.Scene} scene - The scene
   * @returns {Object} Difficulty multipliers
   */
  getDifficultyMultipliers(scene) {
    // Get selected difficulty from registry (default to EASY if not set)
    const difficultyKey = scene.registry.get('selectedDifficulty') || 'EASY';
    return this.settings.DIFFICULTY[difficultyKey];
  }

  /**
   * Apply difficulty multipliers to enemy stats
   */
  applyDifficultyMultipliers() {
    // Apply health multiplier
    this.data.health = Math.round(
      this.data.health * this.difficultyMultipliers.enemyHealthMultiplier
    );

    // Apply speed multiplier
    this.data.speed = Math.round(
      this.data.speed * this.difficultyMultipliers.enemySpeedMultiplier
    );

    // Apply reward multiplier
    this.data.reward = Math.round(
      this.data.reward * this.difficultyMultipliers.enemyRewardMultiplier
    );
  }

  /**
   * Create a health bar for the enemy
   */
  createHealthBar() {
    // Health bar background
    this.healthBarBg = this.scene.add.rectangle(0, -20, 32, 5, 0x000000);
    this.healthBarBg.setOrigin(0.5, 0.5);
    this.add(this.healthBarBg);

    // Health bar fill
    this.healthBar = this.scene.add.rectangle(0, -20, 32, 5, 0x00ff00);
    this.healthBar.setOrigin(0.5, 0.5);
    this.add(this.healthBar);
  }

  /**
   * Update method called each frame
   * @param {number} time - Current time
   * @param {number} delta - Time since last update
   */
  update(time, delta) {
    if (this.isDying || this.reachedEnd) return;

    // Update slow effects
    this.updateSlowEffects(time);

    // Move along path
    this.moveAlongPath(delta);

    // Update health bar
    this.updateHealthBar();
  }

  /**
   * Move the enemy along the path
   * @param {number} delta - Time since last update
   */
  moveAlongPath(delta) {
    // Calculate speed (accounting for slow effects)
    let speed = this.data.speed;

    // Apply slow effects
    for (const slowEffect of this.slowEffects) {
      speed *= slowEffect.factor;
    }

    // Convert speed from pixels per second to pixels per frame
    const pixelsToMove = (speed * delta) / 1000;

    const nextState = stepPath(
      this.path,
      {
        currentPathIndex: this.currentPathIndex,
        t: this.t,
        reachedEnd: this.reachedEnd,
      },
      pixelsToMove,
      this.pathMetrics
    );

    this.currentPathIndex = nextState.currentPathIndex;
    this.t = nextState.t;
    this.reachedEnd = nextState.reachedEnd;
    this.x = nextState.x;
    this.y = nextState.y;
    this.rotation = nextState.angle;
    this.syncBody();
  }

  syncBody() {
    this.body?.updateFromGameObject?.();
  }

  /**
   * Update the health bar to reflect current health
   */
  updateHealthBar() {
    const healthPercent = this.health / this.maxHealth;
    this.healthBar.width = 32 * healthPercent;

    // Update color based on health percentage
    if (healthPercent > 0.6) {
      this.healthBar.fillColor = 0x00ff00; // Green
    } else if (healthPercent > 0.3) {
      this.healthBar.fillColor = 0xffff00; // Yellow
    } else {
      this.healthBar.fillColor = 0xff0000; // Red
    }
  }

  /**
   * Apply damage to the enemy
   * @param {number} amount - Amount of damage to apply
   */
  takeDamage(amount) {
    // Reduce health
    this.health -= amount;

    // Check if dead
    if (this.health <= 0) {
      this.die();
    } else {
      // Visual feedback for taking damage
      this.scene.tweens.add({
        targets: this.sprite,
        alpha: 0.5,
        duration: 100,
        yoyo: true,
      });
    }
  }

  /**
   * Kill the enemy
   */
  die() {
    if (this.isDying) return;

    this.isDying = true;

    // Play death animation
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.5,
      duration: 300,
      onComplete: () => {
        // Destroy the enemy
        this.destroy();
      },
    });
  }

  /**
   * Apply a slowing effect to the enemy
   * @param {number} factor - Slow factor (0-1, lower is slower)
   * @param {number} duration - Duration of slow effect in ms
   */
  applySlowEffect(factor, duration) {
    // Create new slow effect
    const slowEffect = {
      factor: factor,
      endTime: this.scene.time.now + duration,
    };

    // Add to active effects
    this.slowEffects.push(slowEffect);

    // Visual feedback
    this.sprite.setTint(0x00ffff);
  }

  /**
   * Update and remove expired slow effects
   * @param {number} time - Current time
   */
  updateSlowEffects(time) {
    // Remove expired slow effects
    this.slowEffects = this.slowEffects.filter(
      (effect) => effect.endTime > time
    );

    // Reset tint if no slow effects are active
    if (this.slowEffects.length === 0) {
      this.sprite.clearTint();
    }
  }

  /**
   * Check if the enemy has reached the end of the path
   * @returns {boolean} True if enemy has reached the end
   */
  hasReachedEnd() {
    return this.reachedEnd;
  }

  /**
   * Check if the enemy is dead
   * @returns {boolean} True if enemy is dead
   */
  isDead() {
    return this.health <= 0;
  }

  /**
   * Get the current position along the path (0-1)
   * @returns {number} Position along path
   */
  getPathProgress() {
    return getPathProgress(
      this.path,
      {
        currentPathIndex: this.currentPathIndex,
        t: this.t,
        reachedEnd: this.reachedEnd,
      },
      this.pathMetrics
    );
  }
}
