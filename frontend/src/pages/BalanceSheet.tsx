import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { formatCurrency } from '../lib/utils'
import { BarChart3, Download } from 'lucide-react'
import { Button } from '../components/ui/Button'

export default function BalanceSheet() {
  const [loading, setLoading] = useState(true)
  const [assets, setAssets] = useState<any[]>([])
  const [liabilities, setLiabilities] = useState<any[]>([])
  const [equity, setEquity] = useState<any[]>([])

  useEffect(() => { loadReport() }, [])

  const loadReport = () => {
    const accounts = demoStore.getAccounts()
    const entries = demoStore.getEntries().filter(e => e.status !== 'voided')
    const allLines = entries.flatMap(e => e.lines)

    const getBalance = (prefix: string, type: string) => {
      return accounts
        .filter(a => a.code.startsWith(prefix) && a.is_active)
        .map(acc => {
          const accLines = allLines.filter(l => l.account_code === acc.code)
          const debit = accLines.reduce((s, l) => s + (l.debit || 0), 0)
          const credit = accLines.reduce((s, l) => s + (l.credit || 0), 0)
          const balance = type === 'asset' ? debit - credit : credit - debit
          return { code: acc.code, name: acc.name, amount: balance, indent: acc.level > 3 ? 1 : 0 }
        })
        .filter(r => r.amount !== 0)
    }

    setAssets(getBalance('1', 'asset'))
    setLiabilities(getBalance('2', 'liability'))
    setEquity(getBalance('3', 'equity'))
    setLoading(false)
  }

  const totalAssets = assets.reduce((s, a) => s + a.amount, 0)
  const totalLiabilities = liabilities.reduce((s, l) => s + l.amount, 0)
  const totalEquity = equity.reduce((s, e) => s + e.amount, 0)
  const accountingEquation = Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Balance General</h1><p className="text-xs sm:text-sm text-muted-foreground">Estado de Situación Financiera</p></div>
        <Button variant="outline"><Download className="w-4 h-4 mr-2" />Exportar</Button>
      </div>

      <div className={`flex items-center gap-3 p-4 rounded-xl border ${accountingEquation ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        <BarChart3 className={`w-5 h-5 ${accountingEquation ? 'text-green-600' : 'text-red-600'}`} />
        <p className={`text-sm font-medium flex-1 ${accountingEquation ? 'text-green-800' : 'text-red-800'}`}>Ecuación: Activo = Pasivo + Patrimonio</p>
        <span className={`text-sm font-mono font-bold ${accountingEquation ? 'text-green-800' : 'text-red-800'}`}>{formatCurrency(totalAssets)} = {formatCurrency(totalLiabilities + totalEquity)}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-xl"><CardTitle className="text-white">ACTIVO</CardTitle></CardHeader>
          <CardContent className="p-6 space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-2">Activo Corriente</h4>
              {assets.filter(a => a.code.startsWith('1.1')).map(a => (<div key={a.code} className={`flex justify-between py-1 ${a.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{a.name}</span><span className="font-mono text-sm">{formatCurrency(a.amount)}</span></div>))}
            </div>
            <div>
              <h4 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-2">Activo No Corriente</h4>
              {assets.filter(a => a.code.startsWith('1.2')).map(a => (<div key={a.code} className={`flex justify-between py-1 ${a.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{a.name}</span><span className="font-mono text-sm">{formatCurrency(a.amount)}</span></div>))}
            </div>
            <div className="flex justify-between py-3 border-t-2 border-blue-200 font-bold text-blue-900"><span>TOTAL ACTIVO</span><span className="font-mono text-lg">{formatCurrency(totalAssets)}</span></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-t-xl"><CardTitle className="text-white">PASIVO Y PATRIMONIO</CardTitle></CardHeader>
          <CardContent className="p-6 space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-2">Pasivo</h4>
              {liabilities.map(l => (<div key={l.code} className={`flex justify-between py-1 ${l.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{l.name}</span><span className="font-mono text-sm">{formatCurrency(l.amount)}</span></div>))}
              <div className="flex justify-between py-2 border-b border-purple-200 font-medium text-purple-800"><span>Total Pasivo</span><span className="font-mono">{formatCurrency(totalLiabilities)}</span></div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-2">Patrimonio</h4>
              {equity.map(e => (<div key={e.code} className={`flex justify-between py-1 ${e.indent ? 'pl-6' : ''}`}><span className="text-sm text-muted-foreground">{e.name}</span><span className="font-mono text-sm">{formatCurrency(e.amount)}</span></div>))}
              <div className="flex justify-between py-2 border-b border-purple-200 font-medium text-purple-800"><span>Total Patrimonio</span><span className="font-mono">{formatCurrency(totalEquity)}</span></div>
            </div>
            <div className="flex justify-between py-3 border-t-2 border-purple-200 font-bold text-purple-900"><span>TOTAL P+P</span><span className="font-mono text-lg">{formatCurrency(totalLiabilities + totalEquity)}</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
