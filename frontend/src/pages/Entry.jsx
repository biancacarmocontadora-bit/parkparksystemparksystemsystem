import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Car, Clock, Calendar, CheckCircle } from 'lucide-react'
import { vehicleService } from '../services/api'
import { formatPlate, formatDate, formatTime, todayISO, nowTime } from '../utils/formatters'

export default function Entry() {
  const navigate = useNavigate()
  const plateRef = useRef(null)

  const [form, setForm]       = useState({ plate: '', entry_date: todayISO(), entry_time: nowTime() })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)

  const handlePlate = (e) => {
    const raw   = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    const masked = raw.length <= 3 ? raw : `${raw.slice(0, 3)}-${raw.slice(3, 7)}`
    setForm(f => ({ ...f, plate: masked }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const rawPlate = form.plate.replace('-', '')
    if (rawPlate.length < 7) {
      toast.error('Placa inválida. Informe 7 caracteres.')
      return
    }
    setLoading(true)
    try {
      const { vehicle } = await vehicleService.registerEntry({
        plate:      rawPlate,
        entry_date: form.entry_date,
        entry_time: form.entry_time,
      })
      setSuccess(vehicle)
      toast.success(`Veículo ${form.plate} registrado!`)
      setForm({ plate: '', entry_date: todayISO(), entry_time: nowTime() })
      setTimeout(() => { setSuccess(null); plateRef.current?.focus() }, 4000)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nova Entrada</h1>
        <p className="text-sm text-gray-500 mt-1">Registre a entrada de um novo veículo</p>
      </div>

      {/* Success feedback */}
      {success && (
        <div className="card p-5 border-emerald-200 bg-emerald-50 flex items-start gap-4">
          <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-800">Veículo registrado com sucesso!</p>
            <p className="text-sm text-emerald-700 mt-1">
              Placa: <strong className="plate-text">{formatPlate(success.plate)}</strong>
              <span className="mx-2">·</span>
              Entrada: <strong>{formatTime(success.entry_time)}</strong>
              <span className="mx-2">·</span>
              {formatDate(success.entry_date)}
            </p>
            <button
              className="mt-3 text-sm font-medium text-emerald-700 hover:underline"
              onClick={() => navigate('/ativos')}
            >
              Ver veículos ativos →
            </button>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        {/* Plate */}
        <div>
          <label className="label">
            <span className="flex items-center gap-2">
              <Car className="w-4 h-4 text-gray-400" />
              Placa do Veículo
            </span>
          </label>
          <input
            ref={plateRef}
            type="text"
            value={form.plate}
            onChange={handlePlate}
            maxLength={8}
            placeholder="ABC-1234"
            className="input-field plate-input text-center text-xl tracking-widest"
            required
            autoFocus
          />
          <p className="text-xs text-gray-400 mt-1.5">
            Formatos: ABC-1234 (antigo) ou ABC-1D23 (Mercosul)
          </p>
        </div>

        {/* Date */}
        <div>
          <label className="label">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              Data de Entrada
            </span>
          </label>
          <input
            type="date"
            value={form.entry_date}
            onChange={e => setForm(f => ({ ...f, entry_date: e.target.value }))}
            className="input-field"
            required
          />
        </div>

        {/* Time */}
        <div>
          <label className="label">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              Hora de Entrada
            </span>
          </label>
          <input
            type="time"
            value={form.entry_time}
            onChange={e => setForm(f => ({ ...f, entry_time: e.target.value }))}
            className="input-field text-lg font-mono"
            required
          />
        </div>

        {/* Pricing preview */}
        <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3">
          <p className="text-sm font-medium text-blue-800">Tabela de Cobrança</p>
          <ul className="mt-2 space-y-1 text-sm text-blue-700">
            <li>• Até 1 hora → <strong>R$ 6,00</strong></li>
            <li>• Por hora adicional → <strong>R$ 2,00</strong> (proporcional)</li>
            <li className="text-blue-500 text-xs mt-1">Ex: 1h30 = R$7,00 · 2h = R$8,00 · 2h15 = R$8,50</li>
          </ul>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-3 text-base"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Registrando...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Car className="w-5 h-5" />
              Iniciar Estacionamento
            </span>
          )}
        </button>
      </form>
    </div>
  )
}
