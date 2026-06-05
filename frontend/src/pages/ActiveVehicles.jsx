import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { RefreshCw, Search, CheckSquare, AlertTriangle, PlusCircle, Clock, Printer, Car } from 'lucide-react'
import { vehicleService, printService } from '../services/api'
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
  const [cpf,        setCpf]        = useState('')
  const [exiting,    setExiting]    = useState(false)
  const [closed,     setClosed]     = useState(null)  // veículo finalizado (para imprimir)

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true)
    else        setLoading(true)
    try {
      const data = await vehicleService.getActive()
      setVehicles(data)
    } catch { /* ignore */ }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(() => load(true), 30000)
    return () => clearInterval(id)
  }, [load])

  useEffect(() => {
    const q = search.toUpperCase().replace(/[^A-Z0-9]/g, '')
    setFiltered(q ? vehicles.filter(v => v.plate.includes(q)) : vehicles)
  }, [search, vehicles])

  const openExit = (vehicle) => {
    setSelected(vehicle)
    setExitTime(nowTime())
    setExitDate(todayISO())
    setCpf('')
    setClosed(null)
  }

  const formatCPF = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 11)
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4')
  }

  const handleExit = async () => {
    if (!selected) return
    const mins = calcCurrentMinutes(selected.entry_date, selected.entry_time)
    if (mins < 0) { toast.error('Hora de saída inválida.'); return }
    setExiting(true)
    try {
      const { vehicle } = await vehicleService.registerExit(selected.id, {
        exit_time: exitTime,
        exit_date: exitDate,
      })
      // Junta exit_date para o recibo
      const finalVehicle = { ...vehicle, exit_date: exitDate }
      const val = calculatePrice(mins)
      toast.success(`${formatPlate(selected.plate)} finalizado — ${formatCurrency(val)}`)
      setClosed(finalVehicle)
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

                <div className="flex items-start justify-between mb-1">
                  <p className={`plate-text text-2xl ${isAlert ? 'text-red-700' : 'text-slate-900'}`}>
                    {formatPlate(v.plate)}
                  </p>
                  <span className="badge-open">Ativo</span>
                </div>

                {/* Model + Color */}
                {(v.model || v.color) && (
                  <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                    <Car className="w-3 h-3" />
                    {[v.model, v.color].filter(Boolean).join(' · ')}
                  </p>
                )}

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
        onClose={() => { setSelected(null); setClosed(null) }}
        title={`Finalizar — ${selected ? formatPlate(selected.plate) : ''}`}
        size="md"
      >
        {selected && !closed && (
          <div className="space-y-4">
            {/* Entry info */}
            <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 text-sm text-gray-600">
              <div className="flex justify-between">
                <span className="font-medium text-gray-900">Entrada:</span>
                <span>{formatDate(selected.entry_date)} às {formatTime(selected.entry_time)}</span>
              </div>
              {(selected.model || selected.color) && (
                <div className="flex justify-between mt-1">
                  <span className="font-medium text-gray-900">Veículo:</span>
                  <span>{[selected.model, selected.color].filter(Boolean).join(' · ')}</span>
                </div>
              )}
            </div>

            {/* CPF (opcional) */}
            <div>
              <label className="label">CPF do Cliente <span className="text-gray-400 font-normal">(opcional)</span></label>
              <input
                type="text"
                value={cpf}
                onChange={e => setCpf(formatCPF(e.target.value))}
                placeholder="000.000.000-00"
                className="input-field font-mono"
                maxLength={14}
              />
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

        {/* Tela pós-saída: imprimir recibo */}
        {selected && closed && (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center">
              <p className="text-lg font-bold text-emerald-800 mb-1">Saída confirmada!</p>
              <p className="text-4xl font-bold text-emerald-700">
                {formatCurrency(closed.total_value)}
              </p>
              <p className="text-sm text-emerald-600 mt-1">{formatMinutes(closed.total_minutes)} de permanência</p>

              {/* Resumo */}
              <div className="mt-4 text-left text-sm text-emerald-800 space-y-1 bg-white rounded-lg px-4 py-3 border border-emerald-100">
                <div className="flex justify-between">
                  <span>Placa:</span>
                  <strong className="plate-text">{formatPlate(closed.plate)}</strong>
                </div>
                {(closed.model || closed.color) && (
                  <div className="flex justify-between">
                    <span>Veículo:</span>
                    <span>{[closed.model, closed.color].filter(Boolean).join(' · ')}</span>
                  </div>
                )}
                {cpf && (
                  <div className="flex justify-between">
                    <span>CPF:</span><span>{cpf}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Entrada:</span>
                  <span>{formatDate(closed.entry_date)} {formatTime(closed.entry_time)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Saída:</span>
                  <span>{formatDate(closed.exit_date || closed.entry_date)} {formatTime(closed.exit_time)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={async () => {
                try {
                  await printService.receipt(closed.id, cpf)
                  toast.success('Recibo enviado para impressora!')
                } catch (err) {
                  toast.error('Erro ao imprimir: ' + err.message)
                }
              }}
              className="w-full py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              <Printer className="w-5 h-5" />
              Imprimir Recibo
            </button>

            <button
              onClick={() => { setSelected(null); setClosed(null) }}
              className="w-full py-2.5 rounded-xl font-medium text-sm border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Fechar
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
