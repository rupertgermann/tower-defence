import Phaser from 'phaser';
import Tower from './Tower.js';
import { createMultiplierModifier } from '../utils/statModifiers.js';

/**
 * SupportTower - Buffs nearby towers' fire rate.
 */
export default class SupportTower extends Tower {
  constructor(scene, x, y, type, data) {
    super(scene, x, y, type, data);
    this.buffType = data.buffType || 'fireRate';
    this.buffAmount = data.buffAmount || 0.2;
    this.buffRadius = data.buffRadius || 120;
    this.buffDuration = 1200; // ms, duration of buff effect
    this.lastBuffTime = 0;
    this.activeBuffs = new Set();
    this.buffModifierId = Symbol(`support-${this.x}-${this.y}-${Date.now()}`);
    // Hide range indicator by default, show buff radius instead
    this.rangeIndicator.setRadius(this.buffRadius);
  }

  /**
   * Remove active buffs before destroying the support tower.
   */
  destroy(fromScene) {
    for (const tower of this.activeBuffs) {
      this.removeBuff(tower);
    }
    this.activeBuffs.clear();
    super.destroy(fromScene);
  }

  /**
   * Apply buff to nearby towers.
   */
  applyBuff(time) {
    // Only buff every buffDuration
    if (time < this.lastBuffTime + this.buffDuration) return;
    this.lastBuffTime = time;

    // Remove expired buffs
    for (const tower of this.activeBuffs) {
      if (!this.isTowerInBuffRange(tower)) {
        this.removeBuff(tower);
        this.activeBuffs.delete(tower);
      }
    }

    // Buff towers in range
    const towers =
      this.scene.towerManager && this.scene.towerManager.getAll
        ? this.scene.towerManager.getAll()
        : [];
    for (const tower of towers) {
      if (tower === this) continue;
      if (this.isTowerInBuffRange(tower)) {
        this.applyBuffToTower(tower);
        this.activeBuffs.add(tower);
      }
    }
  }

  /**
   * Check if a tower is within buff radius.
   */
  isTowerInBuffRange(tower) {
    const distance = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      tower.x,
      tower.y
    );
    return distance <= this.buffRadius;
  }

  /**
   * Apply the buff to a tower.
   */
  applyBuffToTower(tower) {
    if (
      this.buffType !== 'fireRate' ||
      typeof tower.addStatModifier !== 'function'
    ) {
      return;
    }

    tower.addStatModifier(
      createMultiplierModifier(
        this.buffModifierId,
        'fireRate',
        1 - this.buffAmount
      )
    );
  }

  /**
   * Remove the buff from a tower.
   */
  removeBuff(tower) {
    if (typeof tower.removeStatModifier === 'function') {
      tower.removeStatModifier(this.buffModifierId);
    }
  }

  /**
   * Override update to apply buffs.
   */
  update(time) {
    if (!this.isActive) return;
    this.applyBuff(time);
  }
}
