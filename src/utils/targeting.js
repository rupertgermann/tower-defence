function defaultDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function defaultProgress(enemy) {
  if (typeof enemy.getPathProgress === 'function') {
    return enemy.getPathProgress();
  }

  return (enemy.currentPathIndex || 0) + (enemy.t || 0);
}

/**
 * Select enemies in range, ordered by furthest path progress.
 * @param {Array} enemies
 * @param {Object} options
 * @param {{x: number, y: number}} options.origin
 * @param {number} options.range
 * @param {number} options.count
 * @param {boolean} [options.canTargetFlying]
 * @param {Function} [options.distanceFn]
 * @param {Function} [options.progressFn]
 * @returns {Array}
 */
export function selectTargetsByProgress(
  enemies,
  {
    origin,
    range,
    count,
    canTargetFlying = false,
    distanceFn = defaultDistance,
    progressFn = defaultProgress,
  }
) {
  if (!Array.isArray(enemies) || count <= 0) {
    return [];
  }

  return enemies
    .filter((enemy) => {
      if (!enemy || (typeof enemy.isDead === 'function' && enemy.isDead())) {
        return false;
      }

      if (enemy.data?.flying && !canTargetFlying) {
        return false;
      }

      return distanceFn(origin, enemy) <= range;
    })
    .sort((a, b) => progressFn(b) - progressFn(a))
    .slice(0, count);
}
