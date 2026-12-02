import { useMemo } from 'react'
import { ArrowRight, BookOpen, FlaskConical, Microscope, Stethoscope } from 'lucide-react'
import { useData } from '../data'
import type { Tab } from '../types'
import { Card, SectionTitle, StatCard } from '../components/ui'
import { ColumnBars, Donut, RankedBars, TrendArea } from '../components/charts'
import { countBy, formatDate, formatMoney, formatMonth, formatNumber, sumBy, titleCase } from '../lib/format'

const GENERIC_MESH = new Set([
  'Humans', 'Female', 'Male', 'Middle Aged', 'Aged', 'Adult', 'Animals', 'Mice',
  'Young Adult', 'Adolescent', 'Child', 'Infant', 'Aged, 80 and over', 'Child, Preschool',
  'Pregnancy', 'Rats', 'Infant, Newborn', 'United States', 'Prospective Studies',
  'Retrospective Studies', 'Follow-Up Studies', 'Risk Factors', 'Prognosis', 'Treatment Outcome',
])

const STATUS_GROUPS: Record<string, string> = {
  RECRUITING: 'Recruiting',
  NOT_YET_RECRUITING: 'Not yet recruiting',
  ENROLLING_BY_INVITATION: 'Enrolling by invitation',
  ACTIVE_NOT_RECRUITING: 'Active, not recruiting',
  COMPLETED: 'Completed',
  TERMINATED: 'Terminated',
  WITHDRAWN: 'Withdrawn',
  SUSPENDED: 'Suspended',
}

