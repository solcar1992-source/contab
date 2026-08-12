import { demoAccounts, demoEntries, demoSales, demoPurchases } from './demoData'

// =============================================
// Demo Store - Multi-tenant with company filter
// =============================================

export interface Company {
  id: string; name: string; rif: string; address: string; phone: string; email: string
}

export interface Account {
  id: string; code: string; name: string; account_type: string
  parent_code: string | null; is_active: boolean; level: number; company_id: string
}

export interface EntryLine {
  id: string; entry_id: string; account_code: string; description: string
  debit: number; credit: number; line_number: number
}

export interface JournalEntry {
  id: string; voucher_number: string; date: string; description: string
  entry_type: string; status: string; total_debit: number; total_credit: number
  lines: EntryLine[]; company_id: string
}

export interface Sale {
  id: string; invoice_number: string; control_number: string; date: string
  customer_rif: string; customer_name: string; total_with_iva: number
  exempt_amount: number; base_16: number; iva_16: number; base_8: number
  iva_8: number; iva_withheld: number; month: string; company_id: string
}

export interface Purchase {
  id: string; invoice_number: string; control_number: string; date: string
  supplier_rif: string; supplier_name: string; total_with_iva: number
  exempt_amount: number; base_16: number; iva_16: number; iva_withheld: number
  islr_withheld: number; month: string; company_id: string
}

const DEMO_COMPANIES: Company[] = [
  { id: 'comp-1', name: 'SEOUL FASHION, C.A.', rif: 'J317210972', address: 'Av Urdaneta, Edif 24, PB, Local 1', phone: '+58 212-1234567', email: 'seoul@fashion.com' },
  { id: 'comp-2', name: 'DYNAMIC TECNOLOGIA, C.A.', rif: 'J408140322', address: 'Caracas, Venezuela', phone: '+58 212-9876543', email: 'dynamic@tech.com' },
]

const DATA_VERSION = 3 // Increment to force data refresh

class DemoStore {
  private companies: Company[] = DEMO_COMPANIES
  private selectedCompanyId: string = 'comp-1'
  private accounts: Account[] = []
  private entries: JournalEntry[] = []
  private sales: Sale[] = []
  private purchases: Purchase[] = []
  private listeners: Set<() => void> = new Set()

  constructor() {
    this.load()
  }

  private load() {
    const stored = localStorage.getItem('admicont_data')
    if (stored) {
      try {
        const data = JSON.parse(stored)
        // Force reinitialize if version mismatch or missing company_id
        if (data._version === DATA_VERSION && data.accounts && data.accounts.length > 0 && data.accounts[0].company_id) {
          this.companies = data.companies || DEMO_COMPANIES
          this.selectedCompanyId = data.selectedCompanyId || 'comp-1'
          this.accounts = data.accounts || []
          this.entries = data.entries || []
          this.sales = data.sales || []
          this.purchases = data.purchases || []
          return
        }
      } catch {}
    }
    // Initialize with demo data — all data belongs to comp-1
    this.accounts = demoAccounts.map((a, i) => ({ ...a, id: `acc-${i}`, company_id: 'comp-1' }))
    this.entries = demoEntries.map((e, i) => ({
      ...e, id: `entry-${i}`, status: 'posted', company_id: 'comp-1',
      lines: e.lines.map((l, j) => ({ ...l, id: `line-${i}-${j}`, entry_id: `entry-${i}`, line_number: j + 1 })),
    }))
    this.sales = demoSales.map((s, i) => ({ ...s, id: `sale-${i}`, company_id: 'comp-1' }))
    this.purchases = demoPurchases.map((p, i) => ({ ...p, id: `purchase-${i}`, company_id: 'comp-1' }))
    this.save()
  }

  private save() {
    localStorage.setItem('admicont_data', JSON.stringify({
      _version: DATA_VERSION,
      companies: this.companies,
      selectedCompanyId: this.selectedCompanyId,
      accounts: this.accounts,
      entries: this.entries,
      sales: this.sales,
      purchases: this.purchases,
    }))
    this.listeners.forEach(fn => fn())
  }

  subscribe(fn: () => void) { this.listeners.add(fn); return () => this.listeners.delete(fn) }

  // Company
  getCompanies() { return [...this.companies] }
  getSelectedCompanyId() { return this.selectedCompanyId }
  setSelectedCompany(id: string) { this.selectedCompanyId = id; this.save() }
  getSelectedCompany() { return this.companies.find(c => c.id === this.selectedCompanyId) }

  addCompany(c: Omit<Company, 'id'>) { const nc = { ...c, id: `comp-${Date.now()}` }; this.companies.push(nc); this.save(); return nc }
  updateCompany(id: string, data: Partial<Company>) { const i = this.companies.findIndex(c => c.id === id); if (i >= 0) { this.companies[i] = { ...this.companies[i], ...data }; this.save() } }
  deleteCompany(id: string) { this.companies = this.companies.filter(c => c.id !== id); if (this.selectedCompanyId === id) this.selectedCompanyId = this.companies[0]?.id || ''; this.save() }

  // Filtered by company
  getAccounts() { return this.accounts.filter(a => a.company_id === this.selectedCompanyId) }
  getEntries() { return this.entries.filter(e => e.company_id === this.selectedCompanyId) }
  getSales() { return this.sales.filter(s => s.company_id === this.selectedCompanyId) }
  getPurchases() { return this.purchases.filter(p => p.company_id === this.selectedCompanyId) }

  // All accounts (for lookups across all companies if needed)
  getAllAccounts() { return [...this.accounts] }

  // CRUD
  addAccount(a: Omit<Account, 'id' | 'company_id'>) { const na = { ...a, id: `acc-${Date.now()}`, company_id: this.selectedCompanyId }; this.accounts.push(na); this.save(); return na }
  updateAccount(id: string, data: Partial<Account>) { const i = this.accounts.findIndex(a => a.id === id); if (i >= 0) { this.accounts[i] = { ...this.accounts[i], ...data }; this.save() } }
  deleteAccount(id: string) { this.accounts = this.accounts.filter(a => a.id !== id); this.save() }

  addEntry(e: Omit<JournalEntry, 'id' | 'company_id'>) { const ne = { ...e, id: `entry-${Date.now()}`, company_id: this.selectedCompanyId }; this.entries.push(ne); this.save(); return ne }
  voidEntry(id: string) { const i = this.entries.findIndex(e => e.id === id); if (i >= 0) { this.entries[i] = { ...this.entries[i], status: 'voided' }; this.save() } }

  addSale(s: Omit<Sale, 'id' | 'company_id'>) { const ns = { ...s, id: `sale-${Date.now()}`, company_id: this.selectedCompanyId }; this.sales.push(ns); this.save(); return ns }
  deleteSale(id: string) { this.sales = this.sales.filter(s => s.id !== id); this.save() }

  addPurchase(p: Omit<Purchase, 'id' | 'company_id'>) { const np = { ...p, id: `purchase-${Date.now()}`, company_id: this.selectedCompanyId }; this.purchases.push(np); this.save(); return np }
  deletePurchase(id: string) { this.purchases = this.purchases.filter(p => p.id !== id); this.save() }

  resetToDemo() { localStorage.removeItem('admicont_data'); this.load() }
}

export const demoStore = new DemoStore()
