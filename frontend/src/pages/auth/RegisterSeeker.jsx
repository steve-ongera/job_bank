// One sign-up for everyone: account, then account type, then details
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import '../../styles/portal.css'

// The label shows inside the box; aria-label keeps it readable for screen readers
const Field = ({ label, type = 'text', required = true, ...rest }) =>
  <input type={type} className="login-input" placeholder={label} aria-label={label} required={required} {...rest} />

// The first option is the label. options is a list of [value, text]
const Select = ({ name, label, options }) => <select name={name} className="login-input" aria-label={label} defaultValue="">
  <option value="">{label}</option>
  {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
</select>

const same = list => list.map(v => [v, v])
const JOB_FIELDS = same(['Pilot', 'Cabin crew', 'Aircraft maintenance', 'Air traffic control', 'Airport ground operations',
  'Deck officer', 'Marine engineering', 'Deck and engine ratings', 'Port operations', 'Logistics and freight', 'Safety and quality', 'Administration'])
const LOCATIONS = same(['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Malindi', 'Lamu', 'Remote', 'Outside Kenya'])
const LEVELS = [['certificate', 'Certificate'], ['diploma', 'Diploma'], ['degree', 'Degree'], ['masters', 'Masters or higher']]
const YEARS = [[0, 'Less than 1 year'], [1, '1 to 2 years'], [3, '3 to 4 years'], [5, '5 to 9 years'], [10, '10 years or more']]

export default function Register() {
  const [step, setStep] = useState('account')
  const [account, setAccount] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const previous = { type: 'account', seeker: 'type', employer: 'type' }[step]
  const goBack = () => { setError(''); setStep(previous) }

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
    <p style={{ margin: '0 0 12px', fontSize: 13 }}>
      {previous
        ? <button type="button" className="linklike" onClick={goBack}><i className="bi bi-arrow-left" /> Back</button>
        : <Link to="/"><i className="bi bi-arrow-left" /> Home</Link>}
    </p>
    <div className="login-header"><h1 className="login-title">AeroMarine</h1><p className="login-portal">Create your account</p></div>
    {error && <p className="login-error" role="alert">{error}</p>}

    {step === 'account' && <form className="reg-form" onSubmit={next}>
      <Field name="full_name" label="Full name" defaultValue={account.full_name} />
      <Field name="email" label="Email" type="email" defaultValue={account.email} />
      <div className="reg-password">
        <Field name="password" label="Password (8 characters or more)" type={show ? 'text' : 'password'}
          autoComplete="new-password" minLength={8} defaultValue={account.password} />
        <button type="button" className="login-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
          <i className={`bi bi-eye${show ? '-slash' : ''}`} />
        </button>
      </div>
      <button className="login-submit">Continue</button>
    </form>}

    {step === 'type' && <>
      <p className="login-subtitle reg-intro">Are you a job seeker or an employer?</p>
      <div className="reg-form">
        <button className="login-submit" onClick={() => setStep('seeker')}>I am a job seeker</button>
        <button className="login-submit" onClick={() => setStep('employer')}>I am an employer</button>
      </div>
    </>}

    {step === 'seeker' && <form className="reg-form" onSubmit={finish}>
      <p className="login-subtitle">Job preferences help us suggest the right jobs. You can leave them blank.</p>
      <Select name="job_field" label="Select job field" options={JOB_FIELDS} />
      <Select name="job_location" label="Select job location" options={LOCATIONS} />
      <Select name="education_level" label="Highest qualification" options={LEVELS} />
      <Select name="experience_years" label="Years of experience" options={YEARS} />
      <label className="row reg-consent"><input type="checkbox" required /> I agree that my details are shared with employers when I apply.</label>
      <button className="login-submit" disabled={busy}>Create account</button>
    </form>}

    {step === 'employer' && <form className="reg-form" onSubmit={finish}>
      <Field name="company_name" label="Company name" />
      <Field name="phone" label="Company phone" type="tel" />
      <button className="login-submit" disabled={busy}>Create account</button>
    </form>}

    {step === 'done' && <p className="login-subtitle">Account created. <Link to="/login">Sign in</Link></p>}
    {step === 'pending' && <p className="login-subtitle">Registered. An administrator must approve your company before you can sign in.</p>}
    <p className="login-register">Already registered? <Link to="/login">Sign in</Link></p>
  </div></div>
}