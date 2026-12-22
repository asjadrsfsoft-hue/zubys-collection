const API_BASE = '/api';

const PUBLIC_CACHE_PREFIXES = [
  '/bootstrap',
  '/products',
  '/categories',
  '/brands',
  '/banners',
  '/sections',
  '/pages',
  '/settings/public',
];

const GET_CACHE_TTL_MS = 30000;
const responseCache = new Map();
const inflightGets = new Map();

function isCacheableGetPath(path) {
  if (!path || path.includes('includeUnpublished=true') || path.includes('includeInactive=true')) {
    return false;
  }
  if (/^\/products\/\d+/.test(path)) return false;
  return PUBLIC_CACHE_PREFIXES.some((p) => path === p || path.startsWith(`${p}?`) || path.startsWith(`${p}/`));
}

export function clearApiCache() {
  responseCache.clear();
  try {
    sessionStorage.removeItem('zubys_bootstrap_v1');
  } catch {
    // ignore storage errors
  }
}

class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  const { body, headers = {}, bypassCache = false, ...rest } = options;
  const method = (rest.method || 'GET').toUpperCase();
  const isFormData = body instanceof FormData;
  const canCache = method === 'GET' && !bypassCache && isCacheableGetPath(path);

  if (canCache) {
    const cached = responseCache.get(path);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    if (inflightGets.has(path)) {
      return inflightGets.get(path);
    }
  }

  const finalHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  };

  const exec = (async () => {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      headers: finalHeaders,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      ...rest,
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      throw new ApiError(
        data?.message || `Request failed (${res.status})`,
        res.status,
        data?.errors || null
      );
    }

    if (method !== 'GET' && method !== 'HEAD') {
      clearApiCache();
    } else if (canCache) {
      if (responseCache.size > 100) {
        const firstKey = responseCache.keys().next().value;
        if (firstKey) responseCache.delete(firstKey);
      }
      responseCache.set(path, { data, expiresAt: Date.now() + GET_CACHE_TTL_MS });
    }

    return data;
  })();

  if (canCache) {
    inflightGets.set(path, exec);
    exec.finally(() => inflightGets.delete(path));
  }

  return exec;
}

export const api = {
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),
};

export { ApiError };
