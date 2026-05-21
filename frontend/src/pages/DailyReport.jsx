import { useState, useEffect, useCallback } from 'react'
import { Printer, Download, Calendar, TrendingUp, Users, Clock, DollarSign } from 'lucide-react'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { reportService } from '../services/api'
import StatCard from '../components/StatCard'
import { formatCurrency, formatDate, formatDateLong, formatTime, formatPlate, todayISO } from '../utils/formatters'
import { formatMinutes } from '../utils/pricing'

export default function DailyReport() {
  const [date,    setDate]    = useState(todayISO())
  const [report,  setReport]  = useState(null)
  const [dates,   setDates]   = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (d) => {
    setLoading(true)
    try {
      const data = await reportService.getDaily(d)
      setReport(data)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(date)
    reportService.getDates().then(setDates).catch(() => {})
  }, [date, load])

  const handlePrint = () => window.print()

  const generatePDF = () => {
    if (!report) return
    const doc = new jsPDF()

    // Header
    doc.setFillColor(37, 99, 235)
    doc.rect(0, 0, 210, 30, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text('ParkSystem', 14, 14)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text('Relatório de Fechamento Diário', 14, 22)
    doc.text(formatDate(report.date), 160, 14)
    doc.text(formatDateLong(report.date), 100, 22)

    // Summary cards
    doc.setTextColor(30, 30, 30)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Resumo do Dia', 14, 44)

    const summaryData = [
      ['Total de Veículos', String(report.total_vehicles)],
      ['Veículos Finalizados', String(report.closed_vehicles)],
      ['Veículos Ativos', String(report.open_vehicles)],
      ['Total Faturado', formatCurrency(report.total_revenue)],
      ['Tempo Médio', formatMinutes(report.avg_minutes)],
    ]

    autoTable(doc, {
      startY: 48,
      head: [['Métrica', 'Valor']],
      body: summaryData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235], fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
      styles: { fontSize: 10 },
    })

    // Vehicles table
    const finalY = doc.lastAutoTable.finalY + 12
    doc.setFont('helvetica', 'bold')
    doc.text('Registro de Veículos', 14, finalY)

    const rows = (report.vehicles || []).map(v => [
      formatPlate(v.plate),
      formatTime(v.entry_time),
      formatTime(v.exit_time),
      formatMinutes(v.total_minutes),
      v.total_value != null ? formatCurrency(v.total_value) : '—',
      v.status === 'open' ? 'Ativo' : 'Finalizado',
    ])

    autoTable(doc, {
      startY: finalY + 4,
      head: [['Placa', 'Entrada', 'Saída', 'Tempo', 'Valor', 'Status']],
      body: rows,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235], fontStyle: 'bold' },
      columnStyles: {
        4: { halign: 'right' },
        5: { halign: 'center' },
      },
      styles: { fontSize: 9, font: 'helvetica' },
      bodyStyles: { textColor: [50, 50, 50] },
    })

    // Footer
    const pageCount = doc.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      doc.setFontSize(8)
      doc.setTextColor(150)
      doc.text(
        `Gerado em ${new Date().toLocaleString('pt-BR')} · Página ${i}/${pageCount}`,
        14, 290
      )
    }

    doc.save(`fechamento-${report.date}.pdf`)
    toast.success('PDF gerado!')
  }

  const closed = report?.vehicles?.filter(v => v.status === 'closed') || []
  const open   = report?.vehicles?.filter(v => v.status === 'open')   || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fechamento Diário</h1>
          <p className="text-sm text-gray-500 mt-1">Relatório e resumo financeiro por data</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="btn-secondary text-sm py-2">
            <Printer className="w-4 h-4" /> Imprimir
          </button>
          <button onClick={generatePDF} className="btn-primary text-sm py-2">
            <Download className="w-4 h-4" /> Exportar PDF
          </button>
        </div>
      </div>

      {/* Date selector */}
      <div className="card p-4 no-print">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
          <div className="flex-1">
            <label className="label">
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                Selecionar Data
              </span>
            </label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="input-field"
            />
          </div>
          {dates.length > 0 && (
            <div className="flex-1">
              <label className="label">Datas Recentes</label>
              <div className="flex flex-wrap gap-2">
                {dates.slice(0, 7).map(d => (
                  <button
                    key={d}
                    onClick={() => setDate(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      d === date
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
                    }`}
                  >
                    {formatDate(d)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Print header (only visible when printing) */}
      <div className="print-only hidden">
        <h1 className="text-2xl font-bold">ParkSystem — Fechamento Diário</h1>
        <p className="text-gray-600 capitalize">{report ? formatDateLong(report.date) : ''}</p>
        <hr className="my-3" />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !report ? null : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard title="Total Veículos"  value={report.total_vehicles}  icon="car"   color="blue"    />
            <StatCard title="Finalizados"     value={report.closed_vehicles} icon="check" color="emerald" />
            <StatCard
              title="Total Faturado"
              value={formatCurrency(report.total_revenue)}
              icon="money" color="green"
            />
            <StatCard
              title="Tempo Médio"
              value={formatMinutes(report.avg_minutes)}
              icon="clock" color="purple"
              subtitle={report.open_vehicles > 0 ? `${report.open_vehicles} ainda ativos` : undefined}
            />
          </div>

          {/* Summary box */}
          <div className="card p-5 bg-gradient-to-r from-slate-800 to-slate-900 border-0 text-white">
            <p className="text-slate-300 text-sm font-medium uppercase tracking-wider">
              Resumo — {formatDate(report.date)}
            </p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-6">
              {[
                { label: 'Atendidos', value: report.total_vehicles },
                { label: 'Finalizados', value: report.closed_vehicles },
                { label: 'Ativos', value: report.open_vehicles },
                { label: 'Faturamento', value: formatCurrency(report.total_revenue) },
              ].map(item => (
                <div key={item.label} className="text-center">
                  <p className="text-2xl font-bold text-white">{item.value}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Finalizados table */}
          {closed.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900">Veículos Finalizados</h2>
                <span className="px-2 py-0.5 text-xs font-bold bg-gray-100 text-gray-600 rounded-full">
                  {closed.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Placa</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Entrada</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Saída</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Tempo</th>
                      <th className="text-right px-4 py-3 font-semibold text-gray-600">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {closed.map(v => (
                      <tr key={v.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 plate-text text-base">{formatPlate(v.plate)}</td>
                        <td className="px-4 py-3 font-mono text-gray-700">{formatTime(v.entry_time)}</td>
                        <td className="px-4 py-3 font-mono text-gray-700">{formatTime(v.exit_time)}</td>
                        <td className="px-4 py-3 text-gray-600">{formatMinutes(v.total_minutes)}</td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatCurrency(v.total_value)}</td>
                      </tr>
                    ))}
                    <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                      <td colSpan={4} className="px-4 py-3 font-bold text-emerald-800">Total do Dia</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700 text-base">
                        {formatCurrency(report.total_revenue)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Ativos table */}
          {open.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900">Veículos Ainda Ativos</h2>
                <span className="px-2 py-0.5 text-xs font-bold bg-green-100 text-green-700 rounded-full">
                  {open.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Placa</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Entrada</th>
                      <th className="text-center px-4 py-3 font-semibold text-gray-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {open.map(v => (
                      <tr key={v.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 plate-text text-base">{formatPlate(v.plate)}</td>
                        <td className="px-4 py-3 font-mono text-gray-700">{formatTime(v.entry_time)}</td>
                        <td className="px-4 py-3 text-center"><span className="badge-open">Ativo</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {report.total_vehicles === 0 && (
            <div className="card p-16 text-center">
              <p className="text-4xl mb-2">📋</p>
              <p className="text-gray-500">Nenhum registro para {formatDate(date)}</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
