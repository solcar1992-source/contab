import { useState, useEffect } from 'react'
import { demoStore, type Purchase } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { formatCurrency, formatDate } from '../lib/utils'
import { ShoppingCart, Plus, Trash2, Download } from 'lucide-react'

export default function PurchasesBook() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(0)
  const [form, setForm] = useState({ invoice_number: '', control_number: '', date: new Date().toISOString().split('T')[0], supplier_rif: '', supplier_name: '', total_with_iva: 0, exempt_amount: 0, base_16: 0, iva_16: 0, iva_withheld: 0, islr_withheld: 0 })

  useEffect(() => { loadPurchases() }, [selectedMonth])

  const loadPurchases = () => {
    const all = demoStore.getPurchases()
    setPurchases(selectedMonth === 0 ? all : all.filter(p => p.month.startsWith(`2026-${String(selectedMonth).padStart(2, '0')}`)))
    setLoading(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const monthStr = `${new Date(form.date).getFullYear()}-${String(new Date(form.date).getMonth() + 1).padStart(2, '0')}`
    demoStore.addPurchase({ ...form, month: monthStr })
    setForm({ invoice_number: '', control_number: '', date: new Date().toISOString().split('T')[0], supplier_rif: '', supplier_name: '', total_with_iva: 0, exempt_amount: 0, base_16: 0, iva_16: 0, iva_withheld: 0, islr_withheld: 0 })
    setShowForm(false)
    loadPurchases()
  }

  const totals = purchases.reduce((acc, p) => ({
    total_with_iva: acc.total_with_iva + p.total_with_iva, exempt: acc.exempt + p.exempt_amount,
    base_16: acc.base_16 + p.base_16, iva_16: acc.iva_16 + p.iva_16, iva_withheld: acc.iva_withheld + p.iva_withheld,
  }), { total_with_iva: 0, exempt: 0, base_16: 0, iva_16: 0, iva_withheld: 0 })

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Libro de Compras</h1><p className="text-xs sm:text-sm text-muted-foreground">Registro fiscal de compras con IVA</p></div>
        <div className="flex gap-2">
          <Select value={String(selectedMonth)} onChange={e => setSelectedMonth(Number(e.target.value))} options={[
            { value: '0', label: 'Todos' },
            { value: '1', label: 'Enero' }, { value: '2', label: 'Febrero' }, { value: '3', label: 'Marzo' },
            { value: '4', label: 'Abril' }, { value: '5', label: 'Mayo' }, { value: '6', label: 'Junio' },
            { value: '7', label: 'Julio' }, { value: '8', label: 'Agosto' }, { value: '9', label: 'Septiembre' },
            { value: '10', label: 'Octubre' }, { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' },
          ]} />
          <Button variant="outline"><Download className="w-4 h-4 mr-2" />Exportar</Button>
          <Button onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4 mr-2" />Nueva Compra</Button>
        </div>
      </div>

      {showForm && (
        <Card className="animate-slideIn">
          <CardHeader><CardTitle>Registrar Compra</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input label="N° Factura *" value={form.invoice_number} onChange={e => setForm({ ...form, invoice_number: e.target.value })} required />
              <Input label="Fecha *" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
              <Input label="RIF Proveedor" value={form.supplier_rif} onChange={e => setForm({ ...form, supplier_rif: e.target.value })} />
              <Input label="Nombre Proveedor" value={form.supplier_name} onChange={e => setForm({ ...form, supplier_name: e.target.value })} />
              <Input label="Total c/IVA" type="number" step="0.01" value={form.total_with_iva || ''} onChange={e => setForm({ ...form, total_with_iva: Number(e.target.value) })} />
              <Input label="Base 16%" type="number" step="0.01" value={form.base_16 || ''} onChange={e => setForm({ ...form, base_16: Number(e.target.value) })} />
              <Input label="IVA 16%" type="number" step="0.01" value={form.iva_16 || ''} onChange={e => setForm({ ...form, iva_16: Number(e.target.value) })} />
              <Input label="IVA Retenido" type="number" step="0.01" value={form.iva_withheld || ''} onChange={e => setForm({ ...form, iva_withheld: Number(e.target.value) })} />
              <div className="flex items-end md:col-span-4"><Button type="submit">Guardar</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow className="bg-muted/50">
              <TableHead>N° Factura</TableHead><TableHead>Fecha</TableHead><TableHead>Proveedor</TableHead>
              <TableHead className="text-right">Total c/IVA</TableHead><TableHead className="text-right">Base 16%</TableHead><TableHead className="text-right">IVA 16%</TableHead>
              <TableHead className="text-right">IVA Ret.</TableHead><TableHead className="w-10"></TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : purchases.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground"><ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-50" />No hay compras este mes</TableCell></TableRow>
              ) : (
                <>
                  {purchases.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono">{p.invoice_number}</TableCell><TableCell>{formatDate(p.date)}</TableCell><TableCell>{p.supplier_name}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(p.total_with_iva)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(p.base_16)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(p.iva_16)}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(p.iva_withheld)}</TableCell>
                      <TableCell><Button variant="ghost" size="icon" onClick={() => { demoStore.deletePurchase(p.id); loadPurchases() }}><Trash2 className="w-4 h-4 text-destructive" /></Button></TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell colSpan={3}>TOTALES</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totals.total_with_iva)}</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totals.base_16)}</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totals.iva_16)}</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(totals.iva_withheld)}</TableCell><TableCell></TableCell>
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
