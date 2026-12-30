// src/hooks/useLoad.js
import { useEffect, useState } from 'react'

export default function useLoad(fn, key) {
  const [s, set] = useState({})
  useEffect(() => {
    let on = true
    set({})
    fn().then(data => on && set({ data })).catch(e => on && set({ error: e.message }))
    return () => { on = false }
  }, [key])
  return s
}
