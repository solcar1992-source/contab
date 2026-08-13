import { useState, useEffect } from 'react'
import { demoStore, type JournalEntry as JE } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { Badge } from '../components/ui/Badge'
import { formatCurrency, formatDate, getMonthName } from '../lib/utils'
import { ClipboardList, Plus, Trash2, Save, AlertTriangle, CheckCircle2 } from 'lucide-react'

interface EntryLine {
  account_code: string
  description: string
  debit: number
  credit: number
}

export default function JournalEntry() {
  const [entries, setEntries] = useState<JE[]>([])
  const [_loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [form, setForm] = useState({ date: new Date().toISOString().split('T')[0], description: '', entry_type: 'normal' })
  const [lines, setLines] = useState<EntryLine[]>([
    { account_code: '', description: '', debit: 0, credit: 0 },
    { account_code: '', description: '', debit: 0, credit: 0 },
  ])

  useEffect(() => { loadEntries() }, [selectedMonth])

  const loadEntries = () => {
    setEntries(demoStore.getEntries())
    setLoading(false)
  }

  const addLine = () => setLines([...lines, { account_code: '', description: '', debit: 0, credit: 0 }])
  const removeLine = (i: number) => { if (lines.length > 2) setLines(lines.filter((_, idx) => idx !== i)) }
  const updateLine = (i: number, field: string, value: any) => setLines(lines.map((l, idx) => idx === i ? { ...l, [field]: value } : l))

  const totalDebit = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0)
  const totalCredit = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01

  const handleSave = () => {
    if (!isBalanced || lines.every(l => !l.account_code)) return
    const voucherNumber = `${new Date(form.date).getFullYear()}${String(new Date(form.date).getMonth() + 1).padStart(2, '0')}${String(entries.length + 1).padStart(6, '0')}`
    demoStore.addEntry({
      voucher_number: voucherNumber, date: form.date, description: form.description,
      entry_type: form.entry_type, status: 'posted',
      total_debit: totalDebit, total_credit: totalCredit,
      lines: lines.filter(l => l.account_code).map((l, i) => ({
        id: '', entry_id: '', account_code: l.account_code, description: l.description,
        debit: Number(l.debit) || 0, credit: Number(l.credit) || 0, line_number: i + 1,
      })),
    })
    setForm({ date: new Date().toISOString().split('T')[0], description: '', entry_type: 'normal' })
    setLines([{ account_code: '', description: '', debit: 0, credit: 0 }, { account_code: '', description: '', debit: 0, credit: 0 }])
    setShowForm(false)
    loadEntries()
  }

  const filteredEntries = entries.filter(e => {
    const m = new Date(e.date).getMonth() + 1
    return m === selectedMonth
  })

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Asientos Contables</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Hoja de trabajo — Registro de movimientos</p>
        </div>
        <div className="flex gap-2">
          <Select value={String(selectedMonth)} onChange={e => setSelectedMonth(Number(e.target.value))} options={[
            { value: '1', label: 'Enero' }, { value: '2', label: 'Febrero' }, { value: '3', label: 'Marzo' },
            { value: '4', label: 'Abril' }, { value: '5', label: 'Mayo' }, { value: '6', label: 'Junio' },
            { value: '7', label: 'Julio' }, { value: '8', label: 'Agosto' }, { value: '9', label: 'Septiembre' },
            { value: '10', label: 'Octubre' }, { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' },
          ]} />
          <Button onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4 mr-2" />Nuevo Asiento</Button>
        </div>
      </div>

      <div className={`flex items-center gap-3 p-4 rounded-xl border ${isBalanced ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        {isBalanced ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <AlertTriangle className="w-5 h-5 text-red-600" />}
        <p className={`text-sm font-medium flex-1 ${isBalanced ? 'text-green-800' : 'text-red-800'}`}>
          {isBalanced ? 'Asiento cuadrado (Partida Doble ✓)' : 'Descuadre — Debe = Haber'}
        </p>
        <div className="text-right text-sm">
          <span>Debe: <b className="font-mono">{formatCurrency(totalDebit)}</b></span>
          {' | '}
          <span>Haber: <b className="font-mono">{formatCurrency(totalCredit)}</b></span>
        </div>
      </div>

      {showForm && (
        <Card className="animate-slideIn">
          <CardHeader><CardTitle>Nuevo Asiento Contable</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Fecha *" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              <Input label="Descripción *" placeholder="Descripción" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <Select label="Tipo" value={form.entry_type} onChange={e => setForm({ ...form, entry_type: e.target.value })} options={[
                { value: 'normal', label: 'Normal' }, { value: 'adjustment', label: 'Ajuste' },
                { value: 'closing', label: 'Cierre' }, { value: 'opening', label: 'Apertura' },
              ]} />
            </div>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader><TableRow className="bg-muted/50">
                  <TableHead className="w-32">Cuenta</TableHead><TableHead>Descripción</TableHead>
                  <TableHead className="w-36 text-right">Debe</TableHead><TableHead className="w-36 text-right">Haber</TableHead><TableHead className="w-10"></TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {lines.map((line, i) => (
                    <TableRow key={i}>
                      <TableCell><input type="text" placeholder="1.1.1.01.10" value={line.account_code} onChange={e => updateLine(i, 'account_code', e.target.value)} className="w-full h-8 px-2 text-sm border rounded font-mono" /></TableCell>
                      <TableCell><input type="text" placeholder="Descripción" value={line.description} onChange={e => updateLine(i, 'description', e.target.value)} className="w-full h-8 px-2 text-sm border rounded" /></TableCell>
                      <TableCell><input type="number" step="0.01" min="0" value={line.debit || ''} onChange={e => updateLine(i, 'debit', e.target.value)} className="w-full h-8 px-2 text-sm border rounded text-right font-mono" /></TableCell>
                      <TableCell><input type="number" step="0.01" min="0" value={line.credit || ''} onChange={e => updateLine(i, 'credit', e.target.value)} className="w-full h-8 px-2 text-sm border rounded text-right font-mono" /></TableCell>
                      <TableCell><button onClick={() => removeLine(i)} className="p-1 hover:bg-red-50 rounded text-red-400"><Trash2 className="w-4 h-4" /></button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={addLine}><Plus className="w-4 h-4 mr-2" />Agregar Línea</Button>
              <Button onClick={handleSave} disabled={!isBalanced || !form.description}><Save className="w-4 h-4 mr-2" />Guardar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Asientos de {getMonthName(selectedMonth)} — {filteredEntries.length} registros</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Comprobante</TableHead><TableHead>Fecha</TableHead><TableHead>Descripción</TableHead>
              <TableHead>Tipo</TableHead><TableHead className="text-right">Debe</TableHead><TableHead className="text-right">Haber</TableHead><TableHead>Estado</TableHead>
              <TableHead className="w-20">Acciones</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filteredEntries.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground"><ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-50" />No hay asientos este mes</TableCell></TableRow>
              ) : filteredEntries.map(entry => (
                <TableRow key={entry.id}>
                  <TableCell className="font-mono text-sm">{entry.voucher_number}</TableCell>
                  <TableCell>{formatDate(entry.date)}</TableCell>
                  <TableCell className="font-medium">{entry.description}</TableCell>
                  <TableCell><Badge variant="outline">{entry.entry_type}</Badge></TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(entry.total_debit)}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(entry.total_credit)}</TableCell>
                  <TableCell><Badge variant={entry.status === 'posted' ? 'success' : entry.status === 'voided' ? 'destructive' : 'warning'}>{entry.status === 'posted' ? 'Contabilizado' : entry.status === 'voided' ? 'Anulado' : 'Borrador'}</Badge></TableCell>
                  <TableCell>{entry.status !== 'voided' && <Button variant="ghost" size="sm" onClick={() => { demoStore.voidEntry(entry.id); loadEntries() }}>Anular</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
