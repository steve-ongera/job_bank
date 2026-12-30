// src/utils/formatDate.js


const date = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

export default date
