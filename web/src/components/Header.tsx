import type { Tab } from '../types'

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'publications', label: 'Publications' },
  { id: 'grants', label: 'Grants' },
  { id: 'trials', label: 'Clinical Trials' },
]

export function Header({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  return (
    <>
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-4">
          <img
            src={`${import.meta.env.BASE_URL}fred-hutch-logo.png`}
            alt="Fred Hutch Cancer Center"
            className="h-12"
          />
          <div className="hidden sm:block h-8 w-px bg-gray-200" />
          <div className="hidden sm:block">
            <div className="text-hutch-navy font-semibold leading-tight">Research Explorer</div>
            <div className="text-xs text-gray-500">Publications · Grants · Clinical Trials</div>
          </div>
        </div>
      </header>
      <nav className="bg-hutch-navy shadow-sm">
        <div className="max-w-7xl mx-auto px-6 flex gap-1 sm:gap-8 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => onTab(t.id)}
              className={`py-4 px-2 text-sm sm:text-base font-medium whitespace-nowrap border-b-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-hutch-cyan ${
                tab === t.id
                  ? 'text-white border-hutch-cyan'
                  : 'text-gray-300 hover:text-white border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </>
  )
}