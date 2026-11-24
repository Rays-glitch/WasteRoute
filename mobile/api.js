import Constants from 'expo-constants'

const hostUri = Constants.expoConfig?.hostUri
  || Constants.manifest2?.extra?.expoClient?.hostUri
const developmentHost = hostUri?.split(':')[0]
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL
const isPrivateLanHost = (host) => {
  const octets = host?.split('.').map(Number)
  if (octets?.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return false
  }

  return octets[0] === 10
    || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
    || (octets[0] === 192 && octets[1] === 168)
}
const expoLanHost = isPrivateLanHost(developmentHost) ? developmentHost : null
const fallbackHost = expoLanHost || (typeof window !== 'undefined' ? window.location.hostname : null)
const API_BASE_URL = (
  __DEV__ && fallbackHost
    ? `http://${fallbackHost}:8000/api/v1`
    : configuredApiUrl || 'http://localhost:8000/api/v1'
).replace(/\/+$/, '')

export { API_BASE_URL }

export async function apiRequest(endpoint, { token, cache: _cache, ...options } = {}) {
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }
  let response
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Cannot reach WasteRoute API at ${API_BASE_URL}. Start Laravel and check phone Wi-Fi and firewall access.`,
      )
    }
    throw error
  }

  const responseText = await response.text()
  let data = {}
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      if (response.ok) {
        throw new Error('The server returned an invalid response. Please try again.')
      }
    }
  }

  if (!response.ok) {
    const validationErrors = Object.values(data.errors || {}).flat()
    const message = validationErrors.length
      ? validationErrors.join('\n')
      : data.message || 'Something went wrong. Please try again.'
    const error = new Error(
      response.status === 429
        ? 'Too many requests. Please try again later.'
        : message,
    )
    error.status = response.status
    error.retryAfter = response.headers.get('Retry-After')
    throw error
  }

  return data
}
