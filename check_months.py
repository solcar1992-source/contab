import pandas as pd

xls = pd.ExcelFile(r'C:\Users\Sol\Downloads\SE0005 Sistema AdmiCont al 15-07-2026 (Actualizado) (1).xlsx')

# Check Ventas (2) month column
df = pd.read_excel(xls, sheet_name='Ventas (2)', header=None)
print('=== Ventas (2) ===')
for j in range(30, 40):
    val = df.iloc[7, j] if pd.notna(df.iloc[7, j]) else 'NaN'
    print(f'  col[{j}] header: {val}')

print('\nData sample:')
for i in range(8, 12):
    for j in [3, 4, 33]:
        val = df.iloc[i, j] if pd.notna(df.iloc[i, j]) else 'NaN'
        print(f'  Row {i} col[{j}]: {val}')
    print()

# Check Compras (2) month column
df2 = pd.read_excel(xls, sheet_name='Compras (2)', header=None)
print('=== Compras (2) ===')
for j in range(30, 45):
    val = df2.iloc[7, j] if pd.notna(df2.iloc[7, j]) else 'NaN'
    print(f'  col[{j}] header: {val}')

print('\nData sample:')
for i in range(8, 12):
    for j in [3, 4, 35]:
        val = df2.iloc[i, j] if pd.notna(df2.iloc[i, j]) else 'NaN'
        print(f'  Row {i} col[{j}]: {val}')
    print()
