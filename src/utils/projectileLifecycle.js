export function releaseExpiredProjectiles(projectiles, releaseProjectile) {
  projectiles.forEach(projectile => {
    if (projectile.active === false) return;
    if (projectile.isOutOfBounds()) {
      releaseProjectile(projectile);
    }
  });
}
