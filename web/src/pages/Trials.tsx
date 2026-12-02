import { useMemo, useState } from 'react'
import { ExternalLink as ExternalIcon, MapPin, Users } from 'lucide-react'
import { useData } from '../data'
import type { Trial } from '../types'
import { Badge, Card, EmptyState, ExternalLink, Modal, SearchInput, SectionTitle, Select, StatCard } from '../components/ui'
import { Donut, RankedBars } from '../components/charts'
import { countBy, formatDate, formatNumber, titleCase, truncate } from '../lib/format'

const PAGE_SIZE = 25

const STATUS_TONE: Record<string, 'green' | 'cyan' | 'navy' | 'gold' | 'red' | 'gray'> = {
  RECRUITING: 'green',
  ACTIVE_NOT_RECRUITING: 'cyan',
  NOT_YET_RECRUITING: 'gold',
  ENROLLING_BY_INVITATION: 'gold',
  COMPLETED: 'navy',
  TERMINATED: 'red',
  WITHDRAWN: 'red',
  SUSPENDED: 'red',
}

const PHASE_LABELS: Record<string, string> = {
  EARLY_PHASE1: 'Early Phase 1',
  PHASE1: 'Phase 1',
  PHASE2: 'Phase 2',
  PHASE3: 'Phase 3',
  PHASE4: 'Phase 4',
  NA: 'N/A',
}

const ROLE_LABELS: Record<string, string> = {
  lead: 'Fred Hutch-led',
  collaborator: 'Collaborator',
  site: 'Study site',
}

function statusLabel(status: string): string {
  return titleCase(status)
}

