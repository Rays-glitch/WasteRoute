const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL
    || (import.meta.env.DEV
      ? '/api/v1'
      : `${window.location.protocol}//${window.location.hostname}:8000/api/v1`)
).replace(/\/+$/, '')
const CACHE_DURATION = 20_000
const responseCache = new Map()
const pendingRequests = new Map()
const cacheVersions = new Map()

export function clearApiCache() {
  responseCache.clear()
  pendingRequests.clear()
  cacheVersions.clear()
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('wasteroute_token')
  const method = (options.method || 'GET').toUpperCase()
  const { cache = true, ...fetchOptions } = options
  const userCachePrefix = `${token || 'anonymous'}:`
  const cacheKey = `${userCachePrefix}${endpoint}`
  const cacheVersion = cacheVersions.get(userCachePrefix) || 0

  if (method === 'GET' && cache) {
    const cached = responseCache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data
    }

    if (pendingRequests.has(cacheKey)) {
      return pendingRequests.get(cacheKey)
    }
  }

  const request = (async () => {
    let response
    try {
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...fetchOptions,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      })
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error(
          `Cannot reach WasteRoute API (${API_BASE_URL}${endpoint}). Check that Laravel is running on this computer.`,
        )
      }
      throw error
    }

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const error = new Error(data.message || 'Something went wrong.')
      error.status = response.status
      throw error
    }

    if (method === 'GET') {
      if ((cacheVersions.get(userCachePrefix) || 0) === cacheVersion) {
        responseCache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_DURATION })
      }
    } else {
      cacheVersions.set(userCachePrefix, cacheVersion + 1)
      for (const key of responseCache.keys()) {
        if (key.startsWith(userCachePrefix)) responseCache.delete(key)
      }
      for (const key of pendingRequests.keys()) {
        if (key.startsWith(userCachePrefix)) pendingRequests.delete(key)
      }
    }

    return data
  })()

  if (method === 'GET' && cache) pendingRequests.set(cacheKey, request)

  try {
    return await request
  } finally {
    if (method === 'GET' && cache && pendingRequests.get(cacheKey) === request) {
      pendingRequests.delete(cacheKey)
    }
  }
}
