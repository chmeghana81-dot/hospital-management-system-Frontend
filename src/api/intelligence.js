import client from './client'

/**
 * intelligence app -- /api/intelligence/
 * Read-only reporting. Admin and receptionist only; other roles get 403.
 */
export const intelligenceApi = {
  overview: () => client.get('/intelligence/overview/').then((r) => r.data),
  appointments: (days) =>
    client.get('/intelligence/appointments/', { params: { days } }).then((r) => r.data),
  revenue: (days) =>
    client.get('/intelligence/revenue/', { params: { days } }).then((r) => r.data),
  doctors: (days) =>
    client.get('/intelligence/doctors/', { params: { days } }).then((r) => r.data),
  pharmacy: (threshold) =>
    client.get('/intelligence/pharmacy/', { params: { threshold } }).then((r) => r.data),
}
