import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuth } from '../App'
import { demoStore, type Company } from '../lib/store'
import { Building2, ChevronDown } from 'lucide-react'
import {
  LayoutDashboard, BookOpen, Calculator, FileText, TrendingUp,
  ChevronLeft, ChevronRight, LogOut, Menu,
  ClipboardList, Search, Receipt, ShoppingCart, BarChart3,
  AlertTriangle
} from 'lucide-react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', group: 'Principal' },
  { to: '/empresas', icon: Building2, label: 'Empresas', group: 'Principal' },
  { to: '/cuentas', icon: BookOpen, label: 'Plan de Cuentas', group: 'Contabilidad' },
  { to: '/asientos', icon: ClipboardList, label: 'Asientos Contables', group: 'Contabilidad' },
  { to: '/libro-diario', icon: FileText, label: 'Libro Diario', group: 'Contabilidad' },
  { to: '/mayor-analitico', icon: Search, label: 'Mayor Analítico', group: 'Contabilidad' },
  { to: '/balance-comprobacion', icon: Calculator, label: 'Balance de Comprobación', group: 'Informes' },
  { to: '/estado-resultados', icon: TrendingUp, label: 'Estado de Resultados', group: 'Informes' },
  { to: '/balance-general', icon: BarChart3, label: 'Balance General', group: 'Informes' },
  { to: '/libro-ventas', icon: Receipt, label: 'Libro de Ventas', group: 'Fiscal' },
  { to: '/libro-compras', icon: ShoppingCart, label: 'Libro de Compras', group: 'Fiscal' },
  { to: '/resumen-iva', icon: FileText, label: 'Resumen IVA', group: 'Fiscal' },
  { to: '/validaciones', icon: AlertTriangle, label: 'Validaciones', group: 'Sistema' },
]

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [companies, setCompanies] = useState<Company[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [showCompanyMenu, setShowCompanyMenu] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    demoStore.init().then(() => {
      setCompanies(demoStore.getCompanies())
      setSelectedId(demoStore.getSelectedCompanyId())
      setReady(true)
    })
  }, [])

  const switchCompany = (id: string) => {
    demoStore.setSelectedCompany(id)
    setSelectedId(id)
    setShowCompanyMenu(false)
    window.location.reload()
  }

  const selectedCompany = companies.find(c => c.id === selectedId)

  const handleLogout = () => {
    signOut()
    navigate('/login')
  }

  const grouped = navItems.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {} as Record<string, typeof navItems>)

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <aside className={`bg-sidebar text-sidebar-foreground flex flex-col h-full ${mobile ? 'w-64' : collapsed ? 'w-16' : 'w-64'} transition-all duration-300`}>
      <div className="p-4 flex items-center justify-between border-b border-white/10">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Calculator className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight">AdmiCont</span>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="p-1 rounded hover:bg-white/10 hidden lg:block">
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {Object.entries(grouped).map(([group, items]) => (
          <div key={group} className="mb-2">
            {!collapsed && (
              <div className="px-4 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {group}
              </div>
            )}
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-md shadow-primary/25'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  } ${collapsed ? 'justify-center px-2' : ''}`
                }
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10">
        {!collapsed && (
          <div className="text-xs text-slate-400 mb-2 px-2 truncate">
            {user?.email}
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition-all ${collapsed ? 'justify-center px-2' : ''}`}
        >
          <LogOut className="w-5 h-5" />
          {!collapsed && <span>Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  )

  if (!ready) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 z-50">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-border h-14 flex items-center px-4 gap-4 shrink-0">
          <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-gray-100">
            <Menu className="w-5 h-5" />
          </button>
          {/* Company selector */}
          <div className="relative">
            <button onClick={() => setShowCompanyMenu(!showCompanyMenu)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg border hover:bg-gray-50 transition-colors text-sm">
              <Building2 className="w-4 h-4 text-primary" />
              <span className="font-medium max-w-[200px] truncate">{selectedCompany?.name || 'Seleccionar empresa'}</span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
            {showCompanyMenu && (
              <div className="absolute top-full left-0 mt-1 w-72 bg-white border rounded-xl shadow-lg z-50 py-1">
                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">Cambiar Empresa</div>
                {companies.map(c => (
                  <button key={c.id} onClick={() => switchCompany(c.id)} className={`w-full text-left px-3 py-2.5 text-sm hover:bg-muted flex items-center gap-3 ${c.id === selectedId ? 'bg-primary/5 text-primary font-medium' : ''}`}>
                    <Building2 className="w-4 h-4 flex-shrink-0" />
                    <div className="truncate">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.rif}</div>
                    </div>
                    {c.id === selectedId && <span className="ml-auto text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Activa</span>}
                  </button>
                ))}
                <div className="border-t mt-1 pt-1">
                  <button onClick={() => { setShowCompanyMenu(false); navigate('/empresas') }} className="w-full text-left px-3 py-2 text-sm text-primary hover:bg-muted flex items-center gap-2">
                    <span>+ Nueva Empresa</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="flex-1" />
          <div className="text-sm text-muted-foreground hidden md:block">
            {selectedCompany?.rif}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="animate-fadeIn">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
