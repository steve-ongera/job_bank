// src/components/Field.jsx


const Field = ({ label, name, type = 'text', ...p }) => <label>{label}
  {type === 'textarea' ? <textarea name={name} rows="6" {...p} /> : <input name={name} type={type} {...p} />}</label>

export default Field
