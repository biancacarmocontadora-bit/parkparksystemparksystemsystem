import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, RefreshCw, ChevronRight } from 'lucide-react'
import { vehicleService, reportService } from '../services/api'
import StatCard from '../components/StatCard'
import Timer    from '../components/Timer'
import { formatCurrency, formatDate, formatDateLong, formatTime, formatPlate } from '../utils/formatters'
import { formatMinutes } from '../utils/pricing'

export default function Dashboard() {
  const [summary,        setSummary]        = useState(null)
  const [activeVehicles, setActiveVehicles] = useState([])
  const [doneVehicles,   setDoneVehicles]   = useState([])
  const [loading,        setLoading]        = useState(true)
  const [refreshing,     setRefreshing]     = useState(false)

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    else         setRefreshing(true)
    try {
      const [sum, active, today] = await Promise.all([
        reportService.getSummary(),
        vehicleService.getActive(),
        vehicleService.getToday(),
      ])
      setSummary(sum)
      setActiveVehicles(active)
      setDoneVehicles(today.filter(v => v.status === 'closed'))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData()
    const id = setInterval(() => loadData(true), 30000)
    return () => clearInterval(id)
  }, [loadData])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Carregando...</p>
        </div>
      </div>
    )
  }

  const today = summary?.today || { total: 0, active: 0, closed: 0, revenue: 0 }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Painel do Dia</h1>
          <p className="text-sm text-gray-500 capitalize">
            {formatDateLong(new Date().toISOString().split('T')[0])}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="btn-secondary text-sm py-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <Link to="/entrada" className="btn-primary text-sm py-2">
            <PlusCircle className="w-4 h-4" />
            Nova Entrada
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Atendidos"
          value={today.total}
          subtitle="veículos hoje"
          icon="car" color="blue"
        />
        <StatCard
          title="Ativos Agora"
          value={today.active}
          subtitle="estacionados"
          icon="active" color="green"
        />
        <StatCard
          title="Faturamento"
          value={formatCurrency(today.revenue)}
          subtitle="total do dia"
          icon="money" color="emerald"
        />
        <StatCard
          title="Finalizados"
          value={today.closed}
          subtitle="saíram hoje"
          icon="check" color="purple"
        />
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ativos */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-gray-900">Veículos Ativos</h2>
              {activeVehicles.length > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold bg-green-100 text-green-700 rounded-full">
                  {activeVehicles.length}
                </span>
              )}
            </div>
            <Link to="/ativos" className="flex items-center gap-1 text-sm text-blue-600 hover:underline font-medium">
              Ver todos <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
            {activeVehicles.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="text-4xl mb-2">🅿️</div>
                <p className="text-sm text-gray-400">Nenhum veículo ativo no momento</p>
              </div>
            ) : (
              activeVehicles.slice(0, 6).map(v => {
                const overdue = false
                return (
                  <div key={v.id} className={`px-5 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors ${overdue ? 'bg-red-50' : ''}`}>
                    <div>
                      <p className="plate-text text-base text-gray-900">{formatPlate(v.plate)}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Entrada {formatTime(v.entry_time)}</p>
                    </div>
                    <Timer entryDate={v.entry_date} entryTime={v.entry_time} />
                  </div>
                )
              })
            )}
          </div>

          {activeVehicles.length > 6 && (
            <div className="px-5 py-3 border-t border-gray-100">
              <Link to="/ativos" className="text-sm text-blue-600 hover:underline">
                +{activeVehicles.length - 6} veículos — ver todos
              </Link>
            </div>
          )}
        </div>

        {/* Concluídos hoje */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-gray-900">Concluídos Hoje</h2>
              {doneVehicles.length > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold bg-gray-100 text-gray-600 rounded-full">
                  {doneVehicles.length}
                </span>
              )}
            </div>
            <Link to="/historico" className="flex items-center gap-1 text-sm text-blue-600 hover:underline font-medium">
              Histórico <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
            {doneVehicles.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="text-4xl mb-2">📋</div>
                <p className="text-sm text-gray-400">Nenhum veículo finalizado hoje</p>
              </div>
            ) : (
              doneVehicles.slice(0, 6).map(v => (
                <div key={v.id} className="px-5 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="plate-text text-base text-gray-900">{formatPlate(v.plate)}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatTime(v.entry_time)} → {formatTime(v.exit_time)}
                      <span className="mx-1">·</span>
                      {formatMinutes(v.total_minutes)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-emerald-600">{formatCurrency(v.total_value)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Month summary */}
      {summary?.month && (
        <div className="card p-5 bg-gradient-to-r from-blue-600 to-blue-700 border-0 text-white">
          <p className="text-sm font-medium text-blue-100">Últimos 30 dias</p>
          <div className="mt-2 flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold">{formatCurrency(summary.month.revenue)}</p>
              <p className="text-blue-200 text-sm mt-1">{summary.month.total} veículos atendidos</p>
            </div>
            <Link to="/fechamento" className="flex items-center gap-1 text-sm text-blue-100 hover:text-white font-medium">
              Ver relatório <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
