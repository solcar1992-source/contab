import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { Plus, Trash2, Edit2, X, Check } from 'lucide-react'

interface Company { id: string; name: string; rif: string; address: string; phone: string; email: string }

const DEMO_COMPANIES: Company[] = [
  { id: '1', name: 'SEOUL FASHION, C.A.', rif: 'J317210972', address: 'Av Urdaneta, Edif 24, Piso PB, Local 1', phone: '+58 212-1234567', email: 'seoul@fashion.com' },
  { id: '2', name: 'DYNAMIC TECNOLOGIA, C.A.', rif: 'J408140322', address: 'Caracas, Venezuela', phone: '+58 212-9876543', email: 'dynamic@tech.com' },
]

export default function Companies() {
  const [companies, setCompanies] = useState<Company[]>(DEMO_COMPANIES)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', rif: '', address: '', phone: '', email: '' })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingId) {
      setCompanies(companies.map(c => c.id === editingId ? { ...c, ...form } : c))
    } else {
      setCompanies([...companies, { ...form, id: String(Date.now()) }])
    }
    setForm({ name: '', rif: '', address: '', phone: '', email: '' })
    setShowForm(false)
    setEditingId(null)
  }

  const startEdit = (c: Company) => { setForm({ name: c.name, rif: c.rif, address: c.address, phone: c.phone, email: c.email }); setEditingId(c.id); setShowForm(true) }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 className="text-xl sm:text-2xl font-bold tracking-tight">Empresas</h1><p className="text-xs sm:text-sm text-muted-foreground">Gestiona las empresas contables</p></div>
        <Button onClick={() => { setShowForm(!showForm); setEditingId(null); setForm({ name: '', rif: '', address: '', phone: '', email: '' }) }}>
          {showForm ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}{showForm ? 'Cancelar' : 'Nueva Empresa'}
        </Button>
      </div>

      {showForm && (
        <Card className="animate-slideIn">
          <CardHeader><CardTitle>{editingId ? 'Editar' : 'Nueva'} Empresa</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Nombre *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              <Input label="RIF *" value={form.rif} onChange={e => setForm({ ...form, rif: e.target.value })} required />
              <Input label="Dirección" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
              <Input label="Teléfono" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              <Input label="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              <div className="flex items-end"><Button type="submit"><Check className="w-4 h-4 mr-2" />{editingId ? 'Actualizar' : 'Crear'}</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead>RIF</TableHead><TableHead>Dirección</TableHead><TableHead>Contacto</TableHead><TableHead className="w-24">Acciones</TableHead></TableRow></TableHeader>
            <TableBody>
              {companies.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell><span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold">{c.rif}</span></TableCell>
                  <TableCell className="text-muted-foreground">{c.address || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{c.phone || c.email || '—'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => startEdit(c)}><Edit2 className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setCompanies(companies.filter(co => co.id !== c.id))}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
