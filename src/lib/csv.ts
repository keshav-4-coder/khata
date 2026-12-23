type Cell = string | number | null | undefined;

function escapeCell(value: Cell): string {
  let text = String(value ?? "");
  // A name such as "=HYPERLINK(...)" would run as a formula in Excel.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The leading BOM makes Excel read Nepali names correctly. */
export const toCsv = (rows: Cell[][]) =>
  "\uFEFF" + rows.map((row) => row.map(escapeCell).join(",")).join("\r\n") + "\r\n";
