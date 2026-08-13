import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { formatCurrency, formatDate } from '../lib/utils'
import { Search, Download, Printer, ArrowLeftRight } from 'lucide-react'

export default function Ledger() {
  const [accounts, setAccounts] = useState<{ code: string; name: string }[]>([])
  const [selectedAccount, setSelectedAccount] = useState('')
  const [accountName, setAccountName] = useState('')
  const [ledgerData, setLedgerData] = useState<any[]>([])
  const [dateFrom, setDateFrom] = useState(`${new Date().getFullYear()}-01-01`)
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])
  const [searchAccount, setSearchAccount] = useState('')

  useEffect(() => { setAccounts(demoStore.getAccounts().filter(a => a.is_active)) }, [])

  const generateLedger = () => {
    if (!selectedAccount) return
    const acc = accounts.find(a => a.code === selectedAccount)
    setAccountName(acc?.name || '')
    const entries = demoStore.getEntries().filter(e => e.status !== 'voided')
    const lines = entries.flatMap(e => e.lines)
      .filter(l => l.account_code === selectedAccount)
      .sort((a, b) => a.entry_id.localeCompare(b.entry_id))

    let balance = 0
    const result = lines.map(l => {
      balance += (l.debit || 0) - (l.credit || 0)
      const entry = entries.find(e => e.id === l.entry_id)
      return {
        date: entry?.date || '', voucher: entry?.voucher_number || '', type: entry?.entry_type || '',
        description: l.description || entry?.description || '', debit: l.debit || 0, credit: l.credit || 0, balance,
      }
    })
    setLedgerData(result)
  }

  const filtered = accounts.filter(a => a.code.toLowerCase().includes(searchAccount.toLowerCase()) || a.name.toLowerCase().includes(searchAccount.toLowerCase()))
  const currentBalance = ledgerData.length > 0 ? ledgerData[ledgerData.length - 1].balance : 0
  const totalDebit = ledgerData.reduce((s, l) => s + l.debit, 0)
  const totalCredit = ledgerData.reduce((s, l) => s + l.credit, 0)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Mayor Analítico</h1><p className="text-xs sm:text-sm text-muted-foreground">Historial de movimientos por cuenta — Generación automática</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" />Imprimir</Button>
          <Button variant="outline"><Download className="w-4 h-4 mr-2" />Exportar</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="text" placeholder="Buscar cuenta..." value={searchAccount} onChange={e => setSearchAccount(e.target.value)} className="w-full pl-9 pr-3 h-9 rounded-lg border border-input bg-background text-sm" />
              {searchAccount && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filtered.map(a => (
                    <button key={a.code} onClick={() => { setSelectedAccount(a.code); setSearchAccount(''); }} className="w-full text-left px-3 py-2 hover:bg-muted text-sm flex gap-2">
                      <span className="font-mono text-muted-foreground">{a.code}</span><span className="font-medium">{a.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Input label="Desde" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            <Input label="Hasta" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            <div className="flex items-end"><Button onClick={generateLedger} disabled={!selectedAccount}><ArrowLeftRight className="w-4 h-4 mr-2" />Generar Mayor</Button></div>
          </div>
        </CardContent>
      </Card>

      {selectedAccount && (
        <Card>
          <CardHeader className="bg-gradient-to-r from-slate-700 to-slate-800 text-white rounded-t-xl">
            <div className="flex justify-between items-center">
              <div><CardTitle className="text-white">Libro Mayor Analítico</CardTitle><p className="text-slate-300 text-sm mt-1">Cuenta: <span className="font-mono">{selectedAccount}</span> — {accountName}</p></div>
              <div className="text-right"><p className="text-slate-300 text-xs">Saldo Actual</p><p className={`font-mono text-xl font-bold ${currentBalance >= 0 ? 'text-green-300' : 'text-red-300'}`}>{formatCurrency(currentBalance)}</p></div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {ledgerData.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">No hay movimientos para esta cuenta</div>
            ) : (
              <Table>
                <TableHeader><TableRow className="bg-muted/50">
                  <TableHead>Fecha</TableHead><TableHead>Comprobante</TableHead><TableHead>Tipo</TableHead><TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Debe</TableHead><TableHead className="text-right">Haber</TableHead><TableHead className="text-right">Saldo</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {ledgerData.map((line, i) => (
                    <TableRow key={i}>
                      <TableCell>{formatDate(line.date)}</TableCell><TableCell className="font-mono text-sm">{line.voucher}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{line.type}</TableCell><TableCell>{line.description}</TableCell>
                      <TableCell className="text-right font-mono">{line.debit ? formatCurrency(line.debit) : '—'}</TableCell>
                      <TableCell className="text-right font-mono">{line.credit ? formatCurrency(line.credit) : '—'}</TableCell>
                      <TableCell className={`text-right font-mono font-bold ${line.balance >= 0 ? 'text-blue-700' : 'text-red-700'}`}>{formatCurrency(line.balance)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell colSpan={4}>Totales</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totalDebit)}</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totalCredit)}</TableCell>
                    <TableCell className={`text-right font-mono ${currentBalance >= 0 ? 'text-blue-700' : 'text-red-700'}`}>{formatCurrency(currentBalance)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