export function Overview({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const { publications, history, trials, summary } = useData()

  const pubsByMonth = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of publications) {
      if (!p.date || p.date.length < 7) continue
      const month = p.date.slice(0, 7)
      counts.set(month, (counts.get(month) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, count]) => ({ month: formatMonth(month), count }))
  }, [publications])

  const fundingByYear = useMemo(() => {
    const parents = history.filter((h) => !h.subproject)
    const years = [...new Set(parents.map((h) => h.year).filter(Boolean))].sort()
    return years.map((year) => ({
      year: String(year),
      funding: sumBy(
        parents.filter((h) => h.year === year),
        () => 'all',
        (h) => h.amount,
      )[0]?.[1] ?? 0,
    }))
  }, [history])

  const trialsByStatus = useMemo(() => {
    const groups = new Map<string, number>()
    for (const t of trials) {
      const label = STATUS_GROUPS[t.status] ?? 'Other'
      groups.set(label, (groups.get(label) ?? 0) + 1)
    }
    const order = [
      'Recruiting',
      'Not yet recruiting',
      'Enrolling by invitation',
      'Active, not recruiting',
      'Completed',
      'Terminated',
      'Withdrawn',
      'Suspended',
      'Other',
    ]
    return order
      .filter((name) => groups.has(name))
      .map((name) => ({ name, value: groups.get(name)! }))
  }, [trials])

  const topTopics = useMemo(
    () => countBy(publications.flatMap((p) => p.mesh), (m) => m)
      .filter(([term]) => !GENERIC_MESH.has(term))
      .slice(0, 8),
    [publications],
  )

  const topJournals = useMemo(
    () => countBy(publications, (p) => p.journal).slice(0, 8),
    [publications],
  )

  const recentPubs = useMemo(
    () => [...publications].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, 5),
    [publications],
  )

  const recruitingTrials = useMemo(
    () => trials.filter((t) => t.status === 'RECRUITING').slice(0, 5),
    [trials],
  )

  const generated = summary.generated_on ? formatDate(summary.generated_on.slice(0, 10)) : ''

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-hutch-navy text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, #00ABC8 0%, transparent 45%), radial-gradient(circle at 15% 90%, #AA4AC4 0%, transparent 40%)',
          }}
        />
        <div className="relative px-8 py-10 sm:px-12 sm:py-14">
          <div className="flex items-center gap-2 text-hutch-cyan text-sm font-medium uppercase tracking-wider">
            <Microscope className="h-4 w-4" />
            Fred Hutch Cancer Center
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold max-w-2xl leading-tight">
            Explore the science happening at the Hutch
          </h1>
          <p className="mt-3 text-gray-300 max-w-2xl">
            The latest papers from our researchers, our active NIH-funded grants, and the
            clinical trials we lead and support — all in one place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('publications')}
              className="inline-flex items-center gap-2 bg-hutch-cyan hover:bg-cyan-600 text-white font-medium px-5 py-2.5 rounded-md transition-colors"
            >
              <BookOpen className="h-4 w-4" /> Browse publications
            </button>
            <button
              onClick={() => onNavigate('trials')}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-5 py-2.5 rounded-md transition-colors"
            >
              <Stethoscope className="h-4 w-4" /> Find a clinical trial
            </button>
          </div>
          <p className="mt-6 text-xs text-gray-400">Data refreshed {generated}</p>
        </div>
      </section>

      {/* Headline stats */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          value={formatNumber(summary.counts.publications)}
          label="Publications"
          sub="past 12 months"
          accent="cyan"
        />
        <StatCard
          value={formatNumber(summary.counts.active_grants)}
          label="Active NIH grants"
          sub="excluding subprojects"
          accent="navy"
        />
        <StatCard
          value={formatMoney(summary.counts.active_funding, true)}
          label="Active funding"
          sub="current fiscal year"
          accent="purple"
        />
        <StatCard
          value={formatNumber(summary.counts.trials)}
          label="Clinical trials"
          sub={`${formatNumber(summary.counts.trials_led)} led by Fred Hutch`}
          accent="gold"
        />
        <StatCard
          value={formatNumber(summary.counts.trials_recruiting)}
          label="Recruiting now"
          sub="open to enrollment"
          accent="cyan"
        />
      </section>

      {/* Trends */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <SectionTitle sub="Papers with a Fred Hutch affiliation, by publication month">
            Publication activity
          </SectionTitle>
          <TrendArea data={pubsByMonth} xKey="month" yKey="count" yLabel="Publications" />
        </Card>
        <Card className="p-6">
          <SectionTitle sub="Total award dollars to Fred Hutch, by fiscal year (parent awards)">
            NIH funding history
          </SectionTitle>
          <ColumnBars data={fundingByYear} xKey="year" yKey="funding" money color="#AA4AC4" />
        </Card>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <SectionTitle sub="All trials where Fred Hutch is sponsor, collaborator, or a site">
            Trial status
          </SectionTitle>
          <Donut data={trialsByStatus} />
        </Card>
        <Card className="p-6">
          <SectionTitle sub="Most frequent MeSH topics across this year's papers">
            Research focus areas
          </SectionTitle>
          <RankedBars items={topTopics} color="#00ABC8" />
        </Card>
        <Card className="p-6">
          <SectionTitle sub="Where Fred Hutch researchers publish most">
            Top journals
          </SectionTitle>
          <RankedBars items={topJournals} color="#1B365D" />
        </Card>
      </section>

      {/* Recent items */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <SectionTitle sub="Fresh from PubMed">Latest publications</SectionTitle>
            <button
              onClick={() => onNavigate('publications')}
              className="text-hutch-cyan text-sm font-medium hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="divide-y divide-gray-100">
            {recentPubs.map((p) => (
              <li key={p.id} className="py-3">
                <a
                  href={p.url ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-hutch-navy hover:text-hutch-cyan line-clamp-2"
                >
                  {p.title}
                </a>
                <div className="mt-1 text-xs text-gray-500">
                  {p.journal} · {formatDate(p.date)}
                  {p.citations != null && ` · ${formatNumber(p.citations)} citations`}
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <SectionTitle sub="Trials currently open to enrollment">Recruiting trials</SectionTitle>
            <button
              onClick={() => onNavigate('trials')}
              className="text-hutch-cyan text-sm font-medium hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="divide-y divide-gray-100">
            {recruitingTrials.map((t) => (
              <li key={t.id} className="py-3">
                <a
                  href={t.url ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-hutch-navy hover:text-hutch-cyan line-clamp-2"
                >
                  {t.title}
                </a>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                  <span className="font-mono">{t.id}</span>
                  {t.phases.map((ph) => (
                    <span key={ph} className="text-hutch-purple font-medium">
                      {titleCase(ph)}
                    </span>
                  ))}
                  {t.conditions[0] && <span>· {t.conditions[0]}</span>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <p className="text-xs text-gray-400 flex items-center gap-1.5">
        <FlaskConical className="h-3.5 w-3.5" />
        Publications are matched by author affiliation; grants by NIH RePORTER organization name;
        trials by sponsor, collaborator, or Fred Hutch study site.
      </p>
    </div>
  )
}