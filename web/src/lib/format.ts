export function formatNumber(value: number | null | undefined): string {
  if (value == null) return '—'
  return value.toLocaleString('en-US')
}

export function formatMoney(value: number | null | undefined, compact = false): string {
  if (value == null) return '—'
  if (compact) {
    if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(1)}B`
    if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(1)}M`
    if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(0)}K`
  }
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const parts = value.split('-')
  const year = parts[0]
  const month = parts[1]
  const day = parts[2]
  if (!month) return year
  const monthName = new Date(`${year}-${month}-01T00:00:00`).toLocaleString('en-US', {
    month: 'short',
  })
  if (!day) return `${monthName} ${year}`
  return `${monthName} ${Number(day)}, ${year}`
}

export function formatMonth(value: string): string {
  const [year, month] = value.split('-')
  if (!month) return year
  const monthName = new Date(`${year}-${month}-01T00:00:00`).toLocaleString('en-US', {
    month: 'short',
  })
  return `${monthName} ${year}`
}

export function titleCase(value: string | null | undefined): string {
  if (!value) return ''
  return value
    .toLowerCase()
    .split('_')
    .join(' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function truncate(text: string | null | undefined, limit: number): string {
  if (!text) return ''
  return text.length <= limit ? text : text.slice(0, limit - 1).trimEnd() + '…'
}

/** Group an array by a key and return [key, count] pairs sorted desc. */
export function countBy<T>(items: T[], key: (item: T) => string | null | undefined) {
  const counts = new Map<string, number>()
  for (const item of items) {
    const k = key(item)
    if (!k) continue
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

/** Sum a numeric field by group, returning [key, sum] pairs sorted desc. */
export function sumBy<T>(
  items: T[],
  key: (item: T) => string | null | undefined,
  value: (item: T) => number | null | undefined,
) {
  const sums = new Map<string, number>()
  for (const item of items) {
    const k = key(item)
    if (!k) continue
    sums.set(k, (sums.get(k) ?? 0) + (value(item) ?? 0))
  }
  return [...sums.entries()].sort((a, b) => b[1] - a[1])
}