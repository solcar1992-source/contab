import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { demoStore } from '../lib/store'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Building2, ClipboardList, Calculator, TrendingUp, BarChart3, ArrowRight, CheckCircle2 } from 'lucide-react'

export default function Dashboard() {
  const { user: _user } = useAuth()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)

  useEffect(() => { demoStore.init().then(() => setReady(true)) }, [])

  const company = demoStore.getSelectedCompany()
  const accounts = demoStore.getAccounts()
  const entries = demoStore.getEntries()
  const sales = demoStore.getSales()
  const purchases = demoStore.getPurchases()

  const quickActions = [
    { icon: ClipboardList, label: 'Asientos Contables', desc: `${entries.length} asientos registrados`, path: '/asientos', color: 'bg-blue-500' },
    { icon: Calculator, label: 'Balance de Comprobación', desc: 'Verificar saldos', path: '/balance-comprobacion', color: 'bg-emerald-500' },
    { icon: TrendingUp, label: 'Estado de Resultados', desc: 'Ingresos y gastos', path: '/estado-resultados', color: 'bg-purple-500' },
    { icon: BarChart3, label: 'Balance General', desc: 'Situación financiera', path: '/balance-general', color: 'bg-orange-500' },
  ]

  if (!ready) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-xs sm:text-sm text-muted-foreground truncate max-w-[250px] sm:max-w-none">{company?.name || 'Sin empresa seleccionada'}</p>
        </div>
        <Button onClick={() => navigate('/empresas')} className="self-start"><Building2 className="w-4 h-4 mr-2" />Empresas</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Card><CardContent className="p-3 sm:p-6"><p className="text-xs sm:text-sm text-muted-foreground">Cuentas</p><p className="text-2xl sm:text-3xl font-bold">{accounts.length}</p></CardContent></Card>
        <Card><CardContent className="p-3 sm:p-6"><p className="text-xs sm:text-sm text-muted-foreground">Asientos</p><p className="text-2xl sm:text-3xl font-bold">{entries.length}</p></CardContent></Card>
        <Card><CardContent className="p-3 sm:p-6"><p className="text-xs sm:text-sm text-muted-foreground">Ventas</p><p className="text-2xl sm:text-3xl font-bold">{sales.length}</p></CardContent></Card>
        <Card><CardContent className="p-3 sm:p-6"><p className="text-xs sm:text-sm text-muted-foreground">Compras</p><p className="text-2xl sm:text-3xl font-bold">{purchases.length}</p></CardContent></Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {quickActions.map(a => (
          <Card key={a.path} className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5" onClick={() => navigate(a.path)}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between">
                <div className={`w-10 h-10 rounded-lg ${a.color} flex items-center justify-center`}><a.icon className="w-5 h-5 text-white" /></div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mt-4">{a.label}</h3><p className="text-sm text-muted-foreground">{a.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardContent className="p-6 flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-green-500" /><div><p className="text-sm font-medium">Base de Datos</p><p className="text-xs text-muted-foreground">Sistema operativo</p></div></CardContent></Card>
        <Card><CardContent className="p-6 flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-green-500" /><div><p className="text-sm font-medium">Período</p><p className="text-xs text-muted-foreground">Enero - Diciembre 2026</p></div></CardContent></Card>
      </div>
    </div>
  )
}
