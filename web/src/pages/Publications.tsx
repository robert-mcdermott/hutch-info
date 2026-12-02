import { useMemo, useState } from 'react'
import { BookOpen, ExternalLink as ExternalIcon, Quote } from 'lucide-react'
import { useData } from '../data'
import type { Publication } from '../types'
import { Badge, Card, EmptyState, ExternalLink, Modal, SearchInput, Select } from '../components/ui'
import { formatDate, formatMoney, formatNumber, titleCase, truncate } from '../lib/format'

const PAGE_SIZE = 25

function pubTypeGroup(pub: Publication): string {
  const types = pub.types.map((t) => t.toLowerCase())
  if (types.some((t) => t.includes('preprint'))) return 'Preprint'
  if (types.some((t) => t.includes('review'))) return 'Review'
  if (types.some((t) => t.includes('clinical trial'))) return 'Clinical Trial'
  if (types.some((t) => t.includes('randomized'))) return 'Clinical Trial'
  return 'Research Article'
}

export function Publications() {
  const { publications, grants, trials } = useData()
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('all')
  const [access, setAccess] = useState('all')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('recent')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState<Publication | null>(null)

  const years = useMemo(
    () => [...new Set(publications.map((p) => p.year).filter(Boolean))].sort().reverse(),
    [publications],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = publications.filter((p) => {
      if (year !== 'all' && String(p.year) !== year) return false
      if (access === 'open' && p.access !== 'open') return false
      if (access === 'free' && p.access !== 'open' && p.access !== 'free') return false
      if (type !== 'all' && pubTypeGroup(p) !== type) return false
      if (!q) return true
      const haystack = [
        p.title,
        p.authors,
        p.journal,
        p.fh_authors.join(' '),
        p.mesh.join(' '),
        p.keywords.join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return q.split(/\s+/).every((term) => haystack.includes(term))
    })
    if (sort === 'citations') {
      list = [...list].sort((a, b) => (b.citations ?? -1) - (a.citations ?? -1))
    } else {
      list = [...list].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    }
    return list
  }, [publications, query, year, access, type, sort])

  const shown = filtered.slice(0, visible)

  const relatedGrants = useMemo(() => {
    if (!selected) return []
    const ids = new Set(selected.grant_ids)
    return grants.filter((g) => g.core && ids.has(g.core) && !g.subproject)
  }, [selected, grants])

  const relatedTrials = useMemo(() => {
    if (!selected) return []
    return trials.filter((t) => t.result_pmids.includes(selected.id))
  }, [selected, trials])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-hutch-navy">Publications</h1>
        <p className="text-gray-500 mt-1">
          {formatNumber(publications.length)} papers published by Fred Hutch researchers in the past
          year, with citation metrics from NIH iCite.
        </p>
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
              placeholder="Search titles, authors, journals, topics…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              label="Year"
              value={year}
              onChange={(v) => {
                setYear(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'All years' },
                ...years.map((y) => ({ value: String(y), label: String(y) })),
              ]}
            />
            <Select
              label="Access"
              value={access}
              onChange={(v) => {
                setAccess(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'Any access' },
                { value: 'open', label: 'Open access' },
                { value: 'free', label: 'Free to read' },
              ]}
            />
            <Select
              label="Type"
              value={type}
              onChange={(v) => {
                setType(v)
                setVisible(PAGE_SIZE)
              }}
              options={[
                { value: 'all', label: 'All types' },
                { value: 'Research Article', label: 'Research articles' },
                { value: 'Preprint', label: 'Preprints' },
                { value: 'Review', label: 'Reviews' },
                { value: 'Clinical Trial', label: 'Clinical trials' },
              ]}
            />
            <Select
              label="Sort"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'recent', label: 'Most recent' },
                { value: 'citations', label: 'Most cited' },
              ]}
            />
          </div>
        </div>
        <div className="text-sm text-gray-500">
          {formatNumber(filtered.length)} result{filtered.length === 1 ? '' : 's'}
        </div>
      </Card>

      {shown.length === 0 ? (
        <EmptyState message="No publications match your search." />
      ) : (
        <div className="space-y-3">
          {shown.map((pub) => (
            <button
              key={pub.id}
              onClick={() => setSelected(pub)}
              className="block w-full text-left bg-white rounded-lg shadow-sm p-5 hover:shadow-md hover:ring-1 hover:ring-hutch-cyan/40 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-hutch-cyan"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-semibold text-hutch-navy leading-snug">{pub.title}</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {pub.journal} · {formatDate(pub.date)}
                    {pub.last_author && ` · ${pub.first_author} … ${pub.last_author}`}
                  </p>
                  {pub.fh_authors.length > 0 && (
                    <p className="mt-1 text-xs text-gray-500">
                      <span className="font-medium text-hutch-navy">Fred Hutch authors:</span>{' '}
                      {pub.fh_authors.slice(0, 4).join(', ')}
                      {pub.fh_authors.length > 4 && ` +${pub.fh_authors.length - 4} more`}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  {pub.access === 'open' && <Badge tone="green">Open access</Badge>}
                  {pub.access === 'free' && <Badge tone="cyan">Free to read</Badge>}
                  {pub.retracted && <Badge tone="red">Retracted</Badge>}
                </div>
              </div>
              {pub.mesh.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {pub.mesh.slice(0, 5).map((term) => (
                    <span
                      key={term}
                      className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
                    >
                      {term}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                {pub.citations != null && (
                  <span className="inline-flex items-center gap-1">
                    <Quote className="h-3 w-3" /> {formatNumber(pub.citations)} citations
                  </span>
                )}
                {pub.rcr != null && <span>RCR {pub.rcr.toFixed(2)}</span>}
                <span className="font-mono">PMID {pub.id}</span>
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
                <Badge tone="navy">{pubTypeGroup(selected)}</Badge>
                {selected.access === 'open' && <Badge tone="green">Open access</Badge>}
                {selected.access === 'free' && <Badge tone="cyan">Free to read</Badge>}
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
            <div className="text-sm text-gray-600">
              <span className="font-medium">{selected.journal}</span> ·{' '}
              {formatDate(selected.date)}
              {selected.doi && (
                <>
                  {' '}·{' '}
                  <ExternalLink href={`https://doi.org/${selected.doi}`}>
                    {selected.doi}
                  </ExternalLink>
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              {selected.citations != null && (
                <div>
                  <div className="text-xl font-bold text-hutch-navy">
                    {formatNumber(selected.citations)}
                  </div>
                  <div className="text-xs text-gray-500">Citations</div>
                </div>
              )}
              {selected.rcr != null && (
                <div>
                  <div className="text-xl font-bold text-hutch-navy">
                    {selected.rcr.toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-500">Relative citation ratio</div>
                </div>
              )}
              {selected.nih_percentile != null && (
                <div>
                  <div className="text-xl font-bold text-hutch-navy">
                    {selected.nih_percentile.toFixed(0)}th
                  </div>
                  <div className="text-xs text-gray-500">NIH percentile</div>
                </div>
              )}
              <div>
                <div className="text-xl font-bold text-hutch-navy">
                  {selected.author_count}
                </div>
                <div className="text-xs text-gray-500">Authors</div>
              </div>
            </div>

            {selected.abstract && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-1">Abstract</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{selected.abstract}</p>
              </div>
            )}

            <div>
              <h4 className="text-sm font-semibold text-hutch-navy mb-1">Authors</h4>
              <p className="text-sm text-gray-600">{selected.authors}</p>
              {selected.fh_authors.length > 0 && (
                <p className="text-xs text-gray-500 mt-1">
                  <span className="font-medium text-hutch-navy">At Fred Hutch:</span>{' '}
                  {selected.fh_authors.join(', ')}
                </p>
              )}
            </div>

            {selected.mesh.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selected.mesh.map((term) => (
                  <span
                    key={term}
                    className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
                  >
                    {term}
                  </span>
                ))}
              </div>
            )}

            {relatedGrants.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-2">
                  Funded by Fred Hutch grants
                </h4>
                <ul className="space-y-2">
                  {relatedGrants.map((g) => (
                    <li key={g.id} className="text-sm bg-gray-50 rounded-md p-3">
                      <div className="font-medium text-hutch-navy">{g.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {g.core} · {g.ic} · {g.activity} · {formatMoney(g.amount)}
                        {g.pi && ` · PI: ${titleCase(g.pi)}`}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedTrials.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-hutch-navy mb-2">
                  Related clinical trials
                </h4>
                <ul className="space-y-2">
                  {relatedTrials.map((t) => (
                    <li key={t.id} className="text-sm">
                      <ExternalLink href={t.url ?? '#'}>
                        {t.id}
                      </ExternalLink>{' '}
                      <span className="text-gray-600">{truncate(t.title, 110)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={selected.url ?? '#'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 bg-hutch-cyan hover:bg-cyan-600 text-white font-medium px-4 py-2 rounded-md text-sm"
              >
                <BookOpen className="h-4 w-4" /> View on PubMed
              </a>
              {selected.fulltext_url && (
                <a
                  href={selected.fulltext_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 border border-hutch-navy text-hutch-navy font-medium px-4 py-2 rounded-md text-sm hover:bg-gray-50"
                >
                  <ExternalIcon className="h-4 w-4" /> Full text
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}