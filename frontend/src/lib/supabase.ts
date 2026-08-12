import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string
          user_id: string
          name: string
          rif: string
          address: string | null
          phone: string | null
          email: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          rif: string
          address?: string | null
          phone?: string | null
          email?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      chart_of_accounts: {
        Row: {
          id: string
          company_id: string
          code: string
          name: string
          account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
          parent_code: string | null
          is_active: boolean
          level: number
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          code: string
          name: string
          account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
          parent_code?: string | null
          is_active?: boolean
          level: number
          created_at?: string
        }
      }
      journal_entries: {
        Row: {
          id: string
          company_id: string
          voucher_number: string
          date: string
          description: string
          entry_type: 'normal' | 'adjustment' | 'closing' | 'distribution' | 'opening'
          status: 'draft' | 'posted' | 'voided'
          total_debit: number
          total_credit: number
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          company_id: string
          voucher_number: string
          date: string
          description: string
          entry_type?: 'normal' | 'adjustment' | 'closing' | 'distribution' | 'opening'
          status?: 'draft' | 'posted' | 'voided'
          total_debit?: number
          total_credit?: number
          created_at?: string
          created_by?: string | null
        }
      }
      journal_entry_lines: {
        Row: {
          id: string
          entry_id: string
          account_code: string
          description: string | null
          debit: number
          credit: number
          line_number: number
          created_at: string
        }
        Insert: {
          id?: string
          entry_id: string
          account_code: string
          description?: string | null
          debit?: number
          credit?: number
          line_number: number
          created_at?: string
        }
      }
      sales_invoices: {
        Row: {
          id: string
          company_id: string
          invoice_number: string
          control_number: string | null
          date: string
          customer_rif: string
          customer_name: string
          document_type: string
          total_with_iva: number
          exempt_amount: number
          base_16: number
          iva_16: number
          base_8: number
          iva_8: number
          iva_withheld: number
          month: string
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          invoice_number: string
          control_number?: string | null
          date: string
          customer_rif: string
          customer_name: string
          document_type?: string
          total_with_iva?: number
          exempt_amount?: number
          base_16?: number
          iva_16?: number
          base_8?: number
          iva_8?: number
          iva_withheld?: number
          month: string
          created_at?: string
        }
      }
      purchase_invoices: {
        Row: {
          id: string
          company_id: string
          invoice_number: string
          control_number: string | null
          date: string
          supplier_rif: string
          supplier_name: string
          document_type: string
          total_with_iva: number
          exempt_amount: number
          base_16: number
          iva_16: number
          base_8: number
          iva_8: number
          iva_withheld: number
          islr_withheld: number
          month: string
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          invoice_number: string
          control_number?: string | null
          date: string
          supplier_rif: string
          supplier_name: string
          document_type?: string
          total_with_iva?: number
          exempt_amount?: number
          base_16?: number
          iva_16?: number
          base_8?: number
          iva_8?: number
          iva_withheld?: number
          islr_withheld?: number
          month: string
          created_at?: string
        }
      }
    }
  }
}
