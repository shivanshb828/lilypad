/**
 * Parses what a recruiter pastes into "Add interns": either a bare list of
 * emails separated by commas, semicolons, whitespace, or newlines, or a CSV
 * with a header row containing `email` and optionally `cohort` and `office`.
 * Pure; unit-tested in tests/unit/employer/csv.test.ts.
 */

export type ParsedInvite = { email: string; cohort: string | null; office: string | null };

export type ParseResult = {
  rows: ParsedInvite[];
  /** Tokens that did not look like an email, in input order. */
  invalid: string[];
  /** Emails that appeared more than once; only the first is kept in `rows`. */
  duplicates: string[];
  mode: "csv" | "list";
};

const EMAIL_RE = /^[^\s@,;<>()[\]]+@[^\s@,;<>()[\]]+\.[a-z]{2,}$/i;

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function cleanToken(token: string): string {
  // Strip "Name <email>" wrappers and surrounding quotes.
  const angle = token.match(/<([^>]+)>/);
  const raw = angle?.[1] ?? token;
  return raw
    .replace(/^["']+|["']+$/g, "")
    .trim()
    .toLowerCase();
}

export function parseInviteInput(text: string): ParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: ParsedInvite[] = [];
  const invalid: string[] = [];
  const duplicates: string[] = [];
  const seen = new Set<string>();

  const push = (email: string, cohort: string | null, office: string | null, original: string) => {
    if (!isEmail(email)) {
      invalid.push(original);
      return;
    }
    if (seen.has(email)) {
      duplicates.push(email);
      return;
    }
    seen.add(email);
    rows.push({ email, cohort: cohort || null, office: office || null });
  };

  const header = lines[0] ? splitCsvLine(lines[0]).map((h) => h.toLowerCase()) : [];
  const emailCol = header.indexOf("email");
  const isCsv = emailCol !== -1 && !isEmail(lines[0] ?? "");

  if (isCsv) {
    const cohortCol = header.indexOf("cohort");
    const officeCol = header.indexOf("office");
    for (const line of lines.slice(1)) {
      const cells = splitCsvLine(line);
      const email = cleanToken(cells[emailCol] ?? "");
      push(
        email,
        cohortCol >= 0 ? (cells[cohortCol] ?? "") : null,
        officeCol >= 0 ? (cells[officeCol] ?? "") : null,
        cells[emailCol] ?? line,
      );
    }
    return { rows, invalid, duplicates, mode: "csv" };
  }

  for (const line of lines) {
    for (const token of line.split(/[,;\s]+/)) {
      if (!token) continue;
      push(cleanToken(token), null, null, token);
    }
  }
  return { rows, invalid, duplicates, mode: "list" };
}
