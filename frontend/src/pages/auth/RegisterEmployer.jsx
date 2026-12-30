// src/pages/RegisterEmployer.jsx
import { useState } from 'react'
import Field from '../../components/Field'
import Page from '../../components/Page'
import SendForm from '../../components/SendForm'
import { api } from '../../services/api'

function PasswordField() {
  const [show, setShow] = useState(false)

  return <div style={{ display: 'grid', gap: 4 }}>
    <label htmlFor="password">Password (at least 8 characters)</label>
    <div style={{ position: 'relative' }}>
      <input
        id="password"
        name="password"
        type={show ? 'text' : 'password'}
        minLength="8"
        autoComplete="new-password"
        required
        style={{ width: '100%', paddingRight: 44 }}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? 'Hide password' : 'Show password'}
        style={{
          position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)',
          border: 0, background: 'none', padding: '4px 8px',
        }}
      >
        <i className={`bi bi-${show ? 'eye-slash' : 'eye'}`} />
      </button>
    </div>
  </div>
}

export default function RegisterEmployer() {
  return <Page title="Employer sign up">
    <SendForm send={api.registerEmployer} label="Create account" done="Account created. You can log in once we approve it.">
      <Field label="Company name" name="company_name" required />
      <Field label="Work email" name="email" type="email" required />
      <Field label="Phone" name="phone" type="tel" required />
      <PasswordField />
    </SendForm>
  </Page>
}