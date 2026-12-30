// src/pages/CompanyDetail.jsx
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import CompanyPosting from '../../components/CompanyPosting'
import Status from '../../components/Status'
import useLoad from '../../hooks/useLoad'
import { api } from '../../services/api'

export default function CompanyDetail() {
  const { slug } = useParams()
  const { data, error } = useLoad(() => api.openings(slug), slug)
  useEffect(() => { if (data) document.title = `Jobs at ${data.company.name} | AeroMarine` }, [data])
  return data ? <CompanyPosting company={data.company} jobs={data.jobs} /> : <Status error={error} />
}
