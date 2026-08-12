"""
Script para importar datos del Excel de AdmiCont a Supabase.
Ejecutar: python import_excel.py

Requiere: pip install openpyxl supabase pandas
"""

import pandas as pd
from supabase import create_client
import os
from datetime import datetime

# Configuración
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://tu-proyecto.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "tu-service-role-key")
EXCEL_PATH = r"C:\Users\Sol\Downloads\SE0005 Sistema AdmiCont al 15-07-2026 (Actualizado) (1).xlsx"
COMPANY_ID = "00000000-0000-0000-0000-000000000000"  # Reemplazar con ID real

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

def import_chart_of_accounts():
    """Importa el plan de cuentas desde la hoja 'PC (Cuentas)'"""
    print("Importando Plan de Cuentas...")
    df = pd.read_excel(EXCEL_PATH, sheet_name='PC (Cuentas)', header=None)

    accounts = []
    for _, row in df.iterrows():
        code = str(row.iloc[4]).strip() if pd.notna(row.iloc[4]) else None
        name = str(row.iloc[5]).strip() if pd.notna(row.iloc[5]) else None
        if not code or not name or len(code) < 3:
            continue

        # Determinar tipo de cuenta por el código
        first_digit = code[0]
        type_map = {'1': 'asset', '2': 'liability', '3': 'equity', '4': 'revenue', '5': 'expense', '6': 'expense'}
        account_type = type_map.get(first_digit, 'asset')

        # Calcular nivel
        level = code.count('.') + 1

        # Determinar padre
        parts = code.split('.')
        parent_code = '.'.join(parts[:-1]) if len(parts) > 1 else None

        accounts.append({
            'company_id': COMPANY_ID,
            'code': code,
            'name': name,
            'account_type': account_type,
            'parent_code': parent_code,
            'level': level,
            'is_active': True,
        })

    if accounts:
        # Eliminar duplicados por code
        seen = set()
        unique = []
        for a in accounts:
            if a['code'] not in seen:
                seen.add(a['code'])
                unique.append(a)

        supabase.table('chart_of_accounts').delete().eq('company_id', COMPANY_ID).execute()
        supabase.table('chart_of_accounts').insert(unique).execute()
        print(f"  ✓ {len(unique)} cuentas importadas")

def import_journal_entries():
    """Importa asientos desde '2da Hoja de Trabajo'"""
    print("Importando Asientos Contables...")
    df = pd.read_excel(EXCEL_PATH, sheet_name='2da Hoja de Trabajo', header=None)

    # Encontrar filas de datos (empiezan en fila 14)
    data_rows = df.iloc[14:]

    entries = {}
    for _, row in data_rows.iterrows():
        seq = str(row.iloc[3]).strip() if pd.notna(row.iloc[3]) else None
        voucher = str(row.iloc[5]).strip() if pd.notna(row.iloc[5]) else None
        date_val = row.iloc[6]
        description = str(row.iloc[7]).strip() if pd.notna(row.iloc[7]) else None
        account_code = str(row.iloc[8]).strip() if pd.notna(row.iloc[8]) else None
        line_desc = str(row.iloc[12]).strip() if pd.notna(row.iloc[12]) else None
        debit = float(row.iloc[14]) if pd.notna(row.iloc[14]) and row.iloc[14] != 0 else 0
        credit = float(row.iloc[15]) if pd.notna(row.iloc[15]) and row.iloc[15] != 0 else 0

        if not voucher or not account_code:
            continue

        if voucher not in entries:
            if isinstance(date_val, datetime):
                date_str = date_val.strftime('%Y-%m-%d')
            else:
                date_str = str(date_val)[:10] if pd.notna(date_val) else '2026-01-01'

            entries[voucher] = {
                'company_id': COMPANY_ID,
                'voucher_number': voucher,
                'date': date_str,
                'description': description or 'Asiento contable',
                'entry_type': 'normal',
                'status': 'posted',
                'total_debit': 0,
                'total_credit': 0,
                'lines': []
            }

        entries[voucher]['total_debit'] += debit
        entries[voucher]['total_credit'] += credit
        entries[voucher]['lines'].append({
            'account_code': account_code,
            'description': line_desc,
            'debit': debit,
            'credit': credit,
            'line_number': len(entries[voucher]['lines']) + 1,
        })

    # Insertar
    count = 0
    for voucher, entry_data in entries.items():
        lines = entry_data.pop('lines')
        result = supabase.table('journal_entries').insert(entry_data).execute()
        if result.data:
            entry_id = result.data[0]['id']
            for line in lines:
                line['entry_id'] = entry_id
            supabase.table('journal_entry_lines').insert(lines).execute()
            count += 1

    print(f"  ✓ {count} asientos importados")

