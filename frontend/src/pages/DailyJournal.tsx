import { useState, useEffect } from 'react'
import { demoStore } from '../lib/store'
import { Card, CardContent, CardHeader } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { Badge } from '../components/ui/Badge'
import { formatCurrency, formatDate } from '../lib/utils'
import { FileText, Download, Filter } from 'lucide-react'
import { Button } from '../components/ui/Button'

export default function DailyJournal() {
  const [entries, setEntries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [showOnlyWithMovement, setShowOnlyWithMovement] = useState(false)

  useEffect(() => { loadJournal() }, [selectedMonth])

  const loadJournal = () => {
    const all = demoStore.getEntries().filter(e => e.status !== 'voided')
    const filtered = all.filter(e => new Date(e.date).getMonth() + 1 === selectedMonth)
    setEntries(filtered)
    setLoading(false)
  }

  const displayed = showOnlyWithMovement ? entries.filter(e => e.lines.some((l: any) => l.debit > 0 || l.credit > 0)) : entries

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Libro Diario Resumido</h1><p className="text-xs sm:text-sm text-muted-foreground">Registro cronológico de asientos</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowOnlyWithMovement(!showOnlyWithMovement)}><Filter className="w-4 h-4 mr-2" />{showOnlyWithMovement ? 'Ver Todos' : 'Con Movimiento'}</Button>
          <Select value={String(selectedMonth)} onChange={e => setSelectedMonth(Number(e.target.value))} options={[
            { value: '1', label: 'Enero' }, { value: '2', label: 'Febrero' }, { value: '3', label: 'Marzo' },
            { value: '4', label: 'Abril' }, { value: '5', label: 'Mayo' }, { value: '6', label: 'Junio' },
            { value: '7', label: 'Julio' }, { value: '8', label: 'Agosto' }, { value: '9', label: 'Septiembre' },
            { value: '10', label: 'Octubre' }, { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' },
          ]} />
          <Button variant="outline"><Download className="w-4 h-4 mr-2" />Exportar</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
      ) : displayed.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground"><FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />No hay asientos</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {displayed.map(entry => (
            <Card key={entry.id} className="overflow-hidden">
              <CardHeader className="bg-muted/30 py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm bg-primary/10 text-primary px-2 py-1 rounded">{entry.voucher_number}</span>
                    <span className="text-sm text-muted-foreground">{formatDate(entry.date)}</span>
                    <Badge variant="outline">{entry.entry_type}</Badge>
                  </div>
                  <span className="text-sm font-medium">{entry.description}</span>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="bg-muted/20">
                    <TableHead className="w-40">Cuenta</TableHead><TableHead>Descripción</TableHead>
                    <TableHead className="w-40 text-right">Debe</TableHead><TableHead className="w-40 text-right">Haber</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {entry.lines.filter((l: any) => l.debit > 0 || l.credit > 0).map((line: any, i: number) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-sm">{line.account_code}</TableCell>
                        <TableCell>{line.description || '—'}</TableCell>
                        <TableCell className="text-right font-mono">{line.debit ? formatCurrency(line.debit) : '—'}</TableCell>
                        <TableCell className="text-right font-mono">{line.credit ? formatCurrency(line.credit) : '—'}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-muted/20 font-medium">
                      <TableCell colSpan={2} className="text-right">Total:</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(entry.total_debit)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(entry.total_credit)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
