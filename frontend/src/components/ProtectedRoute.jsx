// src/components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// The API enforces access; this only routes people to the right screens.
export default function ProtectedRoute({ role, children }) {
  return useAuth().role === role ? children : <Navigate to="/login" replace />
}
