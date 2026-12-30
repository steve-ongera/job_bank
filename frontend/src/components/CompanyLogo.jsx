// src/components/CompanyLogo.jsx: company logo, or the default image
import fallback from '../assets/company_profile.webp'

export default function CompanyLogo({ src, name, size = 44 }) {
  return <img
    src={src || fallback}
    alt={`${name} logo`}
    width={size}
    height={size}
    loading="lazy"
    style={{ width: size, height: size, objectFit: 'contain', flex: 'none' }}
    onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = fallback }}
  />
}