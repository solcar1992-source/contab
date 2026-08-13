import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { formatCurrency } from '../lib/utils'
import { AlertTriangle, CheckCircle2, XCircle, Shield } from 'lucide-react'

interface Validation { id: string; name: string; description: string; status: 'pass' | 'fail' | 'warning'; details: string }

export default function Validations() {
  const [validations, setValidations] = useState<Validation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { runValidations() }, [])

  const runValidations = () => {
    const results: Validation[] = []
    const entries = demoStore.getEntries().filter(e => e.status !== 'voided')

    // 1. Partida doble
    const unbalanced = entries.filter(e => Math.abs(e.total_debit - e.total_credit) > 0.01)
    results.push({
      id: 'partida-doble', name: 'Partida Doble (Debe = Haber)', description: 'Todos los asientos deben estar cuadrados',
      status: unbalanced.length === 0 ? 'pass' : 'fail',
      details: unbalanced.length === 0 ? `✓ ${entries.length} asientos cuadrados` : `✗ ${unbalanced.length} asiento(s) descuadrado(s)`,
    })

    // 2. Saldos negativos en caja/bancos
    const accounts = demoStore.getAccounts()
    const allLines = entries.flatMap(e => e.lines)
    const cashAccounts = accounts.filter(a => a.code.startsWith('1.1.1') && a.is_active)
    const negAccounts = cashAccounts.filter(acc => {
      const accLines = allLines.filter(l => l.account_code === acc.code)
      return accLines.reduce((s, l) => s + (l.debit || 0) - (l.credit || 0), 0) < 0
    })
    results.push({
      id: 'saldos-neg', name: 'Saldos Negativos Caja/Bancos', description: 'Cuentas de caja y bancos no deberían ser negativas',
      status: negAccounts.length === 0 ? 'pass' : 'fail',
      details: negAccounts.length === 0 ? '✓ Todos los saldos positivos' : `✗ ${negAccounts.map(a => a.name).join(', ')}`,
    })

    // 3. Ecuación contable
    const getBalance = (prefix: string, type: string) => {
      return accounts.filter(a => a.code.startsWith(prefix)).flatMap(acc => {
        const accLines = allLines.filter(l => l.account_code === acc.code)
        return [accLines.reduce((s, l) => type === 'asset' ? s + (l.debit || 0) - (l.credit || 0) : s + (l.credit || 0) - (l.debit || 0), 0)]
      }).reduce((s, v) => s + v, 0)
    }
    const assets = getBalance('1', 'asset')
    const liabilities = getBalance('2', 'liability')
    const equity = getBalance('3', 'equity')
    const eqDiff = Math.abs(assets - (liabilities + equity))
    results.push({
      id: 'ecuacion', name: 'Ecuación Contable (A = P + P)', description: 'Activo = Pasivo + Patrimonio',
      status: eqDiff < 1 ? 'pass' : 'fail',
      details: eqDiff < 1 ? `✓ ${formatCurrency(assets)} = ${formatCurrency(liabilities + equity)}` : `✗ Diferencia de ${formatCurrency(eqDiff)}`,
    })

    // 4. Plan de cuentas integrity
    const allAccounts = demoStore.getAccounts()
    const orphans = allAccounts.filter(a => a.parent_code && !allAccounts.find(p => p.code === a.parent_code))
    results.push({
      id: 'plan', name: 'Integridad Plan de Cuentas', description: 'Cuentas padre deben existir',
      status: orphans.length === 0 ? 'pass' : 'warning',
      details: orphans.length === 0 ? `✓ ${allAccounts.length} cuentas íntegras` : `⚠ ${orphans.length} cuenta(s) huérfana(s)`,
    })

    // 5. Asientos voided
    const voided = demoStore.getEntries().filter(e => e.status === 'voided')
    results.push({
      id: 'anulados', name: 'Asientos Anulados', description: 'No deben afectar balances',
      status: voided.length === 0 ? 'pass' : 'warning',
      details: voided.length === 0 ? '✓ Sin asientos anulados' : `⚠ ${voided.length} anulado(s)`,
    })

    setValidations(results)
    setLoading(false)
  }

  const passed = validations.filter(v => v.status === 'pass').length
  const failed = validations.filter(v => v.status === 'fail').length
  const warnings = validations.filter(v => v.status === 'warning').length

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Validaciones del Sistema</h1><p className="text-xs sm:text-sm text-muted-foreground">Verificación automática de integridad contable</p></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-green-200 bg-green-50"><CardContent className="p-6 flex items-center gap-4"><CheckCircle2 className="w-10 h-10 text-green-600" /><div><p className="text-3xl font-bold text-green-700">{passed}</p><p className="text-sm text-green-600">Pasaron</p></div></CardContent></Card>
        <Card className="border-red-200 bg-red-50"><CardContent className="p-6 flex items-center gap-4"><XCircle className="w-10 h-10 text-red-600" /><div><p className="text-3xl font-bold text-red-700">{failed}</p><p className="text-sm text-red-600">Fallaron</p></div></CardContent></Card>
        <Card className="border-yellow-200 bg-yellow-50"><CardContent className="p-6 flex items-center gap-4"><AlertTriangle className="w-10 h-10 text-yellow-600" /><div><p className="text-3xl font-bold text-yellow-700">{warnings}</p><p className="text-sm text-yellow-600">Advertencias</p></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><div className="flex items-center gap-2"><Shield className="w-5 h-5 text-primary" /><CardTitle>Resultados</CardTitle></div></CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="py-12 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" /></div>
          ) : validations.map(v => (
            <div key={v.id} className={`flex items-start gap-4 p-4 rounded-lg border ${v.status === 'pass' ? 'bg-green-50 border-green-200' : v.status === 'fail' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
              {v.status === 'pass' ? <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" /> : v.status === 'fail' ? <XCircle className="w-5 h-5 text-red-600 mt-0.5" /> : <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />}
              <div className="flex-1"><h3 className="font-medium">{v.name}</h3><p className="text-sm text-muted-foreground">{v.description}</p><p className={`text-sm mt-1 font-medium ${v.status === 'pass' ? 'text-green-700' : v.status === 'fail' ? 'text-red-700' : 'text-yellow-700'}`}>{v.details}</p></div>
              <Badge variant={v.status === 'pass' ? 'success' : v.status === 'fail' ? 'destructive' : 'warning'}>{v.status === 'pass' ? 'OK' : v.status === 'fail' ? 'ERROR' : 'AVISO'}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
