// src/components/Status.jsx


const Status = ({ error }) => <p className="note">{error ? `Could not load: ${error}` : 'Loading…'}</p>

export default Status
