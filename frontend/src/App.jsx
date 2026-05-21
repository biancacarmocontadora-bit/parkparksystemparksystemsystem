import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout          from './components/Layout'
import Dashboard       from './pages/Dashboard'
import Entry           from './pages/Entry'
import ActiveVehicles  from './pages/ActiveVehicles'
import History         from './pages/History'
import DailyReport     from './pages/DailyReport'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index          element={<Dashboard />} />
          <Route path="entrada" element={<Entry />} />
          <Route path="ativos"  element={<ActiveVehicles />} />
          <Route path="historico" element={<History />} />
          <Route path="fechamento" element={<DailyReport />} />
          <Route path="*"       element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
