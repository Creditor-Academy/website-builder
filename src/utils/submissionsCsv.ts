/** A row of the Messages inbox, as returned by GET /messages. */
export interface SubmissionRow {
  id: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  status?: string;
  createdAt?: string;
  form_name?: string | null;
  website?: { id?: string; name?: string };
  /** The submitted form fields, exactly as the visitor sent them. */
  data?: Record<string, unknown>;
}

interface SubmissionPage {
  data: SubmissionRow[];
  pagination?: { totalPages?: number };
}

const toText = (value: unknown): string => {
  if (value == null) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

/**
 * One CSV cell. A value that starts with = + - @ tab or CR runs as a formula in Excel and
 * Google Sheets, and visitors choose these values, so it gets a leading quote to stay text.
 */
export function csvCell(value: unknown): string {
  const text = toText(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",;\t\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** One line per submission, with a column for every form field used by any of them. */
export function submissionsToCsv(rows: SubmissionRow[]): string {
  const records = rows.map((row) => ({
    row,
    fields: row.data ?? { name: row.name, email: row.email, subject: row.subject, message: row.message },
  }));
  const fieldNames = [...new Set(records.flatMap(({ fields }) => Object.keys(fields)))];
  const lines = [
    ['Submitted at', 'Website', 'Form', 'Status', ...fieldNames],
    ...records.map(({ row, fields }) => [
      row.createdAt,
      row.website?.name,
      row.form_name,
      row.status,
      ...fieldNames.map((name) => fields[name]),
    ]),
  ];
  return lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

/** Read every page of a list. A row that moves to the next page during the read is kept once. */
export async function collectAllSubmissions(
  fetchPage: (page: number) => Promise<SubmissionPage>,
): Promise<SubmissionRow[]> {
  const byId = new Map<string, SubmissionRow>();
  let page = 1;
  let totalPages = 1;
  do {
    const result = await fetchPage(page);
    result.data.forEach((row) => byId.set(row.id, row));
    totalPages = result.pagination?.totalPages ?? 1;
    page += 1;
  } while (page <= totalPages);
  return [...byId.values()];
}

export function matchesSearch(row: SubmissionRow, term: string): boolean {
  const needle = term.toLowerCase();
  return [row.name, row.email, row.subject, row.message].some((value) => toText(value).toLowerCase().includes(needle));
}
