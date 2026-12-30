// [name, type, options]
export const FIELDS = {
  jobs: [['title'], ['company', 'select'], ['sector', 'select', ['aviation', 'marine']], ['field'], ['location'],
    ['min_experience_years', 'number'],
    ['job_type', 'select', ['Full time', 'Part time', 'Contract']], ['description', 'textarea'], ['responsibilities', 'textarea'], ['requirements', 'textarea'], ['benefits', 'textarea'], ['deadline', 'date'], ['featured', 'checkbox'], ['is_active', 'checkbox']],
  companies: [['name'], ['about', 'textarea']],
  articles: [['title'], ['body', 'textarea']],
}