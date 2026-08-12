import { supabase, isSupabaseConfigured } from './supabase'
import { demoAccounts, demoEntries, demoSales, demoPurchases } from './demoData'

// =============================================
// Hybrid Store - Supabase or Local
// =============================================

export interface Company { id: string; name: string; rif: string; address: string; phone: string; email: string }
export interface Account { id: string; code: string; name: string; account_type: string; parent_code: string | null; is_active: boolean; level: number; company_id: string }
export interface EntryLine { id: string; entry_id: string; account_code: string; description: string; debit: number; credit: number; line_number: number }
export interface JournalEntry { id: string; voucher_number: string; date: string; description: string; entry_type: string; status: string; total_debit: number; total_credit: number; lines: EntryLine[]; company_id: string }
export interface Sale { id: string; invoice_number: string; control_number: string; date: string; customer_rif: string; customer_name: string; total_with_iva: number; exempt_amount: number; base_16: number; iva_16: number; base_8: number; iva_8: number; iva_withheld: number; month: string; company_id: string }
export interface Purchase { id: string; invoice_number: string; control_number: string; date: string; supplier_rif: string; supplier_name: string; total_with_iva: number; exempt_amount: number; base_16: number; iva_16: number; iva_withheld: number; islr_withheld: number; month: string; company_id: string }

class Store {
  private companies: Company[] = []
  private selectedCompanyId: string = ''
  private accounts: Account[] = []
  private entries: JournalEntry[] = []
  private sales: Sale[] = []
  private purchases: Purchase[] = []
  private loaded = false

  async init() {
    if (this.loaded) return
    if (isSupabaseConfigured) {
      await this.loadFromSupabase()
    } else {
      this.loadFromLocal()
    }
    this.loaded = true
  }

  private async loadFromSupabase() {
    const [companiesRes, accountsRes, entriesRes, linesRes, salesRes, purchasesRes] = await Promise.all([
      supabase!.from('companies').select('*'),
      supabase!.from('chart_of_accounts').select('*').order('code'),
      supabase!.from('journal_entries').select('*').order('date'),
      supabase!.from('journal_entry_lines').select('*'),
      supabase!.from('sales_invoices').select('*').order('date'),
      supabase!.from('purchase_invoices').select('*').order('date'),
    ])

    this.companies = (companiesRes.data || []) as Company[]
    this.accounts = (accountsRes.data || []) as Account[]

    const rawEntries = (entriesRes.data || []) as any[]
    const allLines = (linesRes.data || []) as EntryLine[]
    this.entries = rawEntries.map(e => ({
      ...e,
      lines: allLines.filter(l => l.entry_id === e.id).sort((a, b) => a.line_number - b.line_number),
    }))

    this.sales = (salesRes.data || []) as Sale[]
    this.purchases = (purchasesRes.data || []) as Purchase[]
    this.selectedCompanyId = this.companies[0]?.id || ''
  }

  private loadFromLocal() {
    const stored = localStorage.getItem('admicont_data')
    if (stored) {
      try {
        const data = JSON.parse(stored)
        if (data._version >= 3 && data.accounts?.[0]?.company_id) {
          this.companies = data.companies || []
          this.selectedCompanyId = data.selectedCompanyId || 'comp-1'
          this.accounts = data.accounts || []
          this.entries = data.entries || []
          this.sales = data.sales || []
          this.purchases = data.purchases || []
          return
        }
      } catch {}
    }
    // Init with demo data
    this.companies = [
      { id: 'comp-1', name: 'SEOUL FASHION, C.A.', rif: 'J317210972', address: 'Av Urdaneta, Edif 24, PB, Local 1', phone: '+58 212-1234567', email: 'seoul@fashion.com' },
      { id: 'comp-2', name: 'DYNAMIC TECNOLOGIA, C.A.', rif: 'J408140322', address: 'Caracas, Venezuela', phone: '+58 212-9876543', email: 'dynamic@tech.com' },
    ]
    this.selectedCompanyId = 'comp-1'
    this.accounts = demoAccounts.map((a, i) => ({ ...a, id: `acc-${i}`, company_id: 'comp-1' }))
    this.entries = demoEntries.map((e, i) => ({
      ...e, id: `entry-${i}`, status: 'posted', company_id: 'comp-1',
      lines: e.lines.map((l, j) => ({ ...l, id: `line-${i}-${j}`, entry_id: `entry-${i}`, line_number: j + 1 })),
    }))
    this.sales = demoSales.map((s, i) => ({ ...s, id: `sale-${i}`, company_id: 'comp-1' }))
    this.purchases = demoPurchases.map((p, i) => ({ ...p, id: `purchase-${i}`, company_id: 'comp-1' }))
    this.saveLocal()
  }

  private saveLocal() {
    localStorage.setItem('admicont_data', JSON.stringify({
      _version: 3, companies: this.companies, selectedCompanyId: this.selectedCompanyId,
      accounts: this.accounts, entries: this.entries, sales: this.sales, purchases: this.purchases,
    }))
  }

  // Company
  getCompanies() { return this.companies }
  getSelectedCompanyId() { return this.selectedCompanyId }
  getSelectedCompany() { return this.companies.find(c => c.id === this.selectedCompanyId) }
  setSelectedCompany(id: string) { this.selectedCompanyId = id; if (!isSupabaseConfigured) this.saveLocal() }

  // Filtered data
  getAccounts() { return this.accounts.filter(a => a.company_id === this.selectedCompanyId) }
  getEntries() { return this.entries.filter(e => e.company_id === this.selectedCompanyId) }
  getSales() { return this.sales.filter(s => s.company_id === this.selectedCompanyId) }
  getPurchases() { return this.purchases.filter(p => p.company_id === this.selectedCompanyId) }

  // CRUD - Accounts
  addAccount(a: Omit<Account, 'id' | 'company_id'>) {
    const na = { ...a, id: `acc-${Date.now()}`, company_id: this.selectedCompanyId }
    this.accounts.push(na); if (!isSupabaseConfigured) this.saveLocal(); return na
  }
  updateAccount(id: string, data: Partial<Account>) {
    const i = this.accounts.findIndex(a => a.id === id)
    if (i >= 0) { this.accounts[i] = { ...this.accounts[i], ...data }; if (!isSupabaseConfigured) this.saveLocal() }
  }
  deleteAccount(id: string) {
    this.accounts = this.accounts.filter(a => a.id !== id); if (!isSupabaseConfigured) this.saveLocal()
  }

  // CRUD - Entries
  addEntry(e: Omit<JournalEntry, 'id' | 'company_id'>) {
    const ne = { ...e, id: `entry-${Date.now()}`, company_id: this.selectedCompanyId }
    this.entries.push(ne); if (!isSupabaseConfigured) this.saveLocal(); return ne
  }
  voidEntry(id: string) {
    const i = this.entries.findIndex(e => e.id === id)
    if (i >= 0) { this.entries[i] = { ...this.entries[i], status: 'voided' }; if (!isSupabaseConfigured) this.saveLocal() }
  }

  // CRUD - Sales
  addSale(s: Omit<Sale, 'id' | 'company_id'>) {
    const ns = { ...s, id: `sale-${Date.now()}`, company_id: this.selectedCompanyId }
    this.sales.push(ns); if (!isSupabaseConfigured) this.saveLocal(); return ns
  }
  deleteSale(id: string) {
    this.sales = this.sales.filter(s => s.id !== id); if (!isSupabaseConfigured) this.saveLocal()
  }

  // CRUD - Purchases
  addPurchase(p: Omit<Purchase, 'id' | 'company_id'>) {
    const np = { ...p, id: `purchase-${Date.now()}`, company_id: this.selectedCompanyId }
    this.purchases.push(np); if (!isSupabaseConfigured) this.saveLocal(); return np
  }
  deletePurchase(id: string) {
    this.purchases = this.purchases.filter(p => p.id !== id); if (!isSupabaseConfigured) this.saveLocal()
  }
}

export const demoStore = new Store()
