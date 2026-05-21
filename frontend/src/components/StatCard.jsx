import { Car, CheckCircle, DollarSign, Clock, TrendingUp, AlertCircle } from 'lucide-react'

const icons = {
  car:      Car,
  active:   AlertCircle,
  money:    DollarSign,
  check:    CheckCircle,
  clock:    Clock,
  trend:    TrendingUp,
}

const colors = {
  blue:    { bg: 'bg-blue-50',    icon: 'text-blue-600',    border: 'border-blue-100' },
  green:   { bg: 'bg-green-50',   icon: 'text-green-600',   border: 'border-green-100' },
  emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', border: 'border-emerald-100' },
  purple:  { bg: 'bg-purple-50',  icon: 'text-purple-600',  border: 'border-purple-100' },
  orange:  { bg: 'bg-orange-50',  icon: 'text-orange-600',  border: 'border-orange-100' },
  red:     { bg: 'bg-red-50',     icon: 'text-red-600',     border: 'border-red-100' },
}

export default function StatCard({ title, value, subtitle, icon = 'car', color = 'blue' }) {
  const Icon  = icons[icon] || Car
  const theme = colors[color] || colors.blue

  return (
    <div className={`card p-5 border ${theme.border}`}>
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-500 truncate">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 leading-none">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
          )}
        </div>
        <div className={`flex-shrink-0 p-2.5 rounded-lg ${theme.bg} ml-3`}>
          <Icon className={`w-5 h-5 ${theme.icon}`} />
        </div>
      </div>
    </div>
  )
}
