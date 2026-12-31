import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

export const ACCESS_KEY = 'hms.access'
export const REFRESH_KEY = 'hms.refresh'
const REMEMBER_KEY = 'hms.remember'

/*
 * Where the session lives is the whole of "remember me" on the client.
 *
 *   remembered  -> localStorage, survives closing the browser
 *   not         -> sessionStorage, dies with the tab
 *
 * sessionStorage is per-tab, so an unremembered login deliberately does not
 * follow the user into a new tab either. The server backs this up with a much
 * shorter refresh-token lifetime, so a copied token expires on its own.
 */
const remembering = () => localStorage.getItem(REMEMBER_KEY) !== '0'

const activeStore = () => (remembering() ? localStorage : sessionStorage)

const read = (key) => sessionStorage.getItem(key) ?? localStorage.getItem(key)

export const tokens = {
  get access() {
    return read(ACCESS_KEY)
  },
  get refresh() {
    return read(REFRESH_KEY)
  },
  get remembered() {
    return remembering()
  },
  /**
   * `remember` is passed only at sign-in. A token refresh omits it so the
   * choice made at sign-in carries through the rest of the session.
   */
  save({ access, refresh, remember }) {
    if (remember !== undefined) {
      localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0')
      // Drop whatever the previous session left behind, so the tokens only
      // ever exist in the store the current choice points at.
      clearBoth()
    }
    const store = activeStore()
    if (access) store.setItem(ACCESS_KEY, access)
    if (refresh) store.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    clearBoth()
  },
}

function clearBoth() {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem(ACCESS_KEY)
    store.removeItem(REFRESH_KEY)
  }
}

const client = axios.create({ baseURL: BASE_URL })

client.interceptors.request.use((config) => {
  const token = tokens.access
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/*
 * Access tokens expire after 30 minutes, so a 401 mid-session is normal rather
 * than exceptional. On the first 401 we refresh once and replay the request.
 * Parallel requests that fail together queue behind that single refresh
 * instead of each firing their own, which would burn the rotating refresh
 * token and log the user out.
 */
let refreshing = null
const waiting = []

function onRefreshed(token) {
  waiting.splice(0).forEach((resolve) => resolve(token))
}

export const onAuthLost = { handler: () => {} }

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error
    if (!response || response.status !== 401 || config._retried) {
      return Promise.reject(error)
    }
    // A failed refresh or login must not trigger another refresh.
    if (config.url?.includes('token/refresh') || config.url?.includes('auth/login')) {
      return Promise.reject(error)
    }
    if (!tokens.refresh) {
      onAuthLost.handler()
      return Promise.reject(error)
    }

    config._retried = true

    if (!refreshing) {
      refreshing = axios
        .post(`${BASE_URL}/token/refresh/`, { refresh: tokens.refresh })
        .then(({ data }) => {
          tokens.save({ access: data.access, refresh: data.refresh })
          onRefreshed(data.access)
          return data.access
        })
        .catch((err) => {
          tokens.clear()
          onRefreshed(null)
          onAuthLost.handler()
          throw err
        })
        .finally(() => {
          refreshing = null
        })
    }

    const token = await new Promise((resolve) => {
      waiting.push(resolve)
      refreshing.catch(() => {})
    })
    if (!token) return Promise.reject(error)

    config.headers.Authorization = `Bearer ${token}`
    return client(config)
  },
)

/** Flattens DRF error bodies into one readable sentence. */
export function errorMessage(error, fallback = 'Something went wrong.') {
  const data = error?.response?.data
  if (!data) return error?.message ?? fallback
  if (typeof data === 'string') return data
  if (data.detail) return data.detail

  const parts = []
  const walk = (value, key) => {
    if (Array.isArray(value)) value.forEach((v) => walk(v, key))
    else if (value && typeof value === 'object') {
      Object.entries(value).forEach(([k, v]) => walk(v, k))
    } else if (value != null) {
      parts.push(key && key !== 'non_field_errors' ? `${key}: ${value}` : String(value))
    }
  }
  walk(data)
  return parts.length ? parts.join(' — ') : fallback
}

/** Field-level errors, for showing messages next to inputs. */
export function fieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.join(' ') : String(value),
    ]),
  )
}

export default client
