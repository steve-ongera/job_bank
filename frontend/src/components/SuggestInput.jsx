// src/components/SuggestInput.jsx: suggestions after 2 letters, search on pick
import { useEffect, useId, useState } from 'react'
import { api } from '../services/api'

export default function SuggestInput({ type = 'job', onChange, ...props }) {
  const id = useId()
  const [typed, setTyped] = useState(props.defaultValue || '')
  const [options, setOptions] = useState([])
  const text = props.value ?? typed

  useEffect(() => {
    const term = text.trim()
    if (term.length < 2) { setOptions([]); return }
    let stale = false
    const timer = setTimeout(() => {
      api.suggest(type, term).then(list => { if (!stale) setOptions(list) }).catch(() => {})
    }, 250)
    return () => { stale = true; clearTimeout(timer) }
  }, [text, type])

  const change = e => {
    const { value, form } = e.target
    // Picking from the list sends no typing type (or "insertReplacementText"), unlike keystrokes and paste
    const inputType = e.nativeEvent.inputType
    const picked = (!inputType || inputType === 'insertReplacementText') && options.includes(value)

    setTyped(value)
    onChange?.(e)
    if (picked) setTimeout(() => form?.requestSubmit(), 0)
  }

  return <>
    <input {...props} list={id} autoComplete="off" onChange={change} />
    <datalist id={id}>{options.map(o => <option key={o} value={o} />)}</datalist>
  </>
}