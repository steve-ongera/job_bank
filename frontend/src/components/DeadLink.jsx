// src/components/DeadLink.jsx


const Dead = ({ children, ...p }) => <a href="#" {...p} onClick={e => e.preventDefault()}>{children}</a>

export default Dead
