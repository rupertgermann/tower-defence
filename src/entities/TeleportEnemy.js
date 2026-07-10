import Enemy from './Enemy.js';
import { teleportPath } from '../utils/pathMovement.js';

/**
 * Enemy that can teleport forward along the path.
 */
export default class TeleportEnemy extends Enemy {
  constructor(scene, x, y, type, data, path) {
    super(scene, x, y, type, data, path);

    this.teleportInterval = data.teleportInterval || 2500; // ms
    this.teleportDistance = data.teleportDistance || 2; // segments to skip
    this.lastTeleportTime = 0;

    // Teleport visual (flash)
    this.teleportFlash = scene.add.circle(0, 0, 28, 0xffffff, 0.22);
    this.teleportFlash.setVisible(false);
    this.add(this.teleportFlash);
  }

  update(time, delta) {
    super.update(time, delta);

    if (this.isDying || this.reachedEnd) return;

    if (time > this.lastTeleportTime + this.teleportInterval) {
      this.teleport();
      this.lastTeleportTime = time;
    }
  }

  teleport() {
    // Show flash effect
    this.teleportFlash.setVisible(true);
    this.scene.tweens.add({
      targets: this.teleportFlash,
      alpha: 0.7,
      duration: 80,
      yoyo: true,
      onComplete: () => {
        this.teleportFlash.setAlpha(0.22);
        this.teleportFlash.setVisible(false);
      },
    });

    const nextState = teleportPath(
      this.path,
      {
        currentPathIndex: this.currentPathIndex,
        t: this.t,
        reachedEnd: this.reachedEnd,
      },
      this.teleportDistance
    );

    this.currentPathIndex = nextState.currentPathIndex;
    this.t = nextState.t;
    this.reachedEnd = nextState.reachedEnd;
    this.x = nextState.x;
    this.y = nextState.y;
    this.rotation = nextState.angle;
    this.syncBody();
  }
}