def import_sales():
    """Importa libro de ventas desde 'Ventas (2)'"""
    print("Importando Libro de Ventas...")
    df = pd.read_excel(EXCEL_PATH, sheet_name='Ventas (2)', header=None)
    data_rows = df.iloc[8:]  # Saltar headers

    sales = []
    for _, row in data_rows.iterrows():
        if pd.isna(row.iloc[3]):
            continue
        sales.append({
            'company_id': COMPANY_ID,
            'invoice_number': str(row.iloc[3]) if pd.notna(row.iloc[3]) else '',
            'date': str(row.iloc[4])[:10] if pd.notna(row.iloc[4]) else '',
            'customer_rif': str(row.iloc[8]) if pd.notna(row.iloc[8]) else '',
            'customer_name': str(row.iloc[9]) if pd.notna(row.iloc[9]) else '',
            'total_with_iva': float(row.iloc[21]) if pd.notna(row.iloc[21]) else 0,
            'base_16': float(row.iloc[23]) if pd.notna(row.iloc[23]) else 0,
            'iva_16': float(row.iloc[25]) if pd.notna(row.iloc[25]) else 0,
            'month': str(row.iloc[33]) if pd.notna(row.iloc[33]) else '',
        })

    if sales:
        supabase.table('sales_invoices').delete().eq('company_id', COMPANY_ID).execute()
        supabase.table('sales_invoices').insert(sales).execute()
        print(f"  ✓ {len(sales)} facturas de venta importadas")

def import_purchases():
    """Importa libro de compras desde 'Compras (2)'"""
    print("Importando Libro de Compras...")
    df = pd.read_excel(EXCEL_PATH, sheet_name='Compras (2)', header=None)
    data_rows = df.iloc[8:]

    purchases = []
    for _, row in data_rows.iterrows():
        if pd.isna(row.iloc[3]):
            continue
        purchases.append({
            'company_id': COMPANY_ID,
            'invoice_number': str(row.iloc[3]) if pd.notna(row.iloc[3]) else '',
            'date': str(row.iloc[4])[:10] if pd.notna(row.iloc[4]) else '',
            'supplier_rif': str(row.iloc[6]) if pd.notna(row.iloc[6]) else '',
            'supplier_name': str(row.iloc[7]) if pd.notna(row.iloc[7]) else '',
            'total_with_iva': float(row.iloc[18]) if pd.notna(row.iloc[18]) else 0,
            'base_16': float(row.iloc[20]) if pd.notna(row.iloc[20]) else 0,
            'iva_16': float(row.iloc[22]) if pd.notna(row.iloc[22]) else 0,
            'iva_withheld': float(row.iloc[24]) if pd.notna(row.iloc[24]) else 0,
            'month': str(row.iloc[35]) if pd.notna(row.iloc[35]) else '',
        })

    if purchases:
        supabase.table('purchase_invoices').delete().eq('company_id', COMPANY_ID).execute()
        supabase.table('purchase_invoices').insert(purchases).execute()
        print(f"  ✓ {len(purchases)} facturas de compra importadas")

if __name__ == '__main__':
    print("=" * 50)
    print("Importando datos de AdmiCont Excel a Supabase")
    print("=" * 50)

    import_chart_of_accounts()
    import_journal_entries()
    import_sales()
    import_purchases()

    print("=" * 50)
    print("✓ Importación completada")
    print("=" * 50)
