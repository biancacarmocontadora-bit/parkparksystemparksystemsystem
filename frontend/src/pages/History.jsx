import { useState, useEffect, useCallback } from 'react'
import { Search, Filter, ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { vehicleService } from '../services/api'
import { formatCurrency, formatDate, formatTime, formatPlate, todayISO } from '../utils/formatters'
import { formatMinutes } from '../utils/pricing'

const PAGE_SIZE = 20

export default function History() {
  const [vehicles,   setVehicles]   = useState([])
  const [total,      setTotal]      = useState(0)
  const [page,       setPage]       = useState(1)
  const [loading,    setLoading]    = useState(true)
  const [deleting,   setDeleting]   = useState(null)

  const [filters, setFilters] = useState({
    plate:     '',
    startDate: '',
    endDate:   todayISO(),
    status:    '',
  })
  const [applied, setApplied] = useState({ ...filters })

  const load = useCallback(async (p = 1, f = applied) => {
    setLoading(true)
    try {
      const params = { page: p, limit: PAGE_SIZE }
      if (f.plate)     params.plate     = f.plate
      if (f.startDate) params.startDate = f.startDate
      if (f.endDate)   params.endDate   = f.endDate
      if (f.status)    params.status    = f.status
      const data = await vehicleService.getHistory(params)
      setVehicles(data.vehicles)
      setTotal(data.total)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [applied])

  useEffect(() => { load(page) }, [page, load])

  const applyFilters = () => {
    setApplied({ ...filters })
    setPage(1)
    load(1, filters)
  }

  const clearFilters = () => {
    const reset = { plate: '', startDate: '', endDate: todayISO(), status: '' }
    setFilters(reset)
    setApplied(reset)
    setPage(1)
    load(1, reset)
  }

  const handleDelete = async (id, plate) => {
    if (!confirm(`Remover registro da placa ${formatPlate(plate)}?`)) return
    setDeleting(id)
    try {
      await vehicleService.delete(id)
      toast.success('Registro removido')
      load(page)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeleting(null)
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)
  const hasFilters = applied.plate || applied.startDate || applied.status

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Histórico</h1>
        <p className="text-sm text-gray-500 mt-1">
          {total} registro{total !== 1 ? 's' : ''} encontrado{total !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar placa..."
              value={filters.plate}
              onChange={e => setFilters(f => ({ ...f, plate: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && applyFilters()}
              className="input-field pl-9 plate-input text-sm py-2"
            />
          </div>

          <div>
            <input
              type="date"
              value={filters.startDate}
              onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))}
              className="input-field py-2 text-sm"
              placeholder="Data início"
            />
          </div>

          <div>
            <input
              type="date"
              value={filters.endDate}
              onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))}
              className="input-field py-2 text-sm"
              placeholder="Data fim"
            />
          </div>

          <div>
            <select
              value={filters.status}
              onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
              className="input-field py-2 text-sm"
            >
              <option value="">Todos os status</option>
              <option value="open">Ativo</option>
              <option value="closed">Finalizado</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2 mt-3">
          <button onClick={applyFilters} className="btn-primary text-sm py-2">
            <Filter className="w-4 h-4" /> Filtrar
          </button>
          {hasFilters && (
            <button onClick={clearFilters} className="btn-secondary text-sm py-2">
              <X className="w-4 h-4" /> Limpar
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Placa</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Data</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Entrada</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Saída</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Tempo</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Valor</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    <div className="flex justify-center">
                      <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    </div>
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    Nenhum registro encontrado
                  </td>
                </tr>
              ) : (
                vehicles.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="plate-text text-base text-gray-900">{formatPlate(v.plate)}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(v.entry_date)}</td>
                    <td className="px-4 py-3 font-mono text-gray-700">{formatTime(v.entry_time)}</td>
                    <td className="px-4 py-3 font-mono text-gray-700">{formatTime(v.exit_time)}</td>
                    <td className="px-4 py-3 text-gray-600">{formatMinutes(v.total_minutes)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                      {v.total_value != null ? formatCurrency(v.total_value) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={v.status === 'open' ? 'badge-open' : 'badge-closed'}>
                        {v.status === 'open' ? 'Ativo' : 'Finalizado'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(v.id, v.plate)}
                        disabled={deleting === v.id}
                        className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Página {page} de {totalPages} · {total} registros
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary text-sm py-1.5 px-3"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-secondary text-sm py-1.5 px-3"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
