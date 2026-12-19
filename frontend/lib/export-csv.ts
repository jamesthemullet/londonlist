type ExportItem = {
  name: string;
  category: string | null;
  completed: boolean;
  notes: string | null;
  lat?: number | null;
  lng?: number | null;
};

function csvCell(value: string | null | undefined): string {
  const str = value ?? '';
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(items: ExportItem[]): string {
  const header = 'Name,Category,Status,Notes,Latitude,Longitude';
  const rows = items.map((item) =>
    [
      csvCell(item.name),
      csvCell(item.category),
      item.completed ? 'Done' : 'To do',
      csvCell(item.notes),
      item.lat != null ? String(item.lat) : '',
      item.lng != null ? String(item.lng) : '',
    ].join(','),
  );
  return [header, ...rows].join('\r\n');
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function sanitiseFilename(name: string): string {
  return name.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'list';
}
