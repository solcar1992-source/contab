"""
Importa datos de demoData.ts a Supabase
Ejecutar: python import_to_supabase.py
"""

import json
import re
import requests

# Configuración
SUPABASE_URL = "https://uhxhlfjidrwonnmqosuk.supabase.co"
SUPABASE_KEY = "sb_publishable_JSmpE71mylreLRrjXS1OuQ_pZ-Avwyf"
HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}

def clean(obj):
    """Replace NaN/inf with None for JSON serialization"""
    if isinstance(obj, float):
        import math
        if math.isnan(obj) or math.isinf(obj):
            return 0
        return obj
    if isinstance(obj, dict):
        return {k: clean(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [clean(v) for v in obj]
    return obj

def supabase_insert(table, data):
    """Insert data into Supabase table"""
    data = clean(data)
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    resp = requests.post(url, headers=HEADERS, json=data)
    if resp.status_code not in (200, 201):
        print(f"  ERROR inserting into {table}: {resp.status_code} {resp.text[:200]}")
        return None
    return resp.json()

def supabase_get(table, params=""):
    """Get data from Supabase"""
    url = f"{SUPABASE_URL}/rest/v1/{table}?{params}"
    resp = requests.get(url, headers=HEADERS)
    return resp.json() if resp.status_code == 200 else []

def parse_demo_data():
    """Parse demoData.ts and extract data"""
    with open(r'frontend\src\lib\demoData.ts', 'r', encoding='utf-8') as f:
        content = f.read()

    # Extract arrays using regex
    def extract_array(var_name):
        pattern = rf'export const {var_name} = (\[[\s\S]*?\n\])'
        match = re.search(pattern, content)
        if match:
            json_str = match.group(1)
            # Fix: convert JS to valid JSON
            json_str = re.sub(r'(?<=[{,])\s*(\w+)\s*:', r'"\1":', json_str)
            return json.loads(json_str)
        return []

    accounts = extract_array('demoAccounts')
    entries = extract_array('demoEntries')
    sales = extract_array('demoSales')
    purchases = extract_array('demoPurchases')

    print(f"Datos parseados: {len(accounts)} cuentas, {len(entries)} asientos, {len(sales)} ventas, {len(purchases)} compras")
    return accounts, entries, sales, purchases

def main():
    print("=" * 60)
    print("Importando datos a Supabase")
    print("=" * 60)

    # 1. Parse demo data
    accounts, entries, sales, purchases = parse_demo_data()

    # 2. Create company
    print("\n1. Creando empresa...")
    company_data = {
        "name": "SEOUL FASHION, C.A.",
        "rif": "J317210972",
        "address": "Av Urdaneta, Edif 24, PB, Local 1",
        "phone": "+58 212-1234567",
        "email": "seoul@fashion.com"
    }
    result = supabase_insert("companies", company_data)
    if not result:
        print("  Error creando empresa")
        return
    company_id = result[0]["id"]
    print(f"  Empresa creada: {company_id}")

    # 3. Import accounts (in batches)
    print(f"\n2. Importando {len(accounts)} cuentas...")
    batch_size = 50
    for i in range(0, len(accounts), batch_size):
        batch = accounts[i:i+batch_size]
        batch_data = [{
            "company_id": company_id,
            "code": a["code"],
            "name": a["name"],
            "account_type": a["account_type"],
            "parent_code": a.get("parent_code"),
            "is_active": a.get("is_active", True),
            "level": a.get("level", 1)
        } for a in batch]
        supabase_insert("chart_of_accounts", batch_data)
        print(f"  Cuentas {i+1}-{min(i+batch_size, len(accounts))} importadas")

    # 4. Import entries and lines
    print(f"\n3. Importando {len(entries)} asientos...")
    for i, entry in enumerate(entries):
        entry_data = {
            "company_id": company_id,
            "voucher_number": entry["voucher_number"],
            "date": entry["date"],
            "description": entry["description"],
            "entry_type": entry.get("entry_type", "normal"),
            "status": entry.get("status", "posted"),
            "total_debit": entry.get("total_debit", 0),
            "total_credit": entry.get("total_credit", 0)
        }
        result = supabase_insert("journal_entries", entry_data)
        if result and len(result) > 0:
            entry_id = result[0]["id"]
            # Insert lines
            lines = [{
                "entry_id": entry_id,
                "account_code": l["account_code"],
                "description": l.get("description", ""),
                "debit": l.get("debit", 0),
                "credit": l.get("credit", 0),
                "line_number": idx + 1
            } for idx, l in enumerate(entry.get("lines", []))]
            if lines:
                supabase_insert("journal_entry_lines", lines)
        if (i + 1) % 5 == 0:
            print(f"  Asientos {i+1}/{len(entries)} importados")

    print(f"  Todos los asientos importados")

    # 5. Import sales
    print(f"\n4. Importando {len(sales)} facturas de venta...")
    for i in range(0, len(sales), batch_size):
        batch = sales[i:i+batch_size]
        batch_data = [{
            "company_id": company_id,
            "invoice_number": s["invoice_number"],
            "control_number": s.get("control_number", ""),
            "date": s["date"],
            "customer_rif": s.get("customer_rif", ""),
            "customer_name": s.get("customer_name", ""),
            "total_with_iva": s.get("total_with_iva", 0),
            "exempt_amount": s.get("exempt_amount", 0),
            "base_16": s.get("base_16", 0),
            "iva_16": s.get("iva_16", 0),
            "base_8": s.get("base_8", 0),
            "iva_8": s.get("iva_8", 0),
            "iva_withheld": s.get("iva_withheld", 0),
            "month": s.get("month", "")
        } for s in batch]
        supabase_insert("sales_invoices", batch_data)
        print(f"  Ventas {i+1}-{min(i+batch_size, len(sales))} importadas")

    # 6. Import purchases
    print(f"\n5. Importando {len(purchases)} facturas de compra...")
    for i in range(0, len(purchases), batch_size):
        batch = purchases[i:i+batch_size]
        batch_data = [{
            "company_id": company_id,
            "invoice_number": p["invoice_number"],
            "control_number": p.get("control_number", ""),
            "date": p["date"],
            "supplier_rif": p.get("supplier_rif", ""),
            "supplier_name": p.get("supplier_name", ""),
            "total_with_iva": p.get("total_with_iva", 0),
            "exempt_amount": p.get("exempt_amount", 0),
            "base_16": p.get("base_16", 0),
            "iva_16": p.get("iva_16", 0),
            "iva_withheld": p.get("iva_withheld", 0),
            "islr_withheld": p.get("islr_withheld", 0),
            "month": p.get("month", "")
        } for p in batch]
        supabase_insert("purchase_invoices", batch_data)
        print(f"  Compras {i+1}-{min(i+batch_size, len(purchases))} importadas")

    print("\n" + "=" * 60)
    print("✓ Importación completada")
    print("=" * 60)

if __name__ == "__main__":
    main()
