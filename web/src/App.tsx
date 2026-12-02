import { useCallback, useEffect, useState } from 'react'
import { DataProvider } from './data'
import { Header } from './components/Header'
import type { Tab } from './types'
import { Overview } from './pages/Overview'
import { Publications } from './pages/Publications'
import { Grants } from './pages/Grants'
import { Trials } from './pages/Trials'

function tabFromHash(): Tab {
  const hash = window.location.hash.replace('#', '')
  if (hash === 'publications' || hash === 'grants' || hash === 'trials') return hash
  return 'overview'
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash)

  const navigate = useCallback((next: Tab) => {
    setTab(next)
    window.location.hash = next === 'overview' ? '' : next
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  // Keep the view in sync with back/forward navigation and shared #links.
  useEffect(() => {
    const onHashChange = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <DataProvider>
      <div className="min-h-screen flex flex-col">
        <Header tab={tab} onTab={navigate} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          {tab === 'overview' && <Overview onNavigate={navigate} />}
          {tab === 'publications' && <Publications />}
          {tab === 'grants' && <Grants />}
          {tab === 'trials' && <Trials />}
        </main>
        <footer className="border-t border-gray-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-6 text-xs text-gray-500 flex flex-col sm:flex-row gap-2 justify-between">
            <span>
              Data from{' '}
              <a className="text-hutch-cyan hover:underline" href="https://pubmed.ncbi.nlm.nih.gov/" target="_blank" rel="noreferrer">PubMed</a>,
              {' '}<a className="text-hutch-cyan hover:underline" href="https://reporter.nih.gov/" target="_blank" rel="noreferrer">NIH RePORTER</a>,
              {' '}and{' '}
              <a className="text-hutch-cyan hover:underline" href="https://clinicaltrials.gov/" target="_blank" rel="noreferrer">ClinicalTrials.gov</a>.
            </span>
            <span>Fred Hutch Cancer Center · Research Explorer</span>
          </div>
        </footer>
      </div>
    </DataProvider>
  )
}