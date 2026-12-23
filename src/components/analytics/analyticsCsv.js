function csvCell(value) {
  if (value == null) return '';
  let text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Keep spreadsheet applications from interpreting text as a formula.
  if (typeof value === 'string' && /^(?:[\t\r\n]|\s*[=+@-])/.test(text)) {
    text = "'" + text;
  }
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function resultToCsv({ fields, rows }) {
  if ((!Array.isArray(fields) && fields !== null) || (!Array.isArray(rows) && rows !== null)) {
    throw new Error('Invalid CSV export response.');
  }
  return (
    [
      (fields || []).map((field) => csvCell(field.name)).join(','),
      ...(rows || []).map((row) => row.map(csvCell).join(','))
    ].join('\r\n') + '\r\n'
  );
}

export function downloadResultCsv(name, result) {
  const filename = (name || 'results').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'results';
  const url = URL.createObjectURL(
    new Blob(['\ufeff', resultToCsv(result)], { type: 'text/csv;charset=utf-8' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = filename + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function collectSnapshotResult(analytics, id, table, sql = '') {
  let offset = 0;
  let fields;
  const rows = [];
  for (;;) {
    const page = await analytics.querySnapshot(id, { table, sql, offset, limit: 100 });
    if (
      !Array.isArray(page.result?.fields) ||
      (!Array.isArray(page.result?.rows) && page.result?.rows !== null)
    ) {
      throw new Error('Invalid snapshot export response.');
    }
    if (!fields) fields = page.result.fields;
    else if (JSON.stringify(fields) !== JSON.stringify(page.result.fields)) {
      throw new Error('Snapshot schema changed during export.');
    }
    rows.push(...(page.result.rows || []));
    if (!page.truncated) return { fields, rows };
    if (!Number.isInteger(page.next_offset) || page.next_offset <= offset) {
      throw new Error('Could not read the next snapshot page.');
    }
    offset = page.next_offset;
  }
}
