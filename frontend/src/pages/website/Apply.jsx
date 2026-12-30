// src/pages/Apply.jsx
import { useParams } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import SendForm from '../../components/SendForm.jsx'
import Field from '../../components/Field.jsx'
import Page from '../../components/Page.jsx'
import { api } from '../../services/api'

export default function Apply() {
  const { slug } = useParams()
  const { data, error } = useLoad(() => api.jobs.get(slug), slug)
  return <Page title={data ? `Apply: ${data.title}` : 'Apply'}>
    {!data ? <Status error={error} /> : <SendForm raw label="Send application" done="Application sent." send={f => { f.set('job', data.id); return api.applications.create(f) }}>
      <Field label="Full name" name="full_name" required />
      <Field label="Email" name="email" type="email" required />
      <Field label="Phone" name="phone" type="tel" required />
      <Field label="Years of experience" name="experience_years" type="number" min="0" max="60" required />
      <Field label="Cover letter" name="cover_letter" type="textarea" />
      <Field label="CV (PDF or Word, up to 5 MB)" name="cv" type="file" accept=".pdf,.doc,.docx" required />
    </SendForm>}
  </Page>
}
