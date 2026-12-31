import client from './client'

/**
 * doctors app -- /api/doctors/
 * Filters: department_id, specialization, is_available, available_day, max_fee
 */
export const doctorsApi = {
  list: (params) => client.get('/doctors/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/doctors/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/doctors/', payload).then((r) => r.data),
  update: (id, payload) => client.patch(`/doctors/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/doctors/${id}/`),

  available: () => client.get('/doctors/available/').then((r) => r.data),

  myProfile: () => client.get('/doctors/my_profile/').then((r) => r.data),
  updateMyProfile: (payload) =>
    client.patch('/doctors/my_profile/', payload).then((r) => r.data),

  toggleAvailability: (id) =>
    client.patch(`/doctors/${id}/toggle_availability/`).then((r) => r.data),
}

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]
