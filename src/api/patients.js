import client from './client'

/**
 * patients app -- /api/patients/
 * Filters: gender, blood_group
 */
export const patientsApi = {
  list: (params) => client.get('/patients/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/patients/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/patients/', payload).then((r) => r.data),
  update: (id, payload) => client.patch(`/patients/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/patients/${id}/`),

  myProfile: () => client.get('/patients/my_profile/').then((r) => r.data),
  updateMyProfile: (payload) =>
    client.patch('/patients/my_profile/', payload).then((r) => r.data),
}

export const GENDERS = [
  { value: 'M', label: 'Male' },
  { value: 'F', label: 'Female' },
  { value: 'O', label: 'Other' },
]

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
