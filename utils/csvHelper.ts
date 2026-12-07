import fs from 'fs';
import path from 'path';
import { todayIso } from './testData';

export const OUTPUT_DIR = path.resolve(__dirname, '..', 'output');

/** Builds the CSV file path: output/self_statement_<YYYY-MM-DD>.csv */
export function selfStatementCsvPath(date: string = todayIso()): string {
  return path.join(OUTPUT_DIR, `self_statement_${date}.csv`);
}

function escapeCsv(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Writes rows to a CSV file. The first line holds the headers. */
export function writeCsv(filePath: string, headers: string[], rows: Record<string, string>[]): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines = [headers.map(escapeCsv).join(',')];
  for (const row of rows) lines.push(headers.map((h) => escapeCsv(row[h] ?? '')).join(','));
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf-8');
}

/** Reads a CSV file written by writeCsv back into rows. */
export function readCsv(filePath: string): { headers: string[]; rows: Record<string, string>[] } {
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const [headerLine, ...rest] = fs.readFileSync(filePath, 'utf-8').trim().split('\n');
  const headers = parseLine(headerLine);
  const rows = rest.map((l) => {
    const cells = parseLine(l);
    return Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? '']));
  });
  return { headers, rows };
}
