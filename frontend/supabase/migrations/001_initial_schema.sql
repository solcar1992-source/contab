-- =============================================
-- AdmiCont - Sistema Contable Multi-Empresa
-- Schema SQL para Supabase (PostgreSQL)
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. TABLA DE EMPRESAS (Multi-tenant)
-- =============================================
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  rif TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS: Users can only see their own companies
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own companies" ON companies FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own companies" ON companies FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own companies" ON companies FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own companies" ON companies FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- 2. PLAN DE CUENTAS
-- =============================================
CREATE TABLE chart_of_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability', 'equity', 'revenue', 'expense')),
  parent_code TEXT,
  is_active BOOLEAN DEFAULT true,
  level INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE chart_of_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own accounts" ON chart_of_accounts
  FOR ALL USING (company_id IN (SELECT id FROM companies WHERE user_id = auth.uid()));

-- =============================================
-- 3. ASIENTOS CONTABLES
-- =============================================
CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  voucher_number TEXT NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  entry_type TEXT DEFAULT 'normal' CHECK (entry_type IN ('normal', 'adjustment', 'closing', 'distribution', 'opening')),
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'posted', 'voided')),
  total_debit NUMERIC(15,2) DEFAULT 0,
  total_credit NUMERIC(15,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own entries" ON journal_entries
  FOR ALL USING (company_id IN (SELECT id FROM companies WHERE user_id = auth.uid()));

-- =============================================
-- 4. LÍNEAS DE ASIENTOS
-- =============================================
CREATE TABLE journal_entry_lines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entry_id UUID REFERENCES journal_entries(id) ON DELETE CASCADE NOT NULL,
  account_code TEXT NOT NULL,
  description TEXT,
  debit NUMERIC(15,2) DEFAULT 0,
  credit NUMERIC(15,2) DEFAULT 0,
  line_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE journal_entry_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own lines" ON journal_entry_lines
  FOR ALL USING (entry_id IN (
    SELECT je.id FROM journal_entries je
    JOIN companies c ON c.id = je.company_id
    WHERE c.user_id = auth.uid()
  ));

-- =============================================
-- 5. LIBRO DE VENTAS (IVA)
-- =============================================
CREATE TABLE sales_invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  invoice_number TEXT NOT NULL,
  control_number TEXT,
  date DATE NOT NULL,
  customer_rif TEXT,
  customer_name TEXT,
  document_type TEXT DEFAULT 'FACT',
  total_with_iva NUMERIC(15,2) DEFAULT 0,
  exempt_amount NUMERIC(15,2) DEFAULT 0,
  base_16 NUMERIC(15,2) DEFAULT 0,
  iva_16 NUMERIC(15,2) DEFAULT 0,
  base_8 NUMERIC(15,2) DEFAULT 0,
  iva_8 NUMERIC(15,2) DEFAULT 0,
  iva_withheld NUMERIC(15,2) DEFAULT 0,
  month TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE sales_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own sales" ON sales_invoices
  FOR ALL USING (company_id IN (SELECT id FROM companies WHERE user_id = auth.uid()));

-- =============================================
-- 6. LIBRO DE COMPRAS (IVA)
-- =============================================
CREATE TABLE purchase_invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  invoice_number TEXT NOT NULL,
  control_number TEXT,
  date DATE NOT NULL,
  supplier_rif TEXT,
  supplier_name TEXT,
  document_type TEXT DEFAULT 'FAC',
  total_with_iva NUMERIC(15,2) DEFAULT 0,
  exempt_amount NUMERIC(15,2) DEFAULT 0,
  base_16 NUMERIC(15,2) DEFAULT 0,
  iva_16 NUMERIC(15,2) DEFAULT 0,
  base_8 NUMERIC(15,2) DEFAULT 0,
  iva_8 NUMERIC(15,2) DEFAULT 0,
  iva_withheld NUMERIC(15,2) DEFAULT 0,
  islr_withheld NUMERIC(15,2) DEFAULT 0,
  month TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE purchase_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own purchases" ON purchase_invoices
  FOR ALL USING (company_id IN (SELECT id FROM companies WHERE user_id = auth.uid()));

-- =============================================
-- 7. ÍNDICES PARA RENDIMIENTO
-- =============================================
CREATE INDEX idx_coa_company ON chart_of_accounts(company_id);
CREATE INDEX idx_coa_code ON chart_of_accounts(code);
CREATE INDEX idx_coa_type ON chart_of_accounts(account_type);
CREATE INDEX idx_je_company ON journal_entries(company_id);
CREATE INDEX idx_je_date ON journal_entries(date);
CREATE INDEX idx_je_status ON journal_entries(status);
CREATE INDEX idx_jel_entry ON journal_entry_lines(entry_id);
CREATE INDEX idx_jel_account ON journal_entry_lines(account_code);
CREATE INDEX idx_si_company ON sales_invoices(company_id);
CREATE INDEX idx_si_month ON sales_invoices(month);
CREATE INDEX idx_pi_company ON purchase_invoices(company_id);
CREATE INDEX idx_pi_month ON purchase_invoices(month);

-- =============================================
-- 8. FUNCIÓN: Calcular Balance de Comprobación
-- =============================================
CREATE OR REPLACE FUNCTION get_trial_balance(
  p_company_id UUID,
  p_date_from DATE DEFAULT NULL,
  p_date_to DATE DEFAULT NULL
)
RETURNS TABLE (
  account_code TEXT,
  account_name TEXT,
  account_type TEXT,
  opening_balance NUMERIC,
  total_debit NUMERIC,
  total_credit NUMERIC,
  balance NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    coa.code AS account_code,
    coa.name AS account_name,
    coa.account_type AS account_type,
    COALESCE(SUM(jel.debit), 0) - COALESCE(SUM(jel.credit), 0) AS opening_balance,
    COALESCE(SUM(jel.debit), 0) AS total_debit,
    COALESCE(SUM(jel.credit), 0) AS total_credit,
    COALESCE(SUM(jel.debit), 0) - COALESCE(SUM(jel.credit), 0) AS balance
  FROM chart_of_accounts coa
  LEFT JOIN journal_entry_lines jel ON jel.account_code = coa.code
  LEFT JOIN journal_entries je ON je.id = jel.entry_id
    AND je.status != 'voided'
    AND (p_date_from IS NULL OR je.date >= p_date_from)
    AND (p_date_to IS NULL OR je.date <= p_date_to)
  WHERE coa.company_id = p_company_id
    AND coa.is_active = true
  GROUP BY coa.code, coa.name, coa.account_type
  HAVING COALESCE(SUM(jel.debit), 0) != 0 OR COALESCE(SUM(jel.credit), 0) != 0
  ORDER BY coa.code;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 9. FUNCIÓN: Generar Mayor Analítico
-- =============================================
CREATE OR REPLACE FUNCTION get_account_ledger(
  p_company_id UUID,
  p_account_code TEXT,
  p_date_from DATE DEFAULT NULL,
  p_date_to DATE DEFAULT NULL
)
RETURNS TABLE (
  entry_date DATE,
  voucher_number TEXT,
  entry_type TEXT,
  description TEXT,
  debit NUMERIC,
  credit NUMERIC,
  balance NUMERIC
) AS $$
DECLARE
  running_balance NUMERIC := 0;
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT
      je.date AS entry_date,
      je.voucher_number,
      je.entry_type,
      COALESCE(jel.description, je.description) AS description,
      jel.debit,
      jel.credit
    FROM journal_entry_lines jel
    JOIN journal_entries je ON je.id = jel.entry_id
    WHERE jel.account_code = p_account_code
      AND je.company_id = p_company_id
      AND je.status != 'voided'
      AND (p_date_from IS NULL OR je.date >= p_date_from)
      AND (p_date_to IS NULL OR je.date <= p_date_to)
    ORDER BY je.date, je.voucher_number
  LOOP
    running_balance := running_balance + COALESCE(rec.debit, 0) - COALESCE(rec.credit, 0);
    entry_date := rec.entry_date;
    voucher_number := rec.voucher_number;
    entry_type := rec.entry_type;
    description := rec.description;
    debit := rec.debit;
    credit := rec.credit;
    balance := running_balance;
    RETURN NEXT;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 10. FUNCIÓN: Validación de Integridad
-- =============================================
CREATE OR REPLACE FUNCTION validate_accounting(p_company_id UUID)
RETURNS TABLE (
  validation_name TEXT,
  status TEXT,
  details TEXT
) AS $$
DECLARE
  unbalanced_count INTEGER;
  total_entries INTEGER;
  voided_count INTEGER;
  neg_bal_count INTEGER;
BEGIN
  -- Check 1: Partida doble
  SELECT COUNT(*), COUNT(*) FILTER (WHERE ABS(total_debit - total_credit) > 0.01)
  INTO total_entries, unbalanced_count
  FROM journal_entries
  WHERE company_id = p_company_id AND status != 'voided';

  IF unbalanced_count = 0 THEN
    validation_name := 'Partida Doble';
    status := 'pass';
    details := format('Todos los %s asientos cuadrados', total_entries);
    RETURN NEXT;
  ELSE
    validation_name := 'Partida Doble';
    status := 'fail';
    details := format('%s asientos descuadrados', unbalanced_count);
    RETURN NEXT;
  END IF;

  -- Check 2: Saldos negativos en caja/bancos
  SELECT COUNT(*)
  INTO neg_bal_count
  FROM (
    SELECT jel.account_code, SUM(jel.debit) - SUM(jel.credit) AS balance
    FROM journal_entry_lines jel
    JOIN journal_entries je ON je.id = jel.entry_id
    WHERE je.company_id = p_company_id AND je.status != 'voided'
      AND jel.account_code LIKE '1.1.1%'
    GROUP BY jel.account_code
    HAVING SUM(jel.debit) - SUM(jel.credit) < 0
  ) neg;

  IF neg_bal_count = 0 THEN
    validation_name := 'Saldos Negativos';
    status := 'pass';
    details := 'Cuentas de caja/bancos sin saldos negativos';
    RETURN NEXT;
  ELSE
    validation_name := 'Saldos Negativos';
    status := 'fail';
    details := format('%s cuentas con saldo negativo', neg_bal_count);
    RETURN NEXT;
  END IF;
END;
$$ LANGUAGE plpgsql;
