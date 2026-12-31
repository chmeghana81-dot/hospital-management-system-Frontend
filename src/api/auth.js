import client, { tokens } from './client'

/** authentication app -- /api/auth/ and /api/users/ */
export const authApi = {
  register: (payload) => client.post('/auth/register/', payload).then((r) => r.data),
  login: (payload) => client.post('/auth/login/', payload).then((r) => r.data),

  logout: async () => {
    const refresh = tokens.refresh
    if (refresh) {
      // Best effort: the local session is cleared either way.
      await client.post('/auth/logout/', { refresh }).catch(() => {})
    }
    tokens.clear()
  },

  refreshToken: (refresh) =>
    client.post('/token/refresh/', { refresh }).then((r) => r.data),

  /** Emails a reset link. Answers the same whether or not the account exists. */
  requestPasswordReset: (identifier) =>
    client.post('/auth/password_reset/', { identifier }).then((r) => r.data),

  /** `uid` and `token` come from the query string of the emailed link. */
  confirmPasswordReset: (payload) =>
    client.post('/auth/password_reset_confirm/', payload).then((r) => r.data),

  /** Returns a fresh token pair -- every other session is revoked. */
  changePassword: (payload) =>
    client.post('/auth/change_password/', payload).then((r) => r.data),
}

export const usersApi = {
  list: (params) => client.get('/users/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/users/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/users/', payload).then((r) => r.data),
  update: (id, payload) => client.patch(`/users/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/users/${id}/`),

  profile: () => client.get('/users/profile/').then((r) => r.data),
  updateProfile: (payload) => client.put('/users/profile/', payload).then((r) => r.data),
}
