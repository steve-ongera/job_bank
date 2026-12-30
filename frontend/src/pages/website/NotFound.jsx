// src/pages/NotFound.jsx
import { Link } from 'react-router-dom'

export default function NotFound() {
  return <div className="note wrap"><h1>Page not found</h1><Link to="/">Go to the homepage</Link></div>
}
