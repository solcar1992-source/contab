import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { formatCurrency } from '../lib/utils'
import { TrendingUp, Download } from 'lucide-react'
import { Button } from '../components/ui/Button'

export default function IncomeStatement() {
  const [loading, setLoading] = useState(true)
  const [revenue, setRevenue] = useState<any[]>([])
  const [cogs, setCogs] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])

  useEffect(() => { loadReport() }, [])

  const loadReport = () => {
    const accounts = demoStore.getAccounts()
    const entries = demoStore.getEntries().filter(e => e.status !== 'voided')
    const allLines = entries.flatMap(e => e.lines)

    const getBalance = (prefix: string) => {
      return accounts
        .filter(a => a.code.startsWith(prefix) && a.is_active)
        .map(acc => {
          const accLines = allLines.filter(l => l.account_code === acc.code)
          const debit = accLines.reduce((s, l) => s + (l.debit || 0), 0)
          const credit = accLines.reduce((s, l) => s + (l.credit || 0), 0)
          return { code: acc.code, name: acc.name, amount: credit - debit, indent: acc.level > 3 ? 1 : 0 }
        })
        .filter(r => r.amount !== 0)
    }

    setRevenue(getBalance('4'))
    setCogs(getBalance('5'))
    setExpenses(getBalance('6'))
    setLoading(false)
  }

  const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0)
  const totalCOGS = cogs.reduce((s, r) => s + r.amount, 0)
  const grossProfit = totalRevenue - totalCOGS
  const totalExpenses = expenses.reduce((s, r) => s + r.amount, 0)
  const netIncome = grossProfit - totalExpenses

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Estado de Resultados</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Ganancias y Pérdidas</p>
        </div>
        <Button variant="outline"><Download className="w-4 h-4 mr-2" />Exportar</Button>
      </div>

      <Card>
        <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-xl">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6" />
            <div><CardTitle className="text-white">ESTADO DE RESULTADOS</CardTitle><p className="text-blue-100 text-sm">Período fiscal 2026</p></div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-green-700 uppercase tracking-wider mb-3">Ingresos Operacionales</h3>
            <div className="space-y-1">
              {revenue.map(r => (<div key={r.code} className={`flex justify-between py-1 ${r.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{r.name}</span><span className="font-mono text-sm font-medium">{formatCurrency(r.amount)}</span></div>))}
              <div className="flex justify-between py-2 border-t border-green-200 font-bold text-green-800"><span>Total Ingresos</span><span className="font-mono">{formatCurrency(totalRevenue)}</span></div>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-orange-700 uppercase tracking-wider mb-3">Costo de Ventas</h3>
            <div className="space-y-1">
              {cogs.map(r => (<div key={r.code} className={`flex justify-between py-1 ${r.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{r.name}</span><span className="font-mono text-sm font-medium">{formatCurrency(Math.abs(r.amount))}</span></div>))}
              <div className="flex justify-between py-2 border-t border-orange-200 font-bold text-orange-800"><span>Total Costo de Ventas</span><span className="font-mono">{formatCurrency(Math.abs(totalCOGS))}</span></div>
            </div>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 flex justify-between items-center">
            <span className="font-bold text-blue-900">UTILIDAD BRUTA</span>
            <span className="font-mono font-bold text-xl text-blue-900">{formatCurrency(grossProfit)}</span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-red-700 uppercase tracking-wider mb-3">Gastos Operacionales</h3>
            <div className="space-y-1">
              {expenses.map(r => (<div key={r.code} className={`flex justify-between py-1 ${r.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{r.name}</span><span className="font-mono text-sm font-medium">{formatCurrency(Math.abs(r.amount))}</span></div>))}
              <div className="flex justify-between py-2 border-t border-red-200 font-bold text-red-800"><span>Total Gastos</span><span className="font-mono">{formatCurrency(Math.abs(totalExpenses))}</span></div>
            </div>
          </div>
          <div className={`rounded-lg p-4 flex justify-between items-center ${netIncome >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <span className={`font-bold text-lg ${netIncome >= 0 ? 'text-green-900' : 'text-red-900'}`}>{netIncome >= 0 ? 'UTILIDAD NETA' : 'PÉRDIDA NETA'}</span>
            <span className={`font-mono font-bold text-2xl ${netIncome >= 0 ? 'text-green-900' : 'text-red-900'}`}>{formatCurrency(netIncome)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
