// One sign-up for everyone: account, then account type, then details
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import '../../styles/portal.css'

const Field = ({ name, label, type = 'text', required = true, ...rest }) => <div className="login-field">
  <label className="login-float-label" htmlFor={name}>{label}</label>
  <input id={name} name={name} type={type} className="login-input" required={required} {...rest} />
</div>

export default function Register() {
  const [step, setStep] = useState('account')
  const [account, setAccount] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const next = e => { e.preventDefault(); setAccount(Object.fromEntries(new FormData(e.target))); setStep('type') }
  const finish = async e => {
    e.preventDefault()
    setBusy(true); setError('')
    const extra = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v !== ''))
    try {
      if (step === 'seeker') await api.seeker.register({ ...account, ...extra })
      else await api.registerEmployer({ email: account.email, password: account.password, ...extra })
      setStep(step === 'seeker' ? 'done' : 'pending')
    } catch (err) { setError(Object.values(err.data || {}).flat().join(' ') || err.message) }
    finally { setBusy(false) }
  }

  return <div className="login-page"><div className="login-card">
    <div className="login-header"><h1 className="login-title">AeroMarine</h1><p className="login-portal">Create your account</p></div>
    {error && <p className="login-error" role="alert">{error}</p>}

    {step === 'account' && <form onSubmit={next}>
      <Field name="full_name" label="Full name" defaultValue={account.full_name} />
      <Field name="email" label="Email" type="email" defaultValue={account.email} />
      <Field name="password" label="Password" type="password" autoComplete="new-password" minLength={8} />
      <button className="login-submit">Continue</button>
    </form>}

    {step === 'type' && <>
      <p className="login-subtitle">Are you a job seeker or an employer?</p>
      <button className="login-submit" onClick={() => setStep('seeker')}>I am a job seeker</button>
      <p />
      <button className="login-submit" onClick={() => setStep('employer')}>I am an employer</button>
    </>}

    {step === 'seeker' && <form onSubmit={finish}>
      <p className="login-subtitle">Job preferences help us suggest the right jobs. You can leave them blank.</p>
      <Field name="job_field" label="Job field, e.g. Pilot" required={false} />
      <Field name="job_location" label="Job location" required={false} />
      <label className="field">Highest qualification<select className="login-input" name="education_level">
        <option value="">None</option><option value="certificate">Certificate</option><option value="diploma">Diploma</option>
        <option value="degree">Degree</option><option value="masters">Masters or higher</option></select></label>
      <Field name="experience_years" label="Years of experience" type="number" min="0" max="60" required={false} />
      <label className="row"><input type="checkbox" required /> I agree that my details are shared with employers when I apply.</label>
      <button className="login-submit" disabled={busy}>Create account</button>
    </form>}

    {step === 'employer' && <form onSubmit={finish}>
      <Field name="company_name" label="Company name" />
      <Field name="phone" label="Company phone" type="tel" />
      <button className="login-submit" disabled={busy}>Create account</button>
    </form>}

    {step === 'done' && <p className="login-subtitle">Account created. <Link to="/login">Sign in</Link></p>}
    {step === 'pending' && <p className="login-subtitle">Registered. An administrator must approve your company before you can sign in.</p>}
    {['seeker', 'employer'].includes(step) && <button className="linklike" onClick={() => setStep('type')}>Back</button>}
    <p className="login-register">Already registered? <Link to="/login">Sign in</Link></p>
  </div></div>
}
