// src/components/PageLoader.jsx


export default function PageLoader({ full }) {
  return <div className={full ? 'loader full' : 'loader'} role="status" aria-label="Loading"><span /></div>
}
