// src/services/api.js
const BASE = '/api'

// "Keep me logged in" off: the token lasts only until the tab is closed
export const token = {
  get: () => localStorage.getItem('fj_token') || sessionStorage.getItem('fj_token'),
  set: (t, remember = !sessionStorage.getItem('fj_token')) => {
    (remember ? sessionStorage : localStorage).removeItem('fj_token')
    ;(remember ? localStorage : sessionStorage).setItem('fj_token', t)
  },
  clear: () => { localStorage.removeItem('fj_token'); sessionStorage.removeItem('fj_token'); localStorage.removeItem('fj_role') },
}

async function request(path, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData
  const headers = isForm ? {} : { 'Content-Type': 'application/json' }
  if (token.get()) headers.Authorization = `Token ${token.get()}`
  const res = await fetch(BASE + path, { method, headers, body: isForm ? body : body && JSON.stringify(body) })
  if (res.status === 401) { token.clear(); if (/^\/(admin|employer|hr|seeker)/.test(location.pathname)) location.assign('/login') }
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
  recruiters: resource('admin/recruiters'),
  assignments: resource('admin/assignments'),
  hr: { ...resource('hr/applications'), share: id => post(`/hr/applications/${id}/share/`),
    jobs: resource('hr/jobs'),
    interviews: resource('hr/interviews'),
    reports: () => request('/hr/reports/'),
  },
  employer: {
    jobs: resource('employer/jobs'),
    applications: resource('employer/applications'),
    company: () => request('/employer/company/'),
    saveCompany: body => request('/employer/company/', { method: 'PATCH', body }),
    stats: () => request('/employer/stats/'),
  },
  seeker: {
    register: body => post('/auth/register/seeker/', body),
    uploadCv: body => post('/seeker/cv/', body),
    documents: () => request('/seeker/documents/'),
    addDocument: body => post('/seeker/documents/', body),
    removeDocument: id => request(`/seeker/documents/${id}/`, { method: 'DELETE' }),
    matches: () => request('/seeker/matches/'),
    extra: () => request('/seeker/extra/'),
    saveExtra: body => request('/seeker/extra/', { method: 'PATCH', body }),
    overview: () => request('/seeker/overview/'),
    profile: () => request('/seeker/profile/'),
    saveProfile: body => request('/seeker/profile/', { method: 'PATCH', body }),
    saved: resource('seeker/saved'),
    education: resource('seeker/education'),
    experience: resource('seeker/experience'),
    licences: resource('seeker/licences'),
  },
  hiring: {
    pipeline: () => request('/hiring/pipeline/'),
    offer: body => post('/hiring/offers/', body),
    respond: (id, answer) => post(`/hiring/offers/${id}/respond/`, { answer }),
    schedule: body => post('/hiring/interviews/', body),
  },
  account: {
    get: () => request('/account/'),
    save: body => request('/account/', { method: 'PATCH', body }),
    password: body => post('/account/password/', body),
    close: body => post('/account/close/', body),
    notifications: () => request('/account/notifications/'),
    readAll: () => post('/account/notifications/'),
    forgot: body => post('/auth/forgot/', body),
    reset: body => post('/auth/reset/', body),
  },
  inbox: { get: () => request('/inbox/'), send: body => post('/inbox/', body) },
  alerts: resource('seeker/alerts'),
  templates: resource('admin/email-templates'),
  tools: {
    candidates: q => request(`/hr/candidates/${qs({ q })}`),
    calendar: () => request('/hr/calendar/'),
    assessments: resource('hr/assessments'),
    tasks: resource('hr/tasks'),
  },
  setup: {
    seekers: resource('admin/seekers'),
    lookups: resource('admin/lookups'),
    settings: () => request('/admin/settings/'),
    saveSettings: body => request('/admin/settings/', { method: 'PATCH', body }),
  },
  documents: id => request(`/documents/${id}/`),
  downloadDocument: (id, doc) => download(`/documents/${id}/${doc}/`),
  extras: {
    licenceTypes: () => request('/seeker/overview/'),
    skills: resource('seeker/skills'),
    references: resource('seeker/references'),
    courses: resource('courses'),
    plans: resource('billing/plans'),
    payments: resource('billing/payments'),
    companyDocuments: resource('company-documents'),
    downloadCompanyDocument: id => download(`/company-documents/${id}/file/`),
    team: () => request('/employer/team/'),
    addMember: body => post('/employer/team/', body),
    removeMember: id => request(`/employer/team/${id}/`, { method: 'DELETE' }),
    roles: () => request('/admin/roles/'),
    saveRole: body => post('/admin/roles/', body),
  },
  questions: {
    get: slug => request(`/job-questions/${slug}/`),
    save: (slug, questions) => request(`/job-questions/${slug}/`, { method: 'PUT', body: { questions } }),
    answers: slug => request(`/job-answers/${slug}/`),
  },
  readCv: body => post('/cv-read/', body),
  applyTo: (slug, body) => post(`/job-apply/${slug}/`, body),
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
