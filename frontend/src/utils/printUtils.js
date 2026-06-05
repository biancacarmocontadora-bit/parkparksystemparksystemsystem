function fmtDate(dateStr) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}/${y}`
}

function fmtTime(t) {
  return t ? t.slice(0, 5) : ''
}

function fmtMins(total) {
  if (!total && total !== 0) return ''
  const h   = Math.floor(total / 60)
  const min = total % 60
  if (h === 0) return `${min} min`
  return min === 0 ? `${h}h` : `${h}h ${min}min`
}

function fmtMoney(v) {
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function fmtPlate(raw) {
  const c = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '')
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c
}

function fmtCPF(cpf) {
  const digits = cpf.replace(/\D/g, '')
  if (digits.length !== 11) return cpf
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

const BASE_STYLE = `
  * { margin:0; padding:0; box-sizing:border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: 13px;
    padding: 16px;
    width: 320px;
    color: #000;
  }
  .center { text-align: center; }
  .bold   { font-weight: bold; }
  .big    { font-size: 22px; font-weight: bold; letter-spacing: 4px; margin: 6px 0; }
  .valor  { font-size: 30px; font-weight: bold; margin: 6px 0; }
  .dash   { border-top: 1px dashed #000; margin: 8px 0; }
  .row    { display: flex; justify-content: space-between; margin: 3px 0; }
  .small  { font-size: 11px; color: #444; }
  .titulo { font-size: 15px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
  .sub    { font-size: 11px; margin-top: 2px; color: #333; }
  @media print { body { padding: 4px; } }
`

export function printEntryTicket(vehicle) {
  const win = window.open('', '_blank', 'width=400,height=520,toolbar=0,menubar=0,location=0')
  if (!win) { alert('Permita pop-ups para imprimir o ticket.'); return }

  const num = String(vehicle.id).padStart(6, '0')

  win.document.write(`<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Ticket ${num}</title>
<style>${BASE_STYLE}</style></head>
<body>
  <div class="center">
    <div class="titulo">ESTACIONAMENTO</div>
    <div class="sub">TICKET DE ENTRADA</div>
  </div>
  <div class="dash"></div>

  <div class="row"><span>Data:</span><span class="bold">${fmtDate(vehicle.entry_date)}</span></div>
  <div class="row"><span>Hora Entrada:</span><span class="bold">${fmtTime(vehicle.entry_time)}</span></div>

  <div class="dash"></div>
  <div class="center"><div class="big">${fmtPlate(vehicle.plate)}</div></div>
  ${vehicle.model ? `<div class="row"><span>Modelo:</span><span class="bold">${vehicle.model}</span></div>` : ''}
  ${vehicle.color ? `<div class="row"><span>Cor:</span><span class="bold">${vehicle.color}</span></div>` : ''}

  <div class="dash"></div>
  <div class="center small">
    Guarde este comprovante<br>
    <span class="bold">Nº ${num}</span>
  </div>
</body></html>`)
  win.document.close()
  setTimeout(() => { win.focus(); win.print(); }, 600)
}

export function printExitReceipt(vehicle, cpf = '') {
  const win = window.open('', '_blank', 'width=400,height=620,toolbar=0,menubar=0,location=0')
  if (!win) { alert('Permita pop-ups para imprimir o recibo.'); return }

  const num     = String(vehicle.id).padStart(6, '0')
  const exitDate = vehicle.exit_date || vehicle.entry_date

  win.document.write(`<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Recibo ${num}</title>
<style>${BASE_STYLE}</style></head>
<body>
  <div class="center">
    <div class="titulo">ESTACIONAMENTO</div>
    <div class="sub">RECIBO DE SAÍDA</div>
  </div>
  <div class="dash"></div>

  <div class="center"><div class="big">${fmtPlate(vehicle.plate)}</div></div>
  ${(vehicle.model || vehicle.color) ? `
    <div class="center small" style="margin-bottom:4px">
      ${[vehicle.model, vehicle.color].filter(Boolean).join(' &bull; ')}
    </div>` : ''}
  ${cpf ? `<div class="row"><span>CPF:</span><span class="bold">${fmtCPF(cpf)}</span></div>` : ''}

  <div class="dash"></div>
  <div class="row"><span>Entrada:</span><span class="bold">${fmtDate(vehicle.entry_date)} ${fmtTime(vehicle.entry_time)}</span></div>
  <div class="row"><span>Saída:</span>   <span class="bold">${fmtDate(exitDate)} ${fmtTime(vehicle.exit_time)}</span></div>
  <div class="row"><span>Permanência:</span><span class="bold">${fmtMins(vehicle.total_minutes)}</span></div>

  <div class="dash"></div>
  <div class="center">
    <div class="small">VALOR A PAGAR</div>
    <div class="valor">${fmtMoney(vehicle.total_value)}</div>
  </div>

  <div class="dash"></div>
  <div class="center small">
    Obrigado pela preferência!<br>
    <span class="bold">Nº ${num}</span>
  </div>
</body></html>`)
  win.document.close()
  setTimeout(() => { win.focus(); win.print(); }, 600)
}
