import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect, createContext, useContext } from 'react'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ChartOfAccounts from './pages/ChartOfAccounts'
import JournalEntry from './pages/JournalEntry'
import TrialBalance from './pages/TrialBalance'
import IncomeStatement from './pages/IncomeStatement'
import BalanceSheet from './pages/BalanceSheet'
import DailyJournal from './pages/DailyJournal'
import Ledger from './pages/Ledger'
import SalesBook from './pages/SalesBook'
import PurchasesBook from './pages/PurchasesBook'
import IvaSummary from './pages/IvaSummary'
import Companies from './pages/Companies'
import Validations from './pages/Validations'
import './App.css'

interface DemoUser {
  id: string
  email: string
}

interface AuthContextType {
  user: DemoUser | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextType>({
  user: null, loading: true,
  signIn: async () => {},
  signUp: async () => {},
  signOut: () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
  if (!user) return <Navigate to="/login" />
  return <>{children}</>
}

// Demo mode: stores user in localStorage, no Supabase needed
export default function App() {
  const [user, setUser] = useState<DemoUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('admicont_user')
    if (stored) {
      setUser(JSON.parse(stored))
    }
    setLoading(false)
  }, [])

  const signIn = async (email: string, _password: string) => {
    const demoUser = { id: 'demo-' + Date.now(), email }
    localStorage.setItem('admicont_user', JSON.stringify(demoUser))
    setUser(demoUser)
  }

  const signUp = async (email: string, password: string) => {
    await signIn(email, password)
  }

  const signOut = () => {
    localStorage.removeItem('admicont_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="empresas" element={<Companies />} />
            <Route path="cuentas" element={<ChartOfAccounts />} />
            <Route path="asientos" element={<JournalEntry />} />
            <Route path="balance-comprobacion" element={<TrialBalance />} />
            <Route path="estado-resultados" element={<IncomeStatement />} />
            <Route path="balance-general" element={<BalanceSheet />} />
            <Route path="libro-diario" element={<DailyJournal />} />
            <Route path="mayor-analitico" element={<Ledger />} />
            <Route path="libro-ventas" element={<SalesBook />} />
            <Route path="libro-compras" element={<PurchasesBook />} />
            <Route path="resumen-iva" element={<IvaSummary />} />
            <Route path="validaciones" element={<Validations />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  )
}
