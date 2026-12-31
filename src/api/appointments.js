import client from './client'

/**
 * appointments app -- /api/appointments/
 * Filters: doctor_id, patient_id, date (YYYY-MM-DD), status
 *
 * Note: patient_id is ignored for patients booking their own appointment --
 * the server pins it to the caller's own profile.
 */
export const appointmentsApi = {
  list: (params) => client.get('/appointments/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/appointments/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/appointments/', payload).then((r) => r.data),
  update: (id, payload) =>
    client.patch(`/appointments/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/appointments/${id}/`),

  updateStatus: (id, payload) =>
    client.post(`/appointments/${id}/update_status/`, payload).then((r) => r.data),
  cancel: (id) => client.post(`/appointments/${id}/cancel/`).then((r) => r.data),
}

export const APPOINTMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]
