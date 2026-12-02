import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney, formatNumber } from '../lib/format'

const NAVY = '#1B365D'
const CYAN = '#00ABC8'
const PURPLE = '#AA4AC4'
const GOLD = '#FFB500'
export const CHART_COLORS = [CYAN, NAVY, PURPLE, GOLD, '#2E8B57', '#E07A5F', '#5B8E7D', '#8D99AE']

const tooltipStyle = {
  borderRadius: 8,
  border: '1px solid #e5e7eb',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  fontSize: 13,
}

export function TrendArea({
  data,
  xKey,
  yKey,
  color = CYAN,
  yLabel,
}: {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  yLabel?: string
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id={`fill-${yKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: '#6b7280' }}
          tickLine={false}
          axisLine={{ stroke: '#e5e7eb' }}
          interval="preserveStartEnd"
          minTickGap={24}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#6b7280' }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={44}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value) => [formatNumber(Number(value)), yLabel ?? yKey]}
        />
        <Area
          type="monotone"
          dataKey={yKey}
          stroke={color}
          strokeWidth={2}
          fill={`url(#fill-${yKey})`}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function ColumnBars({
  data,
  xKey,
  yKey,
  color = NAVY,
  money = false,
}: {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  money?: boolean
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: '#6b7280' }}
          tickLine={false}
          axisLine={{ stroke: '#e5e7eb' }}
          interval={0}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#6b7280' }}
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(v) => (money ? formatMoney(Number(v), true) : formatNumber(Number(v)))}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value) => [
            money ? formatMoney(Number(value)) : formatNumber(Number(value)),
            money ? 'Funding' : 'Count',
          ]}
          cursor={{ fill: 'rgba(27,54,93,0.05)' }}
        />
        <Bar dataKey={yKey} fill={color} radius={[4, 4, 0, 0]} maxBarSize={56} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function Donut({
  data,
  colors = CHART_COLORS,
}: {
  data: { name: string; value: number }[]
  colors?: string[]
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  return (
    <div className="flex items-center gap-4">
      <ResponsiveContainer width="55%" height={200}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value, name) => [
              `${formatNumber(Number(value))} (${Math.round((Number(value) / total) * 100)}%)`,
              name,
            ]}
          />
        </PieChart>
      </ResponsiveContainer>
      <ul className="flex-1 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: colors[i % colors.length] }}
            />
            <span className="text-gray-600 truncate">{d.name}</span>
            <span className="ml-auto font-medium text-hutch-navy">{formatNumber(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function RankedBars({
  items,
  color = CYAN,
  format = formatNumber,
}: {
  items: [string, number][]
  color?: string
  format?: (value: number) => string
}) {
  const max = Math.max(...items.map(([, v]) => v), 1)
  return (
    <ul className="space-y-2.5">
      {items.map(([label, value]) => (
        <li key={label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-gray-700 truncate">{label}</span>
            <span className="font-semibold text-hutch-navy flex-shrink-0">{format(value)}</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${(value / max) * 100}%`, backgroundColor: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}