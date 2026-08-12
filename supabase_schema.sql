-- =============================================
-- AdmiCont - Schema simplificado para importación
-- Ejecutar en Supabase SQL Editor
-- =============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. EMPRESAS
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID,
  name TEXT NOT NULL,
  rif TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. PLAN DE CUENTAS
CREATE TABLE IF NOT EXISTS chart_of_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL,
  parent_code TEXT,
  is_active BOOLEAN DEFAULT true,
  level INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(company_id, code)
);

-- 3. ASIENTOS CONTABLES
CREATE TABLE IF NOT EXISTS journal_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  voucher_number TEXT NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  entry_type TEXT DEFAULT 'normal',
  status TEXT DEFAULT 'posted',
  total_debit NUMERIC(15,2) DEFAULT 0,
  total_credit NUMERIC(15,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. LINEAS DE ASIENTOS
CREATE TABLE IF NOT EXISTS journal_entry_lines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entry_id UUID REFERENCES journal_entries(id) ON DELETE CASCADE,
  account_code TEXT NOT NULL,
  description TEXT,
  debit NUMERIC(15,2) DEFAULT 0,
  credit NUMERIC(15,2) DEFAULT 0,
  line_number INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. LIBRO DE VENTAS
CREATE TABLE IF NOT EXISTS sales_invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  control_number TEXT,
  date DATE,
  customer_rif TEXT,
  customer_name TEXT,
  total_with_iva NUMERIC(15,2) DEFAULT 0,
  exempt_amount NUMERIC(15,2) DEFAULT 0,
  base_16 NUMERIC(15,2) DEFAULT 0,
  iva_16 NUMERIC(15,2) DEFAULT 0,
  base_8 NUMERIC(15,2) DEFAULT 0,
  iva_8 NUMERIC(15,2) DEFAULT 0,
  iva_withheld NUMERIC(15,2) DEFAULT 0,
  month TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. LIBRO DE COMPRAS
CREATE TABLE IF NOT EXISTS purchase_invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  control_number TEXT,
  date DATE,
  supplier_rif TEXT,
  supplier_name TEXT,
  total_with_iva NUMERIC(15,2) DEFAULT 0,
  exempt_amount NUMERIC(15,2) DEFAULT 0,
  base_16 NUMERIC(15,2) DEFAULT 0,
  iva_16 NUMERIC(15,2) DEFAULT 0,
  iva_withheld NUMERIC(15,2) DEFAULT 0,
  islr_withheld NUMERIC(15,2) DEFAULT 0,
  month TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. INDEX
CREATE INDEX IF NOT EXISTS idx_coa_company ON chart_of_accounts(company_id);
CREATE INDEX IF NOT EXISTS idx_coa_code ON chart_of_accounts(code);
CREATE INDEX IF NOT EXISTS idx_je_company ON journal_entries(company_id);
CREATE INDEX IF NOT EXISTS idx_je_date ON journal_entries(date);
CREATE INDEX IF NOT EXISTS idx_jel_entry ON journal_entry_lines(entry_id);
CREATE INDEX IF NOT EXISTS idx_jel_account ON journal_entry_lines(account_code);
CREATE INDEX IF NOT EXISTS idx_si_company ON sales_invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_si_month ON sales_invoices(month);
CREATE INDEX IF NOT EXISTS idx_pi_company ON purchase_invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_pi_month ON purchase_invoices(month);

-- 8. RLS simplificado (permite todo por ahora)
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE chart_of_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entry_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated" ON companies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON chart_of_accounts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON journal_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON journal_entry_lines FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON sales_invoices FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON purchase_invoices FOR ALL USING (true) WITH CHECK (true);
