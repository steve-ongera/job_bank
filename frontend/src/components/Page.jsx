// src/components/Page.jsx
import { useEffect } from 'react'
import Sidebar from './Sidebar.jsx'

const Page = ({ title, children }) => {
  useEffect(() => { document.title = `${title} | AeroMarine` }, [title])
  return <><div className="grid"><div><h1>{title}</h1>{children}</div><Sidebar /></div></>
}

export default Page