export function Trials() {
  const { trials, publications } = useData()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [phase, setPhase] = useState('all')
  const [role, setRole] = useState('all')
  const [resultsOnly, setResultsOnly] = useState(false)
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState<Trial | null>(null)

  const phases = useMemo(
    () => countBy(trials.flatMap((t) => t.phases), (p) => p).map(([name]) => name),
    [trials],
  )

  const stats = useMemo(
    () => ({
      total: trials.length,
      recruiting: trials.filter((t) => t.status === 'RECRUITING').length,
      active: trials.filter((t) =>
        ['RECRUITING', 'NOT_YET_RECRUITING', 'ENROLLING_BY_INVITATION', 'ACTIVE_NOT_RECRUITING'].includes(
          t.status,
        ),
      ).length,
      completed: trials.filter((t) => t.status === 'COMPLETED').length,
      led: trials.filter((t) => t.fh_role === 'lead').length,
    }),
    [trials],
  )

  const statusData = useMemo(() => {
    const groups: Record<string, number> = {}
    for (const t of trials) {
      const label =
        t.status === 'RECRUITING'
          ? 'Recruiting'
          : t.status === 'ACTIVE_NOT_RECRUITING'
            ? 'Active, not recruiting'
            : t.status === 'COMPLETED'
              ? 'Completed'
              : ['TERMINATED', 'WITHDRAWN', 'SUSPENDED'].includes(t.status)
                ? 'Stopped early'
                : 'Other'
      groups[label] = (groups[label] ?? 0) + 1
    }
    return ['Recruiting', 'Active, not recruiting', 'Completed', 'Stopped early', 'Other']
      .filter((name) => groups[name])
      .map((name) => ({ name, value: groups[name] }))
  }, [trials])

  const phaseData = useMemo(
    () =>
      countBy(trials.flatMap((t) => t.phases), (p) => p)
        .filter(([name]) => name !== 'NA')
        .map(([name, value]) => [PHASE_LABELS[name] ?? titleCase(name), value] as [string, number]),
    [trials],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return trials.filter((t) => {
      if (status !== 'all' && t.status !== status) return false
      if (phase !== 'all' && !t.phases.includes(phase)) return false
      if (role !== 'all' && t.fh_role !== role) return false
      if (resultsOnly && !t.has_results) return false
      if (!q) return true
      const haystack = [
        t.title,
        t.id,
        t.acronym,
        t.conditions.join(' '),
        t.interventions.map((i) => i.name).join(' '),
        t.sponsor,
        t.officials.map((o) => o.name).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return q.split(/\s+/).every((term) => haystack.includes(term))
    })
  }, [trials, query, status, phase, role, resultsOnly])

  const shown = filtered.slice(0, visible)

  const pubById = useMemo(() => {
    const map = new Map<string, (typeof publications)[number]>()
    for (const p of publications) map.set(p.id, p)
    return map
  }, [publications])

  const linkedPubs = useMemo(() => {
    if (!selected) return []
    return selected.result_pmids
      .map((pmid) => pubById.get(pmid))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
  }, [selected, pubById])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-hutch-navy">Clinical Trials</h1>
        <p className="text-gray-500 mt-1">
          Trials led by Fred Hutch, conducted in collaboration with us, or with a Fred Hutch study
          site — from ClinicalTrials.gov.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard value={formatNumber(stats.total)} label="Total trials" accent="navy" />
        <StatCard value={formatNumber(stats.led)} label="Led by Fred Hutch" accent="purple" />
        <StatCard value={formatNumber(stats.recruiting)} label="Recruiting" accent="cyan" />
        <StatCard value={formatNumber(stats.active)} label="Active" sub="recruiting + ongoing" accent="gold" />
        <StatCard value={formatNumber(stats.completed)} label="Completed" accent="navy" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <SectionTitle sub="Distribution across all matched trials">
            Trial status
          </SectionTitle>
          <Donut data={statusData} />
        </Card>
        <Card className="p-6">
          <SectionTitle sub="Number of trials by phase (multi-phase trials count in each)">
            Trial phases
          </SectionTitle>
          <RankedBars items={phaseData} color="#00ABC8" />
        </Card>
      </div>

      <Card className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1">
            <SearchInput
              value={query}
              onChange={(v) => {
                setQuery(v)
                setVisible(PAGE_SIZE)
              }}
              placeholder="Search titles, NCT numbers, conditions, treatments, investigators…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              label="Status"
              value={status}
              onChange={(v) => {
                setStatus(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'Any status' },
                { value: 'RECRUITING', label: 'Recruiting' },
                { value: 'NOT_YET_RECRUITING', label: 'Not yet recruiting' },
                { value: 'ACTIVE_NOT_RECRUITING', label: 'Active, not recruiting' },
                { value: 'COMPLETED', label: 'Completed' },
                { value: 'TERMINATED', label: 'Terminated' },
              ]}
            />
            <Select
              label="Phase"
              value={phase}
              onChange={(v) => {
                setPhase(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'All phases' },
                ...phases.map((p) => ({
                  value: p,
                  label: PHASE_LABELS[p] ?? titleCase(p),
                })),
              ]}
            />
            <Select
              label="Role"
              value={role}
              onChange={(v) => {
                setRole(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'Any Fred Hutch role' },
                { value: 'lead', label: 'Fred Hutch-led' },
                { value: 'collaborator', label: 'Collaborator' },
                { value: 'site', label: 'Study site' },
              ]}
            />
            <button
              onClick={() => {
                setResultsOnly((v) => !v)
                setVisible(PAGE_SIZE)
              }}
              className={`px-4 py-2.5 rounded-md text-sm font-medium border transition-colors ${
                resultsOnly
                  ? 'bg-hutch-navy text-white border-hutch-navy'
                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
            >
              Has results
            </button>
          </div>
        </div>
        <div className="text-sm text-gray-500">
          {formatNumber(filtered.length)} trial{filtered.length === 1 ? '' : 's'}
        </div>
      </Card>

      {shown.length === 0 ? (
        <EmptyState message="No trials match your search." />
      ) : (
        <div className="space-y-3">
          {shown.map((trial) => (
            <button
              key={trial.id}
              onClick={() => setSelected(trial)}
              className="block w-full text-left bg-white rounded-lg shadow-sm p-5 hover:shadow-md hover:ring-1 hover:ring-hutch-cyan/40 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-hutch-cyan"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge tone={STATUS_TONE[trial.status] ?? 'gray'}>
                      {statusLabel(trial.status)}
                    </Badge>
                    <Badge tone={trial.fh_role === 'lead' ? 'purple' : 'gray'}>
                      {ROLE_LABELS[trial.fh_role]}
                    </Badge>
                    {trial.phases.map((ph) => (
                      <span key={ph} className="text-xs font-medium text-hutch-cyan">
                        {PHASE_LABELS[ph] ?? titleCase(ph)}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-semibold text-hutch-navy leading-snug">{trial.title}</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    <span className="font-mono">{trial.id}</span>
                    {trial.sponsor && ` · ${trial.sponsor}`}
                  </p>
                </div>
                {trial.enrollment != null && (
                  <div className="text-right flex-shrink-0">
                    <div className="text-lg font-bold text-hutch-navy">
                      {formatNumber(trial.enrollment)}
                    </div>
                    <div className="text-xs text-gray-500">enrolled</div>
                  </div>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                {trial.conditions.slice(0, 3).map((c) => (
                  <span key={c} className="text-gray-600">
                    {c}
                  </span>
                ))}
                {trial.fh_sites.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {trial.fh_sites[0].facility}
                    {trial.fh_sites[0].status === 'RECRUITING' && (
                      <span className="text-emerald-600 font-medium">· Recruiting</span>
                    )}
                  </span>
                )}
                {trial.has_results && <span className="text-hutch-purple font-medium">Results posted</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      {visible < filtered.length && (
        <div className="text-center">
          <button
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
            className="bg-white border border-hutch-navy text-hutch-navy font-medium px-6 py-2.5 rounded-md hover:bg-gray-50"
          >
            Show more ({formatNumber(filtered.length - visible)} remaining)
          </button>
        </div>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        width="max-w-4xl"
        title={
          selected && (
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Badge tone={STATUS_TONE[selected.status] ?? 'gray'}>
                  {statusLabel(selected.status)}
                </Badge>
                <Badge tone={selected.fh_role === 'lead' ? 'purple' : 'gray'}>
                  {ROLE_LABELS[selected.fh_role]}
                </Badge>
                {selected.phases.map((ph) => (
                  <Badge key={ph} tone="cyan">
                    {PHASE_LABELS[ph] ?? titleCase(ph)}
                  </Badge>
                ))}
              </div>
              <h2 className="text-lg font-semibold text-hutch-navy leading-snug">
                {selected.title}
              </h2>
              <p className="text-xs text-gray-500 mt-1 font-mono">
                {selected.id}
                {selected.acronym && ` · ${selected.acronym}`}
              </p>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-lg font-bold text-hutch-navy">
                  {selected.enrollment != null ? formatNumber(selected.enrollment) : '—'}
                </div>
                <div className="text-xs text-gray-500">
                  {selected.enrollment_type === 'ESTIMATED' ? 'Est. ' : ''}Enrollment
                </div>
              </div>
              <div>
                <div className="text-lg font-bold text-hutch-navy">
                  {selected.site_count}
                </div>
                <div className="text-xs text-gray-500">Study sites</div>
              </div>
              <div>
                <div className="text-lg font-bold text-hutch-navy">
                  {formatDate(selected.start)}
                </div>
                <div className="text-xs text-gray-500">
                  Start{selected.start_type === 'ESTIMATED' ? ' (est.)' : ''}
                </div>
              </div>
              <div>
                <div className="text-lg font-bold text-hutch-navy">
                  {formatDate(selected.completion)}
                </div>
                <div className="text-xs text-gray-500">Completion</div>
              </div>
            </div>

            <div className="text-sm text-gray-600">
              <span className="font-medium text-hutch-navy">Lead sponsor:</span>{' '}
              {selected.sponsor}
              {selected.collaborators.length > 0 && (
                <>
                  <br />
                  <span className="font-medium text-hutch-navy">Collaborators:</span>{' '}
                  {selected.collaborators.join(', ')}
                </>
              )}
            </div>

            {selected.summary && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-1">Summary</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{selected.summary}</p>
              </div>
            )}

            {selected.conditions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selected.conditions.map((c) => (
                  <span
                    key={c}
                    className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}

            {selected.interventions.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-1">Interventions</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  {selected.interventions.map((iv, i) => (
                    <li key={i}>
                      {iv.type && (
                        <span className="text-xs font-medium text-hutch-purple mr-2">
                          {titleCase(iv.type)}
                        </span>
                      )}
                      {iv.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {selected.fh_sites.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-hutch-navy mb-1">
                    Fred Hutch locations
                  </h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {selected.fh_sites.map((site, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 mt-0.5 text-hutch-cyan flex-shrink-0" />
                        <span>
                          {site.facility}
                          {site.city && `, ${site.city}`}
                          {site.status && (
                            <span
                              className={`ml-1.5 text-xs font-medium ${
                                site.status === 'RECRUITING'
                                  ? 'text-emerald-600'
                                  : 'text-gray-400'
                              }`}
                            >
                              ({statusLabel(site.status)})
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {selected.officials.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-hutch-navy mb-1">
                    Principal investigators
                  </h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {selected.officials.map((o, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Users className="h-3.5 w-3.5 mt-0.5 text-hutch-purple flex-shrink-0" />
                        <span>{o.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="text-sm text-gray-600">
              <span className="font-medium text-hutch-navy">Eligibility:</span>{' '}
              {[selected.sex && titleCase(selected.sex), selected.min_age && `≥ ${selected.min_age}`, selected.max_age && `≤ ${selected.max_age}`]
                .filter(Boolean)
                .join(' · ') || 'See full record'}
              {selected.healthy_volunteers && ' · Healthy volunteers accepted'}
            </div>

            {linkedPubs.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-2">
                  Publications from this trial
                </h4>
                <ul className="space-y-2">
                  {linkedPubs.map((p) => (
                    <li key={p.id} className="text-sm">
                      <ExternalLink href={p.url ?? '#'}>{truncate(p.title, 120)}</ExternalLink>
                      <span className="text-gray-500">
                        {' '}
                        · {p.journal} · {formatDate(p.date)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selected.documents.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-1">Documents</h4>
                <ul className="text-sm space-y-1">
                  {selected.documents.map((doc, i) => (
                    <li key={i}>
                      <ExternalLink href={doc.url ?? '#'}>
                        {doc.label ?? titleCase(doc.type)}
                      </ExternalLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selected.url && (
              <a
                href={selected.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 bg-hutch-cyan hover:bg-cyan-600 text-white font-medium px-4 py-2 rounded-md text-sm"
              >
                <ExternalIcon className="h-4 w-4" /> View on ClinicalTrials.gov
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}