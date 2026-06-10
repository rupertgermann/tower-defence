export function createPool(createItem) {
  return {
    createItem,
    inactive: [],
    active: new Set(),
    createdCount: 0,
  };
}

export function acquire(pool, ...args) {
  const item = pool.inactive.pop() || pool.createItem(...args);
  if (!pool.active.has(item)) {
    pool.createdCount += item.__poolSeen ? 0 : 1;
    item.__poolSeen = true;
  }
  pool.active.add(item);
  return item;
}

export function release(pool, item) {
  if (!pool.active.delete(item)) return false;
  pool.inactive.push(item);
  return true;
}

export function clearPool(pool) {
  pool.active.clear();
  pool.inactive.length = 0;
}

export function getActiveCount(pool) {
  return pool.active.size;
}

export function getInactiveCount(pool) {
  return pool.inactive.length;
}
