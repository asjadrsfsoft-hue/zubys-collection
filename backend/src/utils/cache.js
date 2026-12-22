const store = new Map();

function getCached(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCached(key, value, ttlMs = 30000) {
  // Guard against unbounded memory growth
  if (store.size > 200) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

function invalidateCatalogCache() {
  store.clear();
}

module.exports = { getCached, setCached, invalidateCatalogCache };
