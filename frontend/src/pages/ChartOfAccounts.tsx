import { useState, useEffect } from 'react'
import { demoStore, type Account } from '../lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table'
import { Badge } from '../components/ui/Badge'
import { getAccountTypeLabel, getAccountTypeColor } from '../lib/utils'
import { BookOpen, Plus, Trash2, Edit2, X, Check, Search, ChevronRight, ChevronDown } from 'lucide-react'

export default function ChartOfAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [form, setForm] = useState({ code: '', name: '', account_type: 'asset', parent_code: '' })

  useEffect(() => { loadAccounts() }, [])

  const loadAccounts = () => {
    setAccounts(demoStore.getAccounts())
    setLoading(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parentCode = form.parent_code || null
    const level = form.code.split('.').length
    const payload = {
      code: form.code, name: form.name, account_type: form.account_type,
      parent_code: parentCode, level, is_active: true,
    }
    if (editingId) {
      demoStore.updateAccount(editingId, payload)
    } else {
      demoStore.addAccount(payload)
    }
    setForm({ code: '', name: '', account_type: 'asset', parent_code: '' })
    setShowForm(false)
    setEditingId(null)
    loadAccounts()
  }

  const handleDelete = (id: string) => {
    if (!confirm('¿Eliminar esta cuenta?')) return
    demoStore.deleteAccount(id)
    loadAccounts()
  }

  const filtered = accounts.filter(a =>
    a.code.toLowerCase().includes(search.toLowerCase()) ||
    a.name.toLowerCase().includes(search.toLowerCase())
  )

  const buildTree = (parentCode: string | null): Account[] => {
    return filtered.filter(a => a.parent_code === parentCode)
  }

  const toggleExpand = (code: string) => {
    const next = new Set(expanded)
    next.has(code) ? next.delete(code) : next.add(code)
    setExpanded(next)
  }

  const renderAccount = (account: Account, depth: number = 0) => {
    const children = buildTree(account.code)
    const hasChildren = children.length > 0
    const isExpanded = expanded.has(account.code)

    return (
      <TableRow key={account.id}>
        <TableCell>
          <div className="flex items-center" style={{ paddingLeft: `${depth * 24}px` }}>
            {hasChildren ? (
              <button onClick={() => toggleExpand(account.code)} className="p-1 hover:bg-gray-100 rounded">
                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            ) : <div className="w-6" />}
            <span className="ml-1 font-mono text-sm">{account.code}</span>
          </div>
        </TableCell>
        <TableCell className="font-medium">{account.name}</TableCell>
        <TableCell>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getAccountTypeColor(account.account_type)}`}>
            {getAccountTypeLabel(account.account_type)}
          </span>
        </TableCell>
        <TableCell className="text-muted-foreground">{account.level}</TableCell>
        <TableCell>
          <Badge variant={account.is_active ? 'success' : 'secondary'}>
            {account.is_active ? 'Activa' : 'Inactiva'}
          </Badge>
        </TableCell>
        <TableCell>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => { setForm({ code: account.code, name: account.name, account_type: account.account_type, parent_code: account.parent_code || '' }); setEditingId(account.id); setShowForm(true) }}>
              <Edit2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(account.id)}>
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    )
  }

  const renderAccounts = () => {
    const topLevel = buildTree(null)
    const rows: React.ReactElement[] = []
    const renderLevel = (items: Account[], depth: number) => {
      for (const item of items) {
        rows.push(renderAccount(item, depth))
        if (expanded.has(item.code)) {
          renderLevel(buildTree(item.code), depth + 1)
        }
      }
    }
    renderLevel(topLevel, 0)
    return rows
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Plan de Cuentas</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">{accounts.length} cuentas contables</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 pr-3 h-9 rounded-lg border border-input bg-background text-sm" />
          </div>
          <Button onClick={() => { setShowForm(!showForm); setEditingId(null); setForm({ code: '', name: '', account_type: 'asset', parent_code: '' }) }}>
            {showForm ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
            {showForm ? 'Cancelar' : 'Nueva Cuenta'}
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="animate-slideIn">
          <CardHeader><CardTitle>{editingId ? 'Editar Cuenta' : 'Nueva Cuenta'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Input label="Código *" placeholder="1.1.1.01.10" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required />
              <Input label="Nombre *" placeholder="Nombre" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              <Select label="Tipo *" value={form.account_type} onChange={e => setForm({ ...form, account_type: e.target.value })} options={[
                { value: 'asset', label: 'Activo' }, { value: 'liability', label: 'Pasivo' },
                { value: 'equity', label: 'Patrimonio' }, { value: 'revenue', label: 'Ingreso' },
                { value: 'expense', label: 'Gasto' },
              ]} />
              <Input label="Cuenta Padre" placeholder="1.1.1.01" value={form.parent_code} onChange={e => setForm({ ...form, parent_code: e.target.value })} />
              <div className="flex items-end md:col-span-4">
                <Button type="submit"><Check className="w-4 h-4 mr-2" />{editingId ? 'Actualizar' : 'Crear'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead><TableHead>Nombre</TableHead><TableHead>Tipo</TableHead><TableHead>Nivel</TableHead><TableHead>Estado</TableHead><TableHead className="w-24">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground"><BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />No se encontraron cuentas</TableCell></TableRow>
              ) : renderAccounts()}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
