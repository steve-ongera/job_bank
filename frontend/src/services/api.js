// src/services/api.js
const BASE = '/api'

export const token = {
  get: () => localStorage.getItem('fj_token'),
  set: t => localStorage.setItem('fj_token', t),
  clear: () => { localStorage.removeItem('fj_token'); localStorage.removeItem('fj_role') },
}

async function request(path, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData
  const headers = isForm ? {} : { 'Content-Type': 'application/json' }
  if (token.get()) headers.Authorization = `Token ${token.get()}`
  const res = await fetch(BASE + path, { method, headers, body: isForm ? body : body && JSON.stringify(body) })
  if (res.status === 401) { token.clear(); if (/^\/(admin|employer)/.test(location.pathname)) location.assign('/login') }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const error = new Error(data?.detail || (data ? JSON.stringify(data) : 'Request failed'))
    error.data = data
    throw error
  }
  return data
}

async function download(path) {
  const res = await fetch(BASE + path, { headers: { Authorization: `Token ${token.get()}` } })
  if (!res.ok) throw new Error('Download failed')
  return res.blob()
}

const qs = p => { const s = new URLSearchParams(p).toString(); return s ? `?${s}` : '' }
const post = (path, body) => request(path, { method: 'POST', body })
// fire and forget; keepalive lets a click be counted while the browser navigates away
const beacon = path => fetch(BASE + path, { method: 'POST', keepalive: true }).catch(() => {})

const resource = name => ({
  list: (params = {}) => request(`/${name}/${qs(params)}`),
  get: slug => request(`/${name}/${slug}/`),
  create: body => post(`/${name}/`, body),
  update: (slug, body) => request(`/${name}/${slug}/`, { method: 'PATCH', body }),
  remove: slug => request(`/${name}/${slug}/`, { method: 'DELETE' }),
})

export const api = {
  jobs: resource('jobs'),
  companies: resource('companies'),
  articles: resource('articles'),
  occasion: () => request('/occasion/'),
  occasions: resource('admin/occasions'),
  applications: resource('applications'),
  subscribers: resource('subscribers'),
  suggest: (type, q) => request(`/suggest/${qs({ type, q })}`),
  messages: resource('messages'),
  downloadCv: (id, base = 'applications') => download(`/${base}/${id}/cv/`),
  login: body => post('/auth/login/', body),
  verifyCode: body => post('/auth/verify/', body),
  resendCode: body => post('/auth/resend/', body),
  logout: () => post('/auth/logout/'),
  registerEmployer: body => post('/auth/register/employer/', body),
  listings: params => request(`/listings/${qs(params)}`),
  openings: slug => request(`/companies/${slug}/openings/`),
  employers: resource('admin/employers'),
  employer: {
    jobs: resource('employer/jobs'),
    applications: resource('employer/applications'),
    company: () => request('/employer/company/'),
    saveCompany: body => request('/employer/company/', { method: 'PATCH', body }),
    stats: () => request('/employer/stats/'),
  },
  stats: () => request('/admin/stats/'),
  sponsored: {
    serve: placements => request(`/sponsored/${qs({ placements: placements.join(',') })}`),
    view: id => beacon(`/sponsored/${id}/view/`),
    click: id => beacon(`/sponsored/${id}/click/`),
  },
  ads: resource('admin/ads'),
  users: {
    list: params => request(`/admin/users/${qs(params)}`),
    act: (id, action) => post(`/admin/users/${id}/${action}/`),
  },
  audit: params => request(`/admin/audit/${qs(params)}`),
  security: () => request('/admin/security/'),
  unlock: identifier => post('/admin/security/unlock/', { identifier }),
  reports: params => request(`/admin/reports/${qs(params)}`),
  exportReport: params => download(`/admin/reports/${qs(params)}`),
}
