import { describe, expect, it } from 'vitest';
import { collectAllSubmissions, csvCell, matchesSearch, submissionsToCsv } from './submissionsCsv';

describe('csvCell', () => {
  it('quotes commas, quotes and new lines', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('one\ntwo')).toBe('"one\ntwo"');
    expect(csvCell(null)).toBe('');
    expect(csvCell(0)).toBe('0');
    expect(csvCell({ a: 1 })).toBe('"{""a"":1}"');
  });

  it('keeps values that start like a formula as text', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('+91 98765')).toBe("'+91 98765");
    expect(csvCell('-5')).toBe("'-5");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(csvCell('\t=1')).toBe('"\'\t=1"');
    expect(csvCell('\r=1')).toBe('"\'\r=1"');
    expect(csvCell('=HYPERLINK("https://x.example","a")')).toBe('"\'=HYPERLINK(""https://x.example"",""a"")"');
    expect(csvCell('a=b')).toBe('a=b');
  });
});

describe('submissionsToCsv', () => {
  it('gives every form field a column, and guards visitor-chosen field names too', () => {
    const csv = submissionsToCsv([
      {
        id: '1',
        status: 'unread',
        createdAt: '2026-12-25T00:00:00.000Z',
        form_name: 'Book',
        website: { name: 'Acme' },
        data: { email: 'a@example.org', visit_date: '2027-01-05', website: 'https://a.example' },
      },
      { id: '2', status: 'read', createdAt: '2026-12-24T00:00:00.000Z', data: { email: 'b@example.org', '=x': 'y' } },
    ]);
    expect(csv.split('\r\n')).toEqual([
      "Submitted at,Website,Form,Status,email,visit_date,website,'=x",
      '2026-12-25T00:00:00.000Z,Acme,Book,unread,a@example.org,2027-01-05,https://a.example,',
      '2026-12-24T00:00:00.000Z,,,read,b@example.org,,,y',
    ]);
  });

  it('falls back to the standard fields when the raw fields are missing', () => {
    const csv = submissionsToCsv([{ id: '1', name: 'A', email: 'a@example.org', subject: '', message: 'Hi' }]);
    expect(csv.split('\r\n')[0]).toBe('Submitted at,Website,Form,Status,name,email,subject,message');
    expect(csv.split('\r\n')[1]).toBe(',,,,A,a@example.org,,Hi');
  });
});

describe('collectAllSubmissions', () => {
  it('reads every page and keeps a repeated row once', async () => {
    const pages = [[{ id: '1' }, { id: '2' }], [{ id: '2' }, { id: '3' }], [{ id: '4' }]];
    const asked: number[] = [];
    const rows = await collectAllSubmissions(async (page) => {
      asked.push(page);
      return { data: pages[page - 1], pagination: { totalPages: 3 } };
    });
    expect(asked).toEqual([1, 2, 3]);
    expect(rows.map((row) => row.id)).toEqual(['1', '2', '3', '4']);
  });

  it('stops after one request when there is nothing to page', async () => {
    let calls = 0;
    const rows = await collectAllSubmissions(async () => {
      calls += 1;
      return { data: [], pagination: { totalPages: 0 } };
    });
    expect(calls).toBe(1);
    expect(rows).toEqual([]);
  });
});

describe('matchesSearch', () => {
  it('matches any text field without regard to case, and an empty search matches all', () => {
    expect(matchesSearch({ id: '1', email: 'Visitor@Example.org' }, 'visitor')).toBe(true);
    expect(matchesSearch({ id: '1', message: 'Hello' }, 'bye')).toBe(false);
    expect(matchesSearch({ id: '1' }, '')).toBe(true);
  });
});
