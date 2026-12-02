import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DashboardData, Grant, GrantYear, Publication, Summary, Trial } from './types'

const DataContext = createContext<DashboardData | null>(null)

const BASE = import.meta.env.BASE_URL

async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`)
  return res.json() as Promise<T>
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchJSON<Publication[]>('/data/publications.json'),
      fetchJSON<Grant[]>('/data/grants.json'),
      fetchJSON<GrantYear[]>('/data/grants_history.json'),
      fetchJSON<Trial[]>('/data/trials.json'),
      fetchJSON<Summary>('/data/summary.json'),
    ])
      .then(([publications, grants, history, trials, summary]) => {
        if (!cancelled) setData({ publications, grants, history, trials, summary })
      })
      .catch((err) => {
        if (!cancelled) setError(String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-24 bg-white rounded-lg shadow-sm p-8 text-center">
        <h1 className="text-xl font-semibold text-hutch-navy mb-2">Unable to load data</h1>
        <p className="text-gray-600">{error}</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <div className="h-10 w-10 rounded-full border-4 border-hutch-cyan border-t-transparent animate-spin" />
        <p className="text-gray-500">Loading Fred Hutch research data…</p>
      </div>
    )
  }

  return <DataContext.Provider value={data}>{children}</DataContext.Provider>
}

export function useData(): DashboardData {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}