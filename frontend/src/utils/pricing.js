/**
 * Regra de cobrança:
 *  - Até 60 min  → R$ 6,00 fixo
 *  - Acima de 60 → R$ 6,00 + (minutos_excedentes / 60) × R$ 2,00
 */
export function calculatePrice(totalMinutes) {
  if (totalMinutes <= 0)  return 0
  if (totalMinutes <= 60) return 6.00
  const excess = totalMinutes - 60
  return parseFloat((6 + (excess / 60) * 2).toFixed(2))
}

export function calcMinutes(entryDate, entryTime, exitDate, exitTime) {
  const entry = new Date(`${entryDate}T${entryTime}:00`)
  const exit  = new Date(`${exitDate || entryDate}T${exitTime}:00`)
  return Math.round((exit - entry) / 60000)
}

export function calcCurrentMinutes(entryDate, entryTime) {
  const entry = new Date(`${entryDate}T${entryTime}:00`)
  return Math.max(0, Math.round((Date.now() - entry.getTime()) / 60000))
}

export function formatMinutes(minutes) {
  if (!minutes && minutes !== 0) return '—'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}
