import axios from 'axios'

// Em produção (Vercel), usa VITE_API_URL apontando para o Railway.
// Em desenvolvimento local, usa o proxy do Vite (/api → localhost:3001).
const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg = err.response?.data?.error || err.message || 'Erro de conexão'
    return Promise.reject(new Error(msg))
  }
)

// ─── Vehicles ────────────────────────────────────────────────────────────────
export const vehicleService = {
  registerEntry: (data)      => api.post('/vehicles/entry', data),
  registerExit:  (id, data)  => api.post(`/vehicles/exit/${id}`, data),
  getActive:     ()          => api.get('/vehicles/active'),
  getToday:      ()          => api.get('/vehicles/today'),
  getHistory:    (params)    => api.get('/vehicles/history', { params }),
  search:        (plate)     => api.get('/vehicles/search', { params: { plate } }),
  getById:       (id)        => api.get(`/vehicles/${id}`),
  delete:        (id)        => api.delete(`/vehicles/${id}`),
}

// ─── Reports ─────────────────────────────────────────────────────────────────
export const reportService = {
  getDaily:   (date)  => api.get('/reports/daily', { params: { date } }),
  getSummary: ()      => api.get('/reports/summary'),
  getDates:   ()      => api.get('/reports/dates'),
}

// ─── Print ───────────────────────────────────────────────────────────────────
export const printService = {
  ticket:  (vehicle_id)        => api.post('/print/ticket',  { vehicle_id }),
  receipt: (vehicle_id, cpf)   => api.post('/print/receipt', { vehicle_id, cpf }),
}
