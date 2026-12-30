// src/pages/JobDetail.jsx
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import AdSlot from '../../components/AdSlot'
import CompanyPosting from '../../components/CompanyPosting'
import Status from '../../components/Status'
import useLoad from '../../hooks/useLoad'
import { api } from '../../services/api'

export default function JobDetail() {
  const { slug } = useParams()
  const { data, error } = useLoad(async () => {
    const job = await api.jobs.get(slug)
    return { job, ...(await api.openings(job.company_slug)) }
  }, slug)
  useEffect(() => { if (data) document.title = `${data.job.title} at ${data.company.name} | AeroMarine` }, [data])
  if (!data) return <Status error={error} />
  return <>
    <AdSlot placement="job_top" />
    <CompanyPosting company={data.company} jobs={data.jobs} current={data.job} />
    <AdSlot placement="job_bottom" />
  </>
}
