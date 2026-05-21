import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { RefreshCw, Search, CheckSquare, AlertTriangle, PlusCircle, Clock } from 'lucide-react'
import { vehicleService } from '../services/api'
import Timer  from '../components/Timer'
import Modal  from '../components/Modal'
import { formatPlate, formatDate, formatTime, nowTime, todayISO } from '../utils/formatters'
import { calculatePrice, calcCurrentMinutes, formatMinutes } from '../utils/pricing'
import { formatCurrency } from '../utils/formatters'

export default function ActiveVehicles() {
  const [vehicles,   setVehicles]   = useState([])
  const [filtered,   setFiltered]   = useState([])
  const [search,     setSearch]     = useState('')
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selected,   setSelected]   = useState(null)
  const [exitTime,   setExitTime]   = useState(nowTime())
  const [exitDate,   setExitDate]   = useState(todayISO())
  const [exiting,    setExiting]    = useState(false)

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true)
    else        setLoading(true)
    try {
      const data = await vehicleService.getActive()
      setVehicles(data)
    } catch { /* ignore */ }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { load(); const id = setInterval(() => load(true), 30000); return () => clearInterval(id) }, [load])

  useEffect(() => {
    const q = search.toUpperCase().replace(/[^A-Z0-9]/g, '')
    setFiltered(q ? vehicles.filter(v => v.plate.includes(q)) : vehicles)
  }, [search, vehicles])

  const openExit = (vehicle) => {
    setSelected(vehicle)
    setExitTime(nowTime())
    setExitDate(todayISO())
  }

  const handleExit = async () => {
    if (!selected) return
    const mins = calcCurrentMinutes(selected.entry_date, selected.entry_time)
    if (mins < 0) { toast.error('Hora de saída inválida.'); return }
    setExiting(true)
    try {
      await vehicleService.registerExit(selected.id, { exit_time: exitTime, exit_date: exitDate })
      const val = calculatePrice(mins)
      toast.success(`${formatPlate(selected.plate)} finalizado — ${formatCurrency(val)}`)
      setSelected(null)
      load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setExiting(false)
    }
  }

  const preview = selected
    ? (() => {
        const mins = calcCurrentMinutes(selected.entry_date, selected.entry_time)
        return { mins, value: calculatePrice(mins), display: formatMinutes(mins) }
      })()
    : null

  const alerts = filtered.filter(v => calcCurrentMinutes(v.entry_date, v.entry_time) > 240)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Veículos Ativos</h1>
          <p className="text-sm text-gray-500 mt-1">
            {vehicles.length} veículo{vehicles.length !== 1 ? 's' : ''} estacionado{vehicles.length !== 1 ? 's' : ''}
            {alerts.length > 0 && (
              <span className="ml-2 text-red-600 font-medium">· {alerts.length} acima de 4h ⚠</span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => load(true)} disabled={refreshing} className="btn-secondary text-sm py-2">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <Link to="/entrada" className="btn-primary text-sm py-2">
            <PlusCircle className="w-4 h-4" /> Nova Entrada
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por placa..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input-field pl-9"
        />
      </div>

      {/* Vehicles grid */}
      {filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-5xl mb-3">🅿️</p>
          <p className="text-gray-500 font-medium">
            {search ? 'Nenhum veículo encontrado' : 'Nenhum veículo ativo no momento'}
          </p>
          {!search && (
            <Link to="/entrada" className="btn-primary mt-4 text-sm py-2">
              <PlusCircle className="w-4 h-4" /> Registrar Entrada
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(v => {
            const mins    = calcCurrentMinutes(v.entry_date, v.entry_time)
            const isAlert = mins > 240
            return (
              <div
                key={v.id}
                className={`card p-5 ${isAlert ? 'border-red-200 bg-red-50' : ''} hover:shadow-md transition-shadow`}
              >
                {isAlert && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-100 px-2 py-1 rounded-md mb-3 w-fit">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Mais de 4 horas
                  </div>
                )}

                <div className="flex items-start justify-between mb-3">
                  <p className={`plate-text text-2xl ${isAlert ? 'text-red-700' : 'text-slate-900'}`}>
                    {formatPlate(v.plate)}
                  </p>
                  <span className="badge-open">Ativo</span>
                </div>

                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Entrada {formatTime(v.entry_time)}
                    {v.entry_date !== todayISO() && <span className="ml-1">({formatDate(v.entry_date)})</span>}
                  </span>
                  <Timer entryDate={v.entry_date} entryTime={v.entry_time} />
                </div>

                <button
                  onClick={() => openExit(v)}
                  className={`w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                    isAlert
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" />
                  Finalizar
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Exit modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`Finalizar — ${selected ? formatPlate(selected.plate) : ''}`}
      >
        {selected && (
          <div className="space-y-5">
            {/* Entry info */}
            <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 text-sm text-gray-600">
              <span className="font-medium text-gray-900">Entrada:</span>{' '}
              {formatDate(selected.entry_date)} às {formatTime(selected.entry_time)}
            </div>

            {/* Exit date */}
            <div>
              <label className="label">Data de Saída</label>
              <input
                type="date"
                value={exitDate}
                onChange={e => setExitDate(e.target.value)}
                className="input-field"
              />
            </div>

            {/* Exit time */}
            <div>
              <label className="label">Hora de Saída</label>
              <input
                type="time"
                value={exitTime}
                onChange={e => setExitTime(e.target.value)}
                className="input-field text-lg font-mono"
              />
            </div>

            {/* Preview */}
            {preview && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
                <p className="text-sm text-emerald-700 font-medium">Valor a cobrar</p>
                <p className="text-4xl font-bold text-emerald-700 mt-1">
                  {formatCurrency(preview.value)}
                </p>
                <p className="text-sm text-emerald-600 mt-1">{preview.display} de permanência</p>
              </div>
            )}

            <button
              onClick={handleExit}
              disabled={exiting}
              className="btn-success w-full py-3 text-base"
            >
              {exiting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Finalizando...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <CheckSquare className="w-5 h-5" /> Confirmar Saída
                </span>
              )}
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
