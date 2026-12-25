import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppStoreProvider } from '@/store/AppStore'
import { AppShell } from '@/components/layout/AppShell'
import { Dashboard } from '@/pages/Dashboard'
import { Projects } from '@/pages/Projects'
import { Agents } from '@/pages/Agents'
import { Workflows } from '@/pages/Workflows'
import { Tasks } from '@/pages/Tasks'
import { Leads } from '@/pages/Leads'
import { Reports } from '@/pages/Reports'
import { Analytics } from '@/pages/Analytics'
import { Settings } from '@/pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <AppStoreProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/workflows" element={<Workflows />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AppStoreProvider>
    </BrowserRouter>
  )
}
