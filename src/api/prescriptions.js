import client from './client'

/** prescriptions app -- /api/prescriptions/ and /api/medicines/ */
export const prescriptionsApi = {
  list: (params) => client.get('/prescriptions/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/prescriptions/${id}/`).then((r) => r.data),

  /**
   * payload.medicines entries take { medicine, dosage, duration, frequency,
   * instructions } -- no `prescription` key, the server attaches them.
   */
  create: (payload) => client.post('/prescriptions/', payload).then((r) => r.data),
  update: (id, payload) =>
    client.patch(`/prescriptions/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/prescriptions/${id}/`),
}

export const medicinesApi = {
  /** Filters: search (name/description), in_stock. Paginated. */
  list: (params) => client.get('/medicines/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/medicines/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/medicines/', payload).then((r) => r.data),
  update: (id, payload) => client.patch(`/medicines/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/medicines/${id}/`),

  search: (q) => client.get('/medicines/search/', { params: { q } }).then((r) => r.data),
  lowStock: (threshold) =>
    client.get('/medicines/low_stock/', { params: { threshold } }).then((r) => r.data),
}
