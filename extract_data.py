import pandas as pd
import json
from datetime import datetime

EXCEL = r'C:\Users\Sol\Downloads\SE0005 Sistema AdmiCont al 15-07-2026 (Actualizado) (1).xlsx'
xls = pd.ExcelFile(EXCEL)

def to_num(v):
    try: return float(v)
    except: return 0.0

def parse_date(date_val):
    if isinstance(date_val, datetime):
        return date_val.strftime('%Y-%m-%d')
    elif pd.notna(date_val):
        date_str = str(date_val)[:10]
        if '/' in date_str and len(date_str) == 10:
            parts = date_str.split('/')
            if len(parts) == 3 and len(parts[0]) == 2:
                return f'{parts[2]}-{parts[1]}-{parts[0]}'
        return date_str
    return '2026-01-01'

# 1. Plan de Cuentas
df = pd.read_excel(xls, sheet_name='PC (Cuentas)', header=None)
accounts = []
seen_codes = set()
for _, row in df.iterrows():
    code = str(row.iloc[4]).strip() if pd.notna(row.iloc[4]) else None
    name = str(row.iloc[5]).strip() if pd.notna(row.iloc[5]) else None
    if not code or not name or len(code) < 3 or code == 'CODIGO' or code in seen_codes:
        continue
    seen_codes.add(code)
    first = code[0]
    type_map = {'1': 'asset', '2': 'liability', '3': 'equity', '4': 'revenue', '5': 'expense', '6': 'expense'}
    parts = code.split('.')
    parent = '.'.join(parts[:-1]) if len(parts) > 1 else None
    accounts.append({
        'code': code, 'name': name,
        'account_type': type_map.get(first, 'asset'),
        'parent_code': parent, 'level': len(parts), 'is_active': True
    })

# 2. Asientos desde D1-D12 + Dapertura + Dajuste + Dcierre
entries = {}
sheet_names = ['Dapertura'] + [f'D{i}' for i in range(1, 13)] + ['Dajuste', 'Dcierre']

for sheet_name in sheet_names:
    try:
        df = pd.read_excel(xls, sheet_name=sheet_name, header=None)
    except:
        continue

    # Get voucher info from row 4
    voucher_num = str(df.iloc[4, 3]).strip() if pd.notna(df.iloc[4, 3]) else None
    date_val = df.iloc[4, 9]
    desc_val = str(df.iloc[5, 2]).strip() if pd.notna(df.iloc[5, 2]) else sheet_name

    ds = parse_date(date_val)

    if not voucher_num or voucher_num == 'nan':
        voucher_num = f'AS-{sheet_name}'

    # Determine entry type
    entry_type = 'normal'
    if 'apertura' in sheet_name.lower():
        entry_type = 'opening'
    elif 'ajuste' in sheet_name.lower():
        entry_type = 'adjustment'
    elif 'distribuci' in sheet_name.lower():
        entry_type = 'distribution'
    elif 'cierre' in sheet_name.lower():
        entry_type = 'closing'

    if voucher_num not in entries:
        entries[voucher_num] = {
            'voucher_number': voucher_num, 'date': ds,
            'description': desc_val,
            'entry_type': entry_type,
            'total_debit': 0, 'total_credit': 0,
            'lines': []
        }

    # Extract data rows (starting from row 8)
    for _, row in df.iloc[8:].iterrows():
        acc_code = str(row.iloc[0]).strip() if pd.notna(row.iloc[0]) else None
        if not acc_code or not acc_code[0].isdigit():
            continue
        line_desc = str(row.iloc[4]).strip() if pd.notna(row.iloc[4]) else ''
        debit = to_num(row.iloc[7])
        credit = to_num(row.iloc[8])

        entries[voucher_num]['total_debit'] += debit
        entries[voucher_num]['total_credit'] += credit
        entries[voucher_num]['lines'].append({
            'account_code': acc_code,
            'description': line_desc,
            'debit': debit, 'credit': credit,
        })

entries_list = list(entries.values())

