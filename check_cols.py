import pandas as pd

xls = pd.ExcelFile(r'C:\Users\Sol\Downloads\SE0005 Sistema AdmiCont al 15-07-2026 (Actualizado) (1).xlsx')

# Ventas
df = pd.read_excel(xls, sheet_name='Ventas (2)', header=None)
print('Ventas cols:', df.shape[1])
print('Headers row 7:')
for j in range(df.shape[1]):
    val = df.iloc[7, j] if pd.notna(df.iloc[7, j]) else '-'
    print(f'  [{j}] {val}')

print('\nFirst data row:')
for j in range(df.shape[1]):
    val = df.iloc[8, j] if pd.notna(df.iloc[8, j]) else '-'
    print(f'  [{j}] {val}')

# Compras
df2 = pd.read_excel(xls, sheet_name='Compras (2)', header=None)
print('\n\nCompras cols:', df2.shape[1])
print('Headers row 7:')
for j in range(df2.shape[1]):
    val = df2.iloc[7, j] if pd.notna(df2.iloc[7, j]) else '-'
    print(f'  [{j}] {val}')
