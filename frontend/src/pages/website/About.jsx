// src/pages/About.jsx
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Page from '../../components/Page.jsx'

const description = 'AeroMarine is a job board for aviation and marine jobs in Kenya. Find pilot, cabin crew, engineering, seafarer and port vacancies and apply with your CV.'

const About = () => {
  useEffect(() => {
    let tag = document.querySelector('meta[name="description"]')
    if (!tag) {
      tag = document.createElement('meta')
      tag.name = 'description'
      document.head.appendChild(tag)
    }
    const previous = tag.content
    tag.content = description
    return () => { tag.content = previous }
  }, [])

  return <Page title="About AeroMarine">
    <p>AeroMarine is a job board for <strong>aviation and marine jobs in Kenya</strong>. We bring together careers in the air and at sea, from flight decks and aircraft hangars to ships and ports, so you can search for your next role in one place.</p>

    <h2>Aviation jobs</h2>
    <p>Aviation relies on skilled people both in the air and on the ground. Your search may include roles such as pilot, cabin crew, aircraft maintenance engineer, avionics technician, flight dispatcher and ground operations staff. <Link to="/?sector=aviation">Browse aviation jobs</Link>.</p>

    <h2>Marine and maritime jobs</h2>
    <p>Kenya’s coast and inland waters support work in shipping, towage, boat building, marine tourism and port services. Relevant careers include deck officer, marine engineer, able seafarer, marine surveyor and port operations. If you’re looking for <strong>marine jobs in Mombasa</strong> or elsewhere, you can <Link to="/?sector=marine">browse marine jobs</Link>.</p>

    <h2>For job seekers</h2>
    <p>Search open vacancies by job title, company or location. Read the requirements carefully, check that your licences and certificates match, then apply with your CV. You can also explore <Link to="/companies">companies</Link> and read our <Link to="/career-advice">career advice</Link> to help you prepare.</p>

    <h2>For employers</h2>
    <p>Hiring aviation or maritime staff? <Link to="/register/employer">Create an employer account</Link> to get started with posting jobs. A clear job title, location, required qualifications and closing date help the right candidates find and understand your vacancy.</p>

    <h2>Frequently asked questions</h2>
    <h3>What kinds of jobs does AeroMarine focus on?</h3>
    <p>AeroMarine focuses on two sectors: aviation and marine.</p>
    <h3>How do I apply for a job?</h3>
    <p>Open a vacancy, review its requirements and submit your application with your CV.</p>
    <h3>How can I reach AeroMarine?</h3>
    <p>Send us your questions through the <Link to="/contact">contact page</Link>.</p>
  </Page>
}

export default About