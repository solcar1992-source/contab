import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { formatCurrency, getMonthName } from '../lib/utils'
import { Calculator, Download } from 'lucide-react'
import { Button } from '../components/ui/Button'

export default function TrialBalance() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(0)

  useEffect(() => { loadTrialBalance() }, [selectedMonth])

  const loadTrialBalance = () => {
    const accounts = demoStore.getAccounts()
    const entries = demoStore.getEntries().filter(e => e.status !== 'voided')

    const rows = accounts
      .filter(a => a.is_active)
      .map(acc => {
        const accLines = entries.flatMap(e => e.lines).filter(l => l.account_code === acc.code)
        const debit = accLines.reduce((s, l) => s + (l.debit || 0), 0)
        const credit = accLines.reduce((s, l) => s + (l.credit || 0), 0)
        return { account_code: acc.code, account_name: acc.name, account_type: acc.account_type, debit, credit, balance: debit - credit }
      })
      .filter(r => r.debit !== 0 || r.credit !== 0)

    setData(rows)
    setLoading(false)
  }

  const totalDebit = data.reduce((s, r) => s + r.debit, 0)
  const totalCredit = data.reduce((s, r) => s + r.credit, 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Balance de Comprobación</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Consolidación de todas las cuentas y sus saldos</p>
        </div>
        <div className="flex gap-2">
          <Select value={String(selectedMonth)} onChange={e => setSelectedMonth(Number(e.target.value))} options={[
            { value: '0', label: 'Todo el Año' },
            { value: '1', label: 'Enero' }, { value: '2', label: 'Febrero' }, { value: '3', label: 'Marzo' },
            { value: '4', label: 'Abril' }, { value: '5', label: 'Mayo' }, { value: '6', label: 'Junio' },
            { value: '7', label: 'Julio' }, { value: '8', label: 'Agosto' }, { value: '9', label: 'Septiembre' },
            { value: '10', label: 'Octubre' }, { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' },
          ]} />
          <Button variant="outline"><Download className="w-4 h-4 mr-2" />Exportar</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{selectedMonth === 0 ? 'Balance Anual' : getMonthName(selectedMonth)}</CardTitle>
            <div className={`px-3 py-1.5 rounded-lg text-sm font-medium ${isBalanced ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {isBalanced ? '✓ Cuadrado' : '✗ Descuadrado'}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow className="bg-muted/50">
              <TableHead>Código</TableHead><TableHead>Nombre</TableHead>
              <TableHead className="text-right">Debe</TableHead><TableHead className="text-right">Haber</TableHead><TableHead className="text-right">Saldo</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : data.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground"><Calculator className="w-8 h-8 mx-auto mb-2 opacity-50" />No hay datos</TableCell></TableRow>
              ) : (
                <>
                  {data.map(r => (
                    <TableRow key={r.account_code}>
                      <TableCell className="font-mono text-sm">{r.account_code}</TableCell>
                      <TableCell className="font-medium">{r.account_name}</TableCell>
                      <TableCell className="text-right font-mono">{r.debit ? formatCurrency(r.debit) : '—'}</TableCell>
                      <TableCell className="text-right font-mono">{r.credit ? formatCurrency(r.credit) : '—'}</TableCell>
                      <TableCell className={`text-right font-mono font-bold ${r.balance >= 0 ? 'text-blue-700' : 'text-red-700'}`}>{formatCurrency(r.balance)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell colSpan={2}>TOTALES</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totalDebit)}</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totalCredit)}</TableCell>
                    <TableCell className={`text-right font-mono ${isBalanced ? 'text-green-700' : 'text-red-700'}`}>{formatCurrency(totalDebit - totalCredit)}</TableCell>
                  </TableRow>
                </>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
