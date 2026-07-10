export function resolveProjectileHit(projectileData, enemyState) {
  const canHitFlying = projectileData.canHitFlying !== false;

  if (enemyState.flying && !canHitFlying) {
    return {
      hit: false,
      projectileConsumed: false,
      damage: 0,
      killed: false,
    };
  }

  if (enemyState.invulnerable) {
    return {
      hit: true,
      projectileConsumed: true,
      damage: 0,
      killed: false,
      healthAfterDamage: enemyState.health,
    };
  }

  const damage = projectileData.damage || 0;
  const healthAfterDamage = enemyState.health - damage;
  const killed = healthAfterDamage <= 0;
  const outcome = {
    hit: true,
    projectileConsumed: true,
    damage,
    killed,
    healthAfterDamage,
  };

  if (killed) {
    outcome.reward = enemyState.reward || 0;
  }

  if (projectileData.slowFactor !== undefined && projectileData.slowDuration !== undefined) {
    outcome.slowEffect = {
      factor: projectileData.slowFactor,
      duration: projectileData.slowDuration,
    };
  }

  return outcome;
}
