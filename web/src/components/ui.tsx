import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function StatCard({
  value,
  label,
  sub,
  accent = 'cyan',
}: {
  value: string
  label: string
  sub?: string
  accent?: 'cyan' | 'purple' | 'gold' | 'navy'
}) {
  const accents: Record<string, string> = {
    cyan: 'bg-hutch-cyan',
    purple: 'bg-hutch-purple',
    gold: 'bg-hutch-gold',
    navy: 'bg-hutch-navy',
  }
  return (
    <div className="bg-white rounded-lg shadow-sm p-5 relative overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 ${accents[accent]}`} />
      <div className="text-3xl font-bold text-hutch-navy tracking-tight">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  )
}

export function Badge({
  children,
  tone = 'cyan',
}: {
  children: ReactNode
  tone?: 'cyan' | 'navy' | 'purple' | 'gold' | 'gray' | 'green' | 'red'
}) {
  const tones: Record<string, string> = {
    cyan: 'bg-hutch-cyan text-white',
    navy: 'bg-hutch-navy text-white',
    purple: 'bg-hutch-purple text-white',
    gold: 'bg-hutch-gold text-hutch-navy',
    gray: 'bg-gray-200 text-gray-700',
    green: 'bg-emerald-600 text-white',
    red: 'bg-red-600 text-white',
  }
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white rounded-lg shadow-sm ${className}`}>{children}</div>
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-hutch-navy">{children}</h2>
      {sub && <p className="text-sm text-gray-500 mt-0.5">{sub}</p>}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 'max-w-3xl',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  width?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-8 overflow-y-auto">
      <div
        className="fixed inset-0 bg-hutch-navy/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative bg-white rounded-xl shadow-2xl w-full ${width} my-4`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-200 sticky top-0 bg-white rounded-t-xl z-10">
          <div className="min-w-0">{title}</div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-hutch-navy rounded-md p-1 focus:outline-none focus:ring-2 focus:ring-hutch-cyan"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-12 text-center text-gray-500">
      {message}
    </div>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-hutch-cyan focus:border-hutch-cyan"
    />
  )
}

export function Select({
  value,
  onChange,
  options,
  label,
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  label: string
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-hutch-cyan focus:border-hutch-cyan"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}

export function ExternalLink({
  href,
  children,
  className = '',
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`text-hutch-cyan font-medium hover:underline ${className}`}
    >
      {children}
    </a>
  )
}