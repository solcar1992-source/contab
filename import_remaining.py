import json, re, requests, math

SUPABASE_URL = "https://uhxhlfjidrwonnmqosuk.supabase.co"
SUPABASE_KEY = "sb_publishable_JSmpE71mylreLRrjXS1OuQ_pZ-Avwyf"
HEADERS = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}", "Content-Type": "application/json", "Prefer": "return=representation"}
COMPANY_ID = "cc597666-46d1-4f84-a088-e9d5f0bbfd1a"

def clean(obj):
    if isinstance(obj, float) and (math.isnan(obj) or math.isinf(obj)): return 0
    if isinstance(obj, dict): return {k: clean(v) for k, v in obj.items()}
    if isinstance(obj, list): return [clean(v) for v in obj]
    return obj

with open(r"frontend\src\lib\demoData.ts", "r", encoding="utf-8") as f:
    content = f.read()

def extract_array(var_name):
    pattern = rf"export const {var_name} = (\[[\s\S]*?\n\])"
    match = re.search(pattern, content)
    if match:
        json_str = match.group(1)
        json_str = re.sub(r"(?<=[{,])\s*(\w+)\s*:", r'"\1":', json_str)
        return json.loads(json_str)
    return []

sales = extract_array("demoSales")
purchases = extract_array("demoPurchases")
print(f"Ventas: {len(sales)}, Compras: {len(purchases)}")

# Import sales
print("Importando ventas...")
batch_size = 50
for i in range(0, len(sales), batch_size):
    batch = sales[i:i+batch_size]
    batch_data = clean([{
        "company_id": COMPANY_ID,
        "invoice_number": s["invoice_number"],
        "control_number": s.get("control_number", ""),
        "date": s["date"],
        "customer_rif": s.get("customer_rif", ""),
        "customer_name": s.get("customer_name", ""),
        "total_with_iva": s.get("total_with_iva", 0) or 0,
        "exempt_amount": s.get("exempt_amount", 0) or 0,
        "base_16": s.get("base_16", 0) or 0,
        "iva_16": s.get("iva_16", 0) or 0,
        "base_8": s.get("base_8", 0) or 0,
        "iva_8": s.get("iva_8", 0) or 0,
        "iva_withheld": s.get("iva_withheld", 0) or 0,
        "month": s.get("month", "")
    } for s in batch])
    url = f"{SUPABASE_URL}/rest/v1/sales_invoices"
    r = requests.post(url, headers=HEADERS, json=batch_data)
    if r.status_code in (200, 201):
        print(f"  Ventas {i+1}-{min(i+batch_size, len(sales))} OK")
    else:
        print(f"  ERROR: {r.status_code} {r.text[:300]}")
        break

# Import purchases
print("Importando compras...")
for i in range(0, len(purchases), batch_size):
    batch = purchases[i:i+batch_size]
    batch_data = clean([{
        "company_id": COMPANY_ID,
        "invoice_number": p["invoice_number"],
        "control_number": p.get("control_number", ""),
        "date": p["date"],
        "supplier_rif": p.get("supplier_rif", ""),
        "supplier_name": p.get("supplier_name", ""),
        "total_with_iva": p.get("total_with_iva", 0) or 0,
        "exempt_amount": p.get("exempt_amount", 0) or 0,
        "base_16": p.get("base_16", 0) or 0,
        "iva_16": p.get("iva_16", 0) or 0,
        "iva_withheld": p.get("iva_withheld", 0) or 0,
        "islr_withheld": p.get("islr_withheld", 0) or 0,
        "month": p.get("month", "")
    } for p in batch])
    url = f"{SUPABASE_URL}/rest/v1/purchase_invoices"
    r = requests.post(url, headers=HEADERS, json=batch_data)
    if r.status_code in (200, 201):
        print(f"  Compras {i+1}-{min(i+batch_size, len(purchases))} OK")
    else:
        print(f"  ERROR: {r.status_code} {r.text[:300]}")
        break

# Verify
print("\nVerificando...")
for t in ["companies", "chart_of_accounts", "journal_entries", "journal_entry_lines", "sales_invoices", "purchase_invoices"]:
    url = f"{SUPABASE_URL}/rest/v1/{t}?select=count&limit=1"
    h = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}", "Prefer": "count=exact"}
    r = requests.get(url, headers=h)
    cr = r.headers.get("content-range", "?")
    print(f"  {t}: {cr}")

print("\nDone!")
