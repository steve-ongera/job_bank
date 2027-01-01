// src/pages/employer/MyJobs.jsx: your jobs page and the application questions, as tabs
import { useState } from 'react'
import Jobs from './Jobs.jsx'
import Questions from './Questions.jsx'

export default function MyJobs() {
  const [tab, setTab] = useState('jobs')
  const button = (key, label) => <button type="button" role="tab" aria-selected={tab === key}
    className={tab === key ? 'is-active' : ''} onClick={() => setTab(key)}>{label}</button>

  return <>
    <div className="tabs" role="tablist">
      {button('jobs', 'Jobs')}
      {button('questions', 'Application questions')}
    </div>
    {tab === 'jobs' ? <Jobs /> : <Questions />}
  </>
}