# 3. Ventas
df = pd.read_excel(xls, sheet_name='Ventas (2)', header=None)
sales = []
for _, row in df.iloc[8:].iterrows():
    inv_num = str(row.iloc[3]).strip() if pd.notna(row.iloc[3]) else None
    if not inv_num or inv_num == 'nan':
        continue
    date_val = row.iloc[4]
    ds = parse_date(date_val)
    # Month from col[34] "01/2026" -> "2026-01"
    raw_month = str(row.iloc[34]).strip() if pd.notna(row.iloc[34]) else ''
    if '/' in raw_month:
        parts = raw_month.split('/')
        month_val = f'{parts[1]}-{parts[0]}' if len(parts) == 2 else raw_month
    else:
        month_val = raw_month
    sales.append({
        'invoice_number': inv_num,
        'control_number': str(row.iloc[12]) if pd.notna(row.iloc[12]) else '',
        'date': ds,
        'customer_rif': str(row.iloc[7]) if pd.notna(row.iloc[7]) else '',
        'customer_name': str(row.iloc[8]) if pd.notna(row.iloc[8]) else '',
        'total_with_iva': to_num(row.iloc[18]),
        'exempt_amount': to_num(row.iloc[19]),
        'base_16': to_num(row.iloc[20]),
        'iva_16': to_num(row.iloc[22]),
        'base_8': to_num(row.iloc[23]),
        'iva_8': to_num(row.iloc[25]),
        'iva_withheld': to_num(row.iloc[26]),
        'month': month_val,
    })

# 4. Compras
df = pd.read_excel(xls, sheet_name='Compras (2)', header=None)
purchases = []
for _, row in df.iloc[8:].iterrows():
    inv_num = str(row.iloc[3]).strip() if pd.notna(row.iloc[3]) else None
    if not inv_num or inv_num == 'nan':
        continue
    date_val = row.iloc[4]
    ds = parse_date(date_val)
    # Month from col[42] "Mes Aplic" or col[28] "Mes de aplicacion"
    raw_month = str(row.iloc[28]).strip() if pd.notna(row.iloc[28]) else ''
    if '/' in raw_month:
        parts = raw_month.split('/')
        month_val = f'{parts[1]}-{parts[0]}' if len(parts) == 2 else raw_month
    else:
        month_val = raw_month
    purchases.append({
        'invoice_number': inv_num,
        'control_number': str(row.iloc[10]) if pd.notna(row.iloc[10]) else '',
        'date': ds,
        'supplier_rif': str(row.iloc[5]) if pd.notna(row.iloc[5]) else '',
        'supplier_name': str(row.iloc[6]) if pd.notna(row.iloc[6]) else '',
        'total_with_iva': to_num(row.iloc[14]),
        'exempt_amount': to_num(row.iloc[15]),
        'base_16': to_num(row.iloc[16]),
        'iva_16': to_num(row.iloc[18]),
        'iva_withheld': to_num(row.iloc[22]),
        'islr_withheld': to_num(row.iloc[31]),
        'month': month_val,
    })

print(f'Cuentas: {len(accounts)}')
print(f'Asientos: {len(entries_list)}')
total_lines = sum(len(e['lines']) for e in entries_list)
print(f'Lineas: {total_lines}')
print(f'Ventas: {len(sales)}')
print(f'Compras: {len(purchases)}')

# Show entry summaries
for e in entries_list[:3]:
    print(f'  {e["voucher_number"]} | {e["date"]} | {e["description"][:40]} | Db={e["total_debit"]:.2f} Cr={e["total_credit"]:.2f} | {len(e["lines"])} lineas')

# Write TypeScript file
out = '// Demo data extracted from Excel AdmiCont\n'
out += '// Auto-generated - DO NOT EDIT\n\n'
out += 'export const demoAccounts = ' + json.dumps(accounts, ensure_ascii=False, indent=2) + '\n\n'
out += 'export const demoEntries = ' + json.dumps(entries_list, ensure_ascii=False, indent=2) + '\n\n'
out += 'export const demoSales = ' + json.dumps(sales, ensure_ascii=False, indent=2) + '\n\n'
out += 'export const demoPurchases = ' + json.dumps(purchases, ensure_ascii=False, indent=2) + '\n'

with open(r'C:\Users\Sol\Desktop\contabilidad2\frontend\src\lib\demoData.ts', 'w', encoding='utf-8') as f:
    f.write(out)

print('\nArchivo demoData.ts generado correctamente')
