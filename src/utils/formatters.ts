export function formatCurrency(amount: number | undefined | null, symbol = '$'): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return `${symbol}0`;
  }
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount);
  return `${symbol}${formatted}`;
}

export function formatNumber(num: number | undefined | null): string {
  if (num === undefined || num === null || isNaN(num)) return '0';
  return new Intl.NumberFormat('en-US').format(num);
}

export function calculateProfits(purchasePrice: number, customerPrice: number, wholesalePrice: number) {
  const p = Number(purchasePrice) || 0;
  const c = Number(customerPrice) || 0;
  const w = Number(wholesalePrice) || 0;

  const customerProfit = c - p;
  const wholesaleProfit = w - p;

  const customerMarginPct = p > 0 ? ((customerProfit / p) * 100) : 0;
  const wholesaleMarginPct = p > 0 ? ((wholesaleProfit / p) * 100) : 0;

  return {
    customerProfit,
    wholesaleProfit,
    customerMarginPct: Math.round(customerMarginPct * 10) / 10,
    wholesaleMarginPct: Math.round(wholesaleMarginPct * 10) / 10,
  };
}

export function formatDateBn(isoString: string): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function formatDateShort(isoString: string): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

// Generate simple SKU based on category & name
export function generateSKU(prefix = 'PRD'): string {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const time = Date.now().toString().slice(-3);
  return `${prefix}-${randomNum}-${time}`;
}

// CSV Exporter
export function exportToCSV(filename: string, rows: Array<Record<string, any>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(','),
    ...rows.map(row =>
      headers
        .map(header => {
          const val = row[header] ?? '';
          const str = String(val).replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
