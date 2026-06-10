export const MIN_FIRE_INTERVAL_MS = 1;

const NUMERIC_STATS = new Set([
  'damage',
  'range',
  'fireRate',
  'projectileSpeed',
  'aoeRadius',
  'slowFactor',
  'slowDuration',
]);

const OPERATION_ORDER = {
  add: 0,
  multiply: 1,
  set: 2,
};

export function cloneBaseStats(stats) {
  return { ...stats };
}

export function createMultiplierModifier(id, stat, multiplier) {
  return {
    id,
    stat,
    operation: 'multiply',
    value: multiplier,
  };
}

export function applyStatModifiers(baseStats, modifiers = []) {
  const effectiveStats = cloneBaseStats(baseStats);
  const sortedModifiers = [...modifiers].sort(compareModifiers);

  for (const modifier of sortedModifiers) {
    if (!isValidModifier(modifier)) continue;

    const currentValue = Number(effectiveStats[modifier.stat] || 0);
    const modifierValue = Number(modifier.value);

    if (modifier.operation === 'add') {
      effectiveStats[modifier.stat] = currentValue + modifierValue;
    } else if (modifier.operation === 'multiply') {
      effectiveStats[modifier.stat] = currentValue * modifierValue;
    } else if (modifier.operation === 'set') {
      effectiveStats[modifier.stat] = modifierValue;
    }
  }

  if ('fireRate' in effectiveStats) {
    effectiveStats.fireRate = Math.max(
      MIN_FIRE_INTERVAL_MS,
      Number(effectiveStats.fireRate) || 0
    );
  }

  return effectiveStats;
}

function compareModifiers(a, b) {
  const statComparison = String(a?.stat || '').localeCompare(
    String(b?.stat || '')
  );
  if (statComparison !== 0) return statComparison;

  const operationComparison =
    operationRank(a?.operation) - operationRank(b?.operation);
  if (operationComparison !== 0) return operationComparison;

  return String(a?.id || '').localeCompare(String(b?.id || ''));
}

function operationRank(operation) {
  return OPERATION_ORDER[operation] ?? Number.MAX_SAFE_INTEGER;
}

function isValidModifier(modifier) {
  return (
    modifier &&
    NUMERIC_STATS.has(modifier.stat) &&
    Number.isFinite(Number(modifier.value)) &&
    modifier.operation in OPERATION_ORDER
  );
}
