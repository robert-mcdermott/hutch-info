import { useMemo, useState } from 'react'
import { ExternalLink as ExternalIcon, Users } from 'lucide-react'
import { useData } from '../data'
import type { Grant } from '../types'
import { Badge, Card, EmptyState, ExternalLink, Modal, SearchInput, SectionTitle, Select, StatCard } from '../components/ui'
import { ColumnBars, RankedBars } from '../components/charts'
import { countBy, formatDate, formatMoney, formatNumber, sumBy, titleCase, truncate } from '../lib/format'

const PAGE_SIZE = 25

const APP_TYPES: Record<string, string> = {
  '1': 'New',
  '2': 'Competing renewal',
  '3': 'Supplement',
  '4': 'Extension',
  '5': 'Non-competing continuation',
}

export function Grants() {
  const { grants, publications } = useData()
  const [query, setQuery] = useState('')
  const [ic, setIc] = useState('all')
  const [activity, setActivity] = useState('all')
  const [newOnly, setNewOnly] = useState(false)
  const [sort, setSort] = useState('amount')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState<Grant | null>(null)

  const parents = useMemo(() => grants.filter((g) => !g.subproject), [grants])

  const ics = useMemo(
    () => countBy(parents, (g) => g.ic).map(([name]) => name),
    [parents],
  )
  const activities = useMemo(
    () => countBy(parents, (g) => g.activity).map(([name]) => name),
    [parents],
  )

  const stats = useMemo(() => {
    const amounts = parents.map((g) => g.amount ?? 0).sort((a, b) => a - b)
    const median = amounts.length ? amounts[Math.floor(amounts.length / 2)] : 0
    const piNames = new Set(parents.flatMap((g) => g.pis.map((p) => p.name)).filter(Boolean))
    return {
      count: parents.length,
      total: parents.reduce((s, g) => s + (g.amount ?? 0), 0),
      median,
      pis: piNames.size,
    }
  }, [parents])

  const fundingByIc = useMemo(
    () =>
      sumBy(
        parents,
        (g) => g.ic,
        (g) => g.amount,
      )
        .slice(0, 8)
        .map(([name, value]) => ({ name, value })),
    [parents],
  )

  const grantsByActivity = useMemo(
    () => countBy(parents, (g) => g.activity).slice(0, 8),
    [parents],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = parents.filter((g) => {
      if (ic !== 'all' && g.ic !== ic) return false
      if (activity !== 'all' && g.activity !== activity) return false
      if (newOnly && !g.is_new) return false
      if (!q) return true
      const haystack = [
        g.title,
        g.pi,
        g.project_num,
        g.core,
        g.pis.map((p) => p.name).join(' '),
        g.categories.join(' '),
        g.terms.join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return q.split(/\s+/).every((term) => haystack.includes(term))
    })
    if (sort === 'ending') {
      return [...list].sort((a, b) => (a.end ?? '9999').localeCompare(b.end ?? '9999'))
    }
    if (sort === 'recent') {
      return [...list].sort((a, b) => (b.notice ?? '').localeCompare(a.notice ?? ''))
    }
    return [...list].sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))
  }, [parents, query, ic, activity, newOnly, sort])

  const shown = filtered.slice(0, visible)

  const pubById = useMemo(() => {
    const map = new Map<string, (typeof publications)[number]>()
    for (const p of publications) map.set(p.id, p)
    return map
  }, [publications])

  const linkedPubs = useMemo(() => {
    if (!selected) return []
    return selected.pmids
      .map((pmid) => pubById.get(pmid))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 12)
  }, [selected, pubById])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-hutch-navy">Grants</h1>
        <p className="text-gray-500 mt-1">
          Active NIH-funded awards to Fred Hutchinson Cancer Center, from NIH RePORTER.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard value={formatNumber(stats.count)} label="Active grants" sub="parent awards" accent="navy" />
        <StatCard value={formatMoney(stats.total, true)} label="Total funding" sub="current fiscal year" accent="purple" />
        <StatCard value={formatMoney(stats.median, true)} label="Median award" accent="cyan" />
        <StatCard value={formatNumber(stats.pis)} label="Principal investigators" accent="gold" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <SectionTitle sub="Current fiscal year award dollars by institute">
            Funding by institute
          </SectionTitle>
          <ColumnBars data={fundingByIc} xKey="name" yKey="value" money color="#1B365D" />
        </Card>
        <Card className="p-6">
          <SectionTitle sub="Number of active awards by activity code">
            Grants by mechanism
          </SectionTitle>
          <RankedBars items={grantsByActivity} color="#AA4AC4" />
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
              placeholder="Search titles, PIs, project numbers, topics…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              label="Institute"
              value={ic}
              onChange={(v) => {
                setIc(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'All institutes' },
                ...ics.map((name) => ({ value: name, label: name })),
              ]}
            />
            <Select
              label="Activity"
              value={activity}
              onChange={(v) => {
                setActivity(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'All mechanisms' },
                ...activities.map((name) => ({ value: name, label: name })),
              ]}
            />
            <Select
              label="Sort"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'amount', label: 'Largest award' },
                { value: 'recent', label: 'Recently awarded' },
                { value: 'ending', label: 'Ending soonest' },
              ]}
            />
            <button
              onClick={() => {
                setNewOnly((v) => !v)
                setVisible(PAGE_SIZE)
              }}
              className={`px-4 py-2.5 rounded-md text-sm font-medium border transition-colors ${
                newOnly
                  ? 'bg-hutch-navy text-white border-hutch-navy'
                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
            >
              New awards only
            </button>
          </div>
        </div>
        <div className="text-sm text-gray-500">
          {formatNumber(filtered.length)} grant{filtered.length === 1 ? '' : 's'}
        </div>
      </Card>

      {shown.length === 0 ? (
        <EmptyState message="No grants match your search." />
      ) : (
        <div className="space-y-3">
          {shown.map((grant) => (
            <button
              key={grant.id}
              onClick={() => setSelected(grant)}
              className="block w-full text-left bg-white rounded-lg shadow-sm p-5 hover:shadow-md hover:ring-1 hover:ring-hutch-cyan/40 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-hutch-cyan"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    {grant.ic && <Badge tone="navy">{grant.ic}</Badge>}
                    {grant.activity && <Badge tone="cyan">{grant.activity}</Badge>}
                    {grant.is_new && <Badge tone="gold">New</Badge>}
                    {grant.pis.length > 1 && (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                        <Users className="h-3 w-3" /> Multiple PIs
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-hutch-navy leading-snug">{grant.title}</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {grant.pi && <span>PI: {titleCase(grant.pi)}</span>}
                    {grant.project_num && <span className="font-mono"> · {grant.project_num}</span>}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-lg font-bold text-hutch-navy">
                    {formatMoney(grant.amount, true)}
                  </div>
                  <div className="text-xs text-gray-500">FY{grant.fiscal_year}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                {grant.start && grant.end && (
                  <span>
                    {formatDate(grant.start)} – {formatDate(grant.end)}
                  </span>
                )}
                {grant.categories.slice(0, 3).map((cat) => (
                  <span key={cat} className="text-hutch-purple">
                    {cat}
                  </span>
                ))}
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
        title={
          selected && (
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                {selected.ic && <Badge tone="navy">{selected.ic}</Badge>}
                {selected.activity && <Badge tone="cyan">{selected.activity}</Badge>}
                {selected.app_type && (
                  <Badge tone="gray">{APP_TYPES[selected.app_type] ?? `Type ${selected.app_type}`}</Badge>
                )}
              </div>
              <h2 className="text-lg font-semibold text-hutch-navy leading-snug">
                {selected.title}
              </h2>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-6">
              <div>
                <div className="text-2xl font-bold text-hutch-navy">
                  {formatMoney(selected.amount)}
                </div>
                <div className="text-xs text-gray-500">Total award · FY{selected.fiscal_year}</div>
              </div>
              {selected.direct != null && (
                <div>
                  <div className="text-lg font-semibold text-gray-700">
                    {formatMoney(selected.direct)}
                  </div>
                  <div className="text-xs text-gray-500">Direct costs</div>
                </div>
              )}
              {selected.indirect != null && (
                <div>
                  <div className="text-lg font-semibold text-gray-700">
                    {formatMoney(selected.indirect)}
                  </div>
                  <div className="text-xs text-gray-500">Indirect costs</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-semibold text-hutch-navy mb-1">Project</h4>
                <p className="font-mono text-gray-600">{selected.project_num}</p>
                <p className="text-gray-500 text-xs mt-0.5">
                  {selected.org}
                  {selected.city && ` · ${selected.city}, ${selected.state}`}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-hutch-navy mb-1">Project period</h4>
                <p className="text-gray-600">
                  {formatDate(selected.start)} – {formatDate(selected.end)}
                </p>
                {selected.study_section && (
                  <p className="text-gray-500 text-xs mt-0.5">
                    Study section: {selected.study_section}
                  </p>
                )}
              </div>
            </div>

            {selected.pis.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-1">
                  Principal investigator{selected.pis.length > 1 ? 's' : ''}
                </h4>
                <ul className="text-sm text-gray-600 space-y-0.5">
                  {selected.pis.map((pi, i) => (
                    <li key={i}>
                      {pi.name}
                      {pi.contact && (
                        <span className="ml-2 text-xs text-hutch-cyan font-medium">
                          Contact PI
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selected.abstract && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-1">Abstract</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{selected.abstract}</p>
              </div>
            )}

            {selected.categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selected.categories.map((cat) => (
                  <Badge key={cat} tone="purple">
                    {cat}
                  </Badge>
                ))}
              </div>
            )}

            {linkedPubs.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-2">
                  Publications from this grant
                </h4>
                <ul className="space-y-2">
                  {linkedPubs.map((p) => (
                    <li key={p.id} className="text-sm">
                      <ExternalLink href={p.url ?? '#'}>
                        {truncate(p.title, 120)}
                      </ExternalLink>
                      <span className="text-gray-500">
                        {' '}
                        · {p.journal} · {formatDate(p.date)}
                        {p.citations != null && ` · ${formatNumber(p.citations)} citations`}
                      </span>
                    </li>
                  ))}
                </ul>
                {selected.pmids.length > linkedPubs.length && (
                  <p className="text-xs text-gray-400 mt-2">
                    Showing {linkedPubs.length} of {selected.pmids.length} linked PubMed records
                    (others predate this year's publication dataset).
                  </p>
                )}
              </div>
            )}

            {selected.url && (
              <a
                href={selected.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 bg-hutch-cyan hover:bg-cyan-600 text-white font-medium px-4 py-2 rounded-md text-sm"
              >
                <ExternalIcon className="h-4 w-4" /> View on NIH RePORTER
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}