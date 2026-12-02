export interface Publication {
  id: string
  title: string | null
  journal: string | null
  date: string | null
  year: number | null
  doi: string | null
  url: string | null
  authors: string | null
  author_count: number
  first_author: string | null
  last_author: string | null
  fh_authors: string[]
  mesh: string[]
  keywords: string[]
  types: string[]
  retracted: boolean
  citations: number | null
  rcr: number | null
  nih_percentile: number | null
  access: 'open' | 'free' | 'unknown' | null
  fulltext_url: string | null
  license: string | null
  grant_ids: string[]
  funders: string[]
  abstract: string | null
}

export interface GrantPI {
  name: string | null
  contact: boolean
}

export interface Grant {
  id: number
  project_num: string | null
  core: string | null
  subproject: boolean
  title: string | null
  fiscal_year: number | null
  activity: string | null
  app_type: string | null
  ic: string | null
  ic_name: string | null
  agency: string | null
  amount: number | null
  direct: number | null
  indirect: number | null
  start: string | null
  end: string | null
  notice: string | null
  is_new: boolean
  pi: string | null
  pis: GrantPI[]
  org: string | null
  city: string | null
  state: string | null
  categories: string[]
  terms: string[]
  study_section: string | null
  abstract: string | null
  pmids: string[]
  url: string | null
}

export interface GrantYear {
  core: string | null
  title: string | null
  year: number | null
  activity: string | null
  ic: string | null
  amount: number | null
  app_type: string | null
  subproject: boolean
  pi: string | null
  pis: (string | null)[]
  start: string | null
  end: string | null
}

export interface TrialIntervention {
  type: string | null
  name: string | null
}

export interface TrialOfficial {
  name: string | null
  role: string | null
}

export interface TrialSite {
  facility: string | null
  status: string | null
  city: string | null
}

export interface TrialDocument {
  type: string | null
  label: string | null
  url: string | null
}

export interface Trial {
  id: string
  title: string | null
  official_title: string | null
  acronym: string | null
  status: string
  phases: string[]
  study_type: string | null
  enrollment: number | null
  enrollment_type: string | null
  start: string | null
  start_type: string | null
  primary_completion: string | null
  completion: string | null
  conditions: string[]
  keywords: string[]
  interventions: TrialIntervention[]
  sponsor: string | null
  sponsor_class: string | null
  collaborators: string[]
  fh_role: 'lead' | 'collaborator' | 'site'
  officials: TrialOfficial[]
  fh_sites: TrialSite[]
  site_count: number
  countries: string[]
  has_results: boolean
  result_pmids: string[]
  summary: string | null
  sex: string | null
  min_age: string | null
  max_age: string | null
  healthy_volunteers: boolean | null
  documents: TrialDocument[]
  last_update: string | null
  url: string | null
}

export interface Summary {
  generated_on: string
  counts: {
    publications: number
    active_grants: number
    active_grant_records: number
    active_funding: number
    trials: number
    trials_led: number
    trials_recruiting: number
  }
  sources: Record<string, Record<string, unknown>>
}

export interface DashboardData {
  publications: Publication[]
  grants: Grant[]
  history: GrantYear[]
  trials: Trial[]
  summary: Summary
}

export type Tab = 'overview' | 'publications' | 'grants' | 'trials'