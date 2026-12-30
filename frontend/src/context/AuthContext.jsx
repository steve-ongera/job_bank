// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react'
import { api, token } from '../services/api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [role, setRole] = useState(() => (token.get() ? localStorage.getItem('fj_role') : null))
  const login = async credentials => {
    token.clear()
    const res = await api.login(credentials)
    token.set(res.token)
    localStorage.setItem('fj_role', res.role)
    setRole(res.role)
    return res.role
  }
  const logout = () => {
    token.clear()
    setRole(null)
  }
  return <AuthContext.Provider value={{ role, login, logout }}>{children}</AuthContext.Provider>
}
