import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { formatCurrency } from '../lib/utils'
import { CheckCircle2, AlertTriangle } from 'lucide-react'

export default function IvaSummary() {
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(0) // 0 = todos
  const [summary, setSummary] = useState({ salesIva16: 0, salesIva8: 0, salesExempt: 0, purchasesIva16: 0, purchasesIva8: 0, purchasesExempt: 0, ivaWithheld: 0 })

  useEffect(() => { loadSummary() }, [selectedMonth])

  const loadSummary = () => {
    const allSales = demoStore.getSales()
    const allPurchases = demoStore.getPurchases()
    const sales = selectedMonth === 0 ? allSales : allSales.filter(s => s.month.startsWith(`2026-${String(selectedMonth).padStart(2, '0')}`))
    const purchases = selectedMonth === 0 ? allPurchases : allPurchases.filter(p => p.month.startsWith(`2026-${String(selectedMonth).padStart(2, '0')}`))
    setSummary({
      salesIva16: sales.reduce((s, v) => s + v.iva_16, 0),
      salesIva8: sales.reduce((s, v) => s + v.iva_8, 0),
      salesExempt: sales.reduce((s, v) => s + v.exempt_amount, 0),
      purchasesIva16: purchases.reduce((s, p) => s + p.iva_16, 0),
      purchasesIva8: purchases.reduce((s, p) => s + ((p as any).iva_8 || 0), 0),
      purchasesExempt: purchases.reduce((s, p) => s + p.exempt_amount, 0),
      ivaWithheld: purchases.reduce((s, p) => s + p.iva_withheld, 0),
    })
    setLoading(false)
  }

  const totalDebitFiscal = summary.salesIva16 + summary.salesIva8
  const totalCreditFiscal = summary.purchasesIva16 + summary.purchasesIva8 + summary.ivaWithheld
  const cuotaTributaria = totalDebitFiscal - totalCreditFiscal

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Resumen de IVA</h1><p className="text-xs sm:text-sm text-muted-foreground">Determinación del IVA del período</p></div>
        <Select value={String(selectedMonth)} onChange={e => setSelectedMonth(Number(e.target.value))} options={[
          { value: '0', label: 'Todos los Meses' },
          { value: '1', label: 'Enero' }, { value: '2', label: 'Febrero' }, { value: '3', label: 'Marzo' },
          { value: '4', label: 'Abril' }, { value: '5', label: 'Mayo' }, { value: '6', label: 'Junio' },
          { value: '7', label: 'Julio' }, { value: '8', label: 'Agosto' }, { value: '9', label: 'Septiembre' },
          { value: '10', label: 'Octubre' }, { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' },
        ]} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white rounded-t-xl"><CardTitle className="text-white">Débitos Fiscales (Ventas)</CardTitle></CardHeader>
          <CardContent className="p-6 space-y-3">
            <div className="flex justify-between py-1"><span className="text-sm text-muted-foreground">Ventas gravadas 16%</span><div className="text-right"><div className="text-xs text-muted-foreground">Base: {formatCurrency(summary.salesIva16 / 0.16 || 0)}</div><div className="font-mono font-bold">{formatCurrency(summary.salesIva16)}</div></div></div>
            <div className="flex justify-between py-1"><span className="text-sm text-muted-foreground">Ventas gravadas 8%</span><div className="text-right"><div className="text-xs text-muted-foreground">Base: {formatCurrency(summary.salesIva8 / 0.08 || 0)}</div><div className="font-mono font-bold">{formatCurrency(summary.salesIva8)}</div></div></div>
            <div className="flex justify-between py-1"><span className="text-sm text-muted-foreground">Ventas exentas</span><span className="font-mono">{formatCurrency(summary.salesExempt)}</span></div>
            <div className="flex justify-between py-2 border-t border-green-200 font-bold text-green-800"><span>Total Débitos Fiscales</span><span className="font-mono">{formatCurrency(totalDebitFiscal)}</span></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-xl"><CardTitle className="text-white">Créditos Fiscales (Compras)</CardTitle></CardHeader>
          <CardContent className="p-6 space-y-3">
            <div className="flex justify-between py-1"><span className="text-sm text-muted-foreground">Compras gravadas 16%</span><span className="font-mono font-bold">{formatCurrency(summary.purchasesIva16)}</span></div>
            <div className="flex justify-between py-1"><span className="text-sm text-muted-foreground">Compras gravadas 8%</span><span className="font-mono font-bold">{formatCurrency(summary.purchasesIva8)}</span></div>
            <div className="flex justify-between py-1"><span className="text-sm text-muted-foreground">IVA Retenido</span><span className="font-mono">{formatCurrency(summary.ivaWithheld)}</span></div>
            <div className="flex justify-between py-2 border-t border-blue-200 font-bold text-blue-800"><span>Total Créditos Fiscales</span><span className="font-mono">{formatCurrency(totalCreditFiscal)}</span></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-t-xl"><CardTitle className="text-white">Autoliquidación</CardTitle></CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex justify-between py-1"><span>Total Débitos Fiscales</span><span className="font-mono font-bold">{formatCurrency(totalDebitFiscal)}</span></div>
          <div className="flex justify-between py-1"><span>(-) Total Créditos Fiscales</span><span className="font-mono font-bold">({formatCurrency(totalCreditFiscal)})</span></div>
          <div className={`flex justify-between py-3 border-t-2 ${cuotaTributaria >= 0 ? 'border-red-300' : 'border-green-300'}`}>
            <span className="font-bold text-lg">{cuotaTributaria >= 0 ? 'CUOTA A PAGAR' : 'EXCEDENTE A FAVOR'}</span>
            <span className={`font-mono font-bold text-2xl ${cuotaTributaria >= 0 ? 'text-red-700' : 'text-green-700'}`}>{formatCurrency(Math.abs(cuotaTributaria))}</span>
          </div>
          <div className={`flex items-center gap-3 p-3 rounded-lg ${cuotaTributaria >= 0 ? 'bg-red-50' : 'bg-green-50'}`}>
            {cuotaTributaria >= 0 ? <AlertTriangle className="w-5 h-5 text-red-600" /> : <CheckCircle2 className="w-5 h-5 text-green-600" />}
            <span className={`text-sm font-medium ${cuotaTributaria >= 0 ? 'text-red-800' : 'text-green-800'}`}>
              {cuotaTributaria >= 0 ? `Debe declarar ${formatCurrency(cuotaTributaria)} al SENIAT` : `Crédito a favor: ${formatCurrency(Math.abs(cuotaTributaria))}`}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
