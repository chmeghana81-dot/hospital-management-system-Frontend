import client from './client'

/**
 * billing app -- /api/bills/
 * Filters: patient_id, appointment_id, paid, invoice_number, payment_method
 *
 * invoice_number is allocated by the server when omitted.
 */
export const billsApi = {
  list: (params) => client.get('/bills/', { params }).then((r) => r.data),
  retrieve: (id) => client.get(`/bills/${id}/`).then((r) => r.data),
  create: (payload) => client.post('/bills/', payload).then((r) => r.data),
  update: (id, payload) => client.patch(`/bills/${id}/`, payload).then((r) => r.data),
  remove: (id) => client.delete(`/bills/${id}/`),

  markPaid: (id, paymentMethod) =>
    client
      .post(`/bills/${id}/mark_paid/`, { payment_method: paymentMethod })
      .then((r) => r.data),
  markUnpaid: (id) => client.post(`/bills/${id}/mark_unpaid/`).then((r) => r.data),
}

export const PAYMENT_METHODS = ['cash', 'card', 'mobile_banking', 'insurance']
