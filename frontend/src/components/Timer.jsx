import { useState, useEffect } from 'react'
import { calculatePrice, calcCurrentMinutes, formatMinutes } from '../utils/pricing'
import { formatCurrency } from '../utils/formatters'

export default function Timer({ entryDate, entryTime, compact = false }) {
  const [state, setState] = useState({ minutes: 0, display: '0min', value: 0 })

  useEffect(() => {
    const update = () => {
      const minutes = calcCurrentMinutes(entryDate, entryTime)
      setState({
        minutes,
        display: formatMinutes(minutes),
        value:   calculatePrice(minutes),
      })
    }
    update()
    const id = setInterval(update, 30000)
    return () => clearInterval(id)
  }, [entryDate, entryTime])

  const isAlert = state.minutes > 240 // mais de 4 horas

  if (compact) {
    return (
      <span className={`plate-text text-sm ${isAlert ? 'text-red-600' : 'text-slate-600'}`}>
        {state.display}
      </span>
    )
  }

  return (
    <div className="text-right">
      <p className={`font-mono font-bold text-base leading-none ${isAlert ? 'text-red-600' : 'text-slate-700'}`}>
        {state.display}
      </p>
      <p className={`text-sm font-semibold mt-0.5 ${isAlert ? 'text-red-500' : 'text-emerald-600'}`}>
        {formatCurrency(state.value)}
      </p>
      {isAlert && (
        <span className="inline-block text-[10px] font-bold text-red-500 bg-red-50 px-1 rounded mt-0.5">
          +4h ⚠
        </span>
      )}
    </div>
  )
}
