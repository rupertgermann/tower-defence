const pathMetricsCache = new WeakMap();

function distanceBetween(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function clampIndex(value, maxIndex) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(0, value), maxIndex);
}

function getPoint(path, index) {
  return path[index] || { x: 0, y: 0 };
}

export function getPathMetrics(path) {
  if (pathMetricsCache.has(path)) {
    return pathMetricsCache.get(path);
  }

  const segmentLengths = [];
  const cumulativeLengths = [0];
  let totalLength = 0;

  for (let i = 0; i < path.length - 1; i++) {
    const length = distanceBetween(path[i], path[i + 1]);
    segmentLengths.push(length);
    totalLength += length;
    cumulativeLengths.push(totalLength);
  }

  const metrics = {
    segmentLengths,
    cumulativeLengths,
    totalLength,
  };
  pathMetricsCache.set(path, metrics);
  return metrics;
}

export function getPathStatePosition(path, state) {
  if (path.length === 0) {
    return { x: 0, y: 0, angle: 0 };
  }

  const maxSegmentIndex = path.length - 1;
  const currentPathIndex = clampIndex(state.currentPathIndex, maxSegmentIndex);

  if (currentPathIndex >= path.length - 1) {
    const lastPoint = getPoint(path, path.length - 1);
    const previousPoint = getPoint(path, Math.max(0, path.length - 2));

    return {
      x: lastPoint.x,
      y: lastPoint.y,
      angle: Math.atan2(
        lastPoint.y - previousPoint.y,
        lastPoint.x - previousPoint.x
      ),
    };
  }

  const currentPoint = path[currentPathIndex];
  const nextPoint = path[currentPathIndex + 1];
  const t = clamp01(state.t);

  return {
    x: lerp(currentPoint.x, nextPoint.x, t),
    y: lerp(currentPoint.y, nextPoint.y, t),
    angle: Math.atan2(
      nextPoint.y - currentPoint.y,
      nextPoint.x - currentPoint.x
    ),
  };
}

export function stepPath(
  path,
  state,
  distance,
  metrics = getPathMetrics(path)
) {
  if (path.length < 2) {
    return {
      currentPathIndex: Math.max(0, path.length - 1),
      t: 0,
      reachedEnd: true,
      ...getPathStatePosition(path, {
        currentPathIndex: path.length - 1,
        t: 0,
      }),
    };
  }

  let currentPathIndex = clampIndex(state.currentPathIndex, path.length - 1);
  let t = clamp01(state.t);
  let remainingDistance = Number.isFinite(distance) ? Math.max(0, distance) : 0;
  let reachedEnd = Boolean(state.reachedEnd);

  while (!reachedEnd && currentPathIndex < path.length - 1) {
    const segmentLength = metrics.segmentLengths[currentPathIndex] || 0;

    if (segmentLength === 0) {
      currentPathIndex++;
      t = 0;
      continue;
    }

    const segmentDistanceRemaining = segmentLength * (1 - t);

    if (remainingDistance < segmentDistanceRemaining) {
      t += remainingDistance / segmentLength;
      remainingDistance = 0;
      break;
    }

    remainingDistance -= segmentDistanceRemaining;
    currentPathIndex++;
    t = 0;
  }

  if (currentPathIndex >= path.length - 1) {
    currentPathIndex = path.length - 1;
    t = 0;
    reachedEnd = true;
  }

  const position = getPathStatePosition(path, { currentPathIndex, t });

  return {
    currentPathIndex,
    t,
    reachedEnd,
    ...position,
  };
}

export function getPathProgress(path, state, metrics = getPathMetrics(path)) {
  if (path.length < 2 || metrics.totalLength === 0 || state.reachedEnd) {
    return state.reachedEnd ? 1 : clamp01(metrics.totalLength);
  }

  const currentPathIndex = clampIndex(
    state.currentPathIndex,
    metrics.segmentLengths.length
  );

  if (currentPathIndex >= metrics.segmentLengths.length) {
    return 1;
  }

  const completedLength = metrics.cumulativeLengths[currentPathIndex] || 0;
  const segmentLength = metrics.segmentLengths[currentPathIndex] || 0;
  const currentLength = completedLength + segmentLength * clamp01(state.t);

  return clamp01(currentLength / metrics.totalLength);
}

export function teleportPath(path, state, segmentOffset) {
  if (path.length < 2) {
    return stepPath(path, state, 0);
  }

  const targetIndex = state.currentPathIndex + segmentOffset;
  if (targetIndex >= path.length - 1) {
    return {
      currentPathIndex: path.length - 1,
      t: 0,
      reachedEnd: true,
      ...getPathStatePosition(path, {
        currentPathIndex: path.length - 1,
        t: 0,
      }),
    };
  }

  const currentPathIndex = clampIndex(targetIndex, path.length - 1);
  return {
    currentPathIndex,
    t: 0,
    reachedEnd: false,
    ...getPathStatePosition(path, { currentPathIndex, t: 0 }),
  };
}
