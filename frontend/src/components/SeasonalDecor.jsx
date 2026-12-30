// src/components/SeasonalDecor.jsx: greeting and edge animations for the search bar
import '../styles/occasions.css'

const COLOURS = {
  'new-year': ['#fbbf24', '#fde68a', '#67e8f9'],
  christmas: ['#ffffff', '#dbeafe'],
  jamhuri: ['#111111', '#dc2626', '#16a34a', '#ffffff'],
  eid: ['#fbbf24', '#fde68a'],
}

function Side({ theme, side, image }) {
  if (image) return <div className={`decor decor-${side}`} aria-hidden="true"><img src={image} alt="" /></div>
  const colours = COLOURS[theme] || COLOURS['new-year']
  const colour = i => colours[i % colours.length]

  return <div className={`decor decor-${side}`} aria-hidden="true">
    {theme === 'new-year' && [[28, 45], [62, 25], [75, 70]].map(([x, y], burst) =>
      <span key={burst} className="burst" style={{ left: `${x}%`, top: `${y}%`, '--delay': `${burst * 0.6}s`, color: colour(burst) }}>
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--angle': `${i * (360 / 14)}deg` }} />)}
      </span>)}
    {(theme === 'christmas' || theme === 'jamhuri') && Array.from({ length: 22 }, (_, i) =>
      <i key={i} className={theme === 'christmas' ? 'snow' : 'confetti'}
        style={{ left: `${(i * 37) % 100}%`, background: colour(i), '--delay': `${-(i * 0.37)}s`, '--time': `${3 + (i % 4)}s` }} />)}
    {theme === 'eid' && <>
      <b className="bi bi-moon-stars-fill moon" />
      {[20, 45, 70].map((x, i) => <b key={x} className="bi bi-star-fill star" style={{ left: `${x}%`, '--delay': `${i * 0.5}s` }} />)}
    </>}
  </div>
}

export default function SeasonalDecor({ occasion }) {
  if (!occasion?.theme) return null
  return <>
    <Side theme={occasion.theme} side="left" image={occasion.left_image} />
    <Side theme={occasion.theme} side="right" image={occasion.right_image} />
    {occasion.greeting && <p className="occasion-greeting">{occasion.greeting}</p>}
  </>
}