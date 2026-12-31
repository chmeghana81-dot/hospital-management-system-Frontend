import client from './client'

/** departments app -- /api/departments/ */
export const departmentsApi = {
  list: (params) => client.get('/departments/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/departments/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/departments/', payload).then((r) => r.data),
  update: (id, payload) =>
    client.patch(`/departments/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/departments/${id}/`),

  /** Doctors attached to a department; optional { is_available }. */
  doctors: (id, params) =>
    client.get(`/departments/${id}/doctors/`, { params }).then((r) => r.data),
}
