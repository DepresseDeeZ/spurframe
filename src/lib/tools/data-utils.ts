// Pure, offline browser data parsing, transformation, schema, query, and statistics engine.

export function parseDelimited(input: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

export function stringifyDelimited(rows: string[][], delimiter = ","): string {
  const esc = (val: string) => {
    const s = String(val ?? "");
    if (s.includes(delimiter) || s.includes('"') || s.includes("\n") || s.includes("\r")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return rows.map((r) => r.map(esc).join(delimiter)).join("\n");
}

export interface CsvValidationIssue {
  line: number;
  message: string;
}

export function validateCsv(input: string, delimiter = ","): {
  valid: boolean;
  rowCount: number;
  columnCount: number;
  issues: CsvValidationIssue[];
} {
  if (!input.trim()) {
    return { valid: false, rowCount: 0, columnCount: 0, issues: [{ line: 1, message: "CSV input is empty." }] };
  }
  const issues: CsvValidationIssue[] = [];
  let inQuotes = false;
  let line = 1;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '"') {
      if (inQuotes && input[i + 1] === '"') i++;
      else inQuotes = !inQuotes;
    } else if (ch === "\n") {
      line++;
    }
  }
  if (inQuotes) {
    issues.push({ line, message: "Unclosed double quote detected before end of file." });
  }
  const rows = parseDelimited(input, delimiter);
  const expected = rows[0]?.length ?? 0;
  rows.forEach((r, idx) => {
    if (r.length !== expected) {
      issues.push({
        line: idx + 1,
        message: `Expected ${expected} column(s), found ${r.length}.`,
      });
    }
  });
  return {
    valid: issues.length === 0,
    rowCount: rows.length,
    columnCount: expected,
    issues,
  };
}

export interface ColumnProfile {
  name: string;
  nonEmpty: number;
  missing: number;
  distinct: number;
  inferredType: "number" | "boolean" | "text" | "empty";
  min?: number;
  max?: number;
  mean?: number;
}

export function profileCsv(rows: string[][]): {
  rowCount: number;
  columnCount: number;
  columns: ColumnProfile[];
} {
  if (rows.length === 0) return { rowCount: 0, columnCount: 0, columns: [] };
  const headers = rows[0];
  const body = rows.slice(1);
  const columns: ColumnProfile[] = headers.map((header, colIdx) => {
    const vals = body.map((r) => (r[colIdx] ?? "").trim());
    const nonEmptyVals = vals.filter((v) => v !== "");
    const missing = vals.length - nonEmptyVals.length;
    const distinct = new Set(nonEmptyVals).size;

    const nums = nonEmptyVals.map(Number).filter((n) => Number.isFinite(n));
    const isNum = nonEmptyVals.length > 0 && nums.length === nonEmptyVals.length;
    const isBool =
      nonEmptyVals.length > 0 &&
      nonEmptyVals.every((v) => v.toLowerCase() === "true" || v.toLowerCase() === "false");

    let inferredType: ColumnProfile["inferredType"] = "text";
    if (nonEmptyVals.length === 0) inferredType = "empty";
    else if (isNum) inferredType = "number";
    else if (isBool) inferredType = "boolean";

    const profile: ColumnProfile = {
      name: header || `col_${colIdx + 1}`,
      nonEmpty: nonEmptyVals.length,
      missing,
      distinct,
      inferredType,
    };
    if (isNum && nums.length > 0) {
      profile.min = Math.min(...nums);
      profile.max = Math.max(...nums);
      profile.mean = Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(4));
    }
    return profile;
  });
  return { rowCount: body.length, columnCount: headers.length, columns };
}

export function cleanCsvRows(
  rows: string[][],
  opts: { trim: boolean; caseMode: "none" | "lower" | "upper"; dropBlankRows: boolean },
): string[][] {
  const transform = (cell: string, isHeader: boolean) => {
    let v = opts.trim ? cell.trim().replace(/\s+/g, " ") : cell;
    if (!isHeader) {
      if (opts.caseMode === "lower") v = v.toLowerCase();
      if (opts.caseMode === "upper") v = v.toUpperCase();
    }
    return v;
  };
  return rows
    .map((r, rIdx) => r.map((c) => transform(c, rIdx === 0)))
    .filter((r, rIdx) => rIdx === 0 || !opts.dropBlankRows || r.some((c) => c.trim() !== ""));
}

export function dedupeCsvRows(
  rows: string[][],
  keyColIndex: number | "all",
): { rows: string[][]; removed: number } {
  if (rows.length <= 1) return { rows, removed: 0 };
  const [header, ...body] = rows;
  const seen = new Set<string>();
  const kept: string[][] = [header];
  let removed = 0;

  for (const r of body) {
    const key = keyColIndex === "all" ? JSON.stringify(r) : (r[keyColIndex] ?? "").trim();
    if (seen.has(key)) {
      removed++;
    } else {
      seen.add(key);
      kept.push(r);
    }
  }
  return { rows: kept, removed };
}

export function handleMissingCsvCells(
  rows: string[][],
  mode: "drop" | "fill",
  fillValue: string,
): { rows: string[][]; affected: number } {
  if (rows.length <= 1) return { rows, affected: 0 };
  const [header, ...body] = rows;
  let affected = 0;
  if (mode === "drop") {
    const kept = body.filter((r) => {
      const hasMissing = header.some((_, i) => !(r[i] ?? "").trim());
      if (hasMissing) affected++;
      return !hasMissing;
    });
    return { rows: [header, ...kept], affected };
  }
  const filled = body.map((r) =>
    header.map((_, i) => {
      const cell = r[i] ?? "";
      if (!cell.trim()) {
        affected++;
        return fillValue;
      }
      return cell;
    }),
  );
  return { rows: [header, ...filled], affected };
}

export function splitCsvColumn(
  rows: string[][],
  colIndex: number,
  separator: string,
): string[][] {
  if (rows.length === 0) return rows;
  const sep = separator || " ";
  const bodySplits = rows.slice(1).map((r) => (r[colIndex] ?? "").split(sep));
  const maxParts = Math.max(2, ...bodySplits.map((parts) => parts.length));
  const baseName = rows[0][colIndex] || `col_${colIndex + 1}`;
  const header = [
    ...rows[0].slice(0, colIndex),
    ...Array.from({ length: maxParts }, (_, k) => `${baseName}_${k + 1}`),
    ...rows[0].slice(colIndex + 1),
  ];
  const nextBody = rows.slice(1).map((r, rIdx) => {
    const parts = bodySplits[rIdx];
    const padded = Array.from({ length: maxParts }, (_, k) => (parts[k] ?? "").trim());
    return [...r.slice(0, colIndex), ...padded, ...r.slice(colIndex + 1)];
  });
  return [header, ...nextBody];
}

export function mergeCsvColumns(
  rows: string[][],
  indices: number[],
  separator: string,
  newHeader: string,
): string[][] {
  if (rows.length === 0 || indices.length === 0) return rows;
  const chosen = new Set(indices);
  const keepIndices = rows[0].map((_, i) => i).filter((i) => !chosen.has(i));
  const header = [...keepIndices.map((i) => rows[0][i]), newHeader || "merged"];
  const body = rows.slice(1).map((r) => {
    const mergedVal = indices.map((i) => (r[i] ?? "").trim()).filter(Boolean).join(separator);
    return [...keepIndices.map((i) => r[i] ?? ""), mergedVal];
  });
  return [header, ...body];
}

export function sortAndFilterCsv(
  rows: string[][],
  colIndex: number,
  direction: "asc" | "desc",
  filterQuery: string,
): string[][] {
  if (rows.length <= 1) return rows;
  const [header, ...body] = rows;
  const q = filterQuery.trim().toLowerCase();
  const filtered = q
    ? body.filter((r) => (r[colIndex] ?? "").toLowerCase().includes(q))
    : body;
  const sorted = [...filtered].sort((a, b) => {
    const va = (a[colIndex] ?? "").trim();
    const vb = (b[colIndex] ?? "").trim();
    const na = Number(va);
    const nb = Number(vb);
    const cmp =
      va !== "" && vb !== "" && Number.isFinite(na) && Number.isFinite(nb)
        ? na - nb
        : va.localeCompare(vb, undefined, { numeric: true });
    return direction === "asc" ? cmp : -cmp;
  });
  return [header, ...sorted];
}

function sqlIdent(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9_]/g, "_").replace(/^(\d)/, "_$1");
  return clean || "col";
}

function sqlLiteral(val: unknown): string {
  if (val === null || val === undefined || val === "") return "NULL";
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  const str = typeof val === "object" ? JSON.stringify(val) : String(val);
  return `'${str.replace(/'/g, "''")}'`;
}

export function rowsToSql(rows: string[][], tableName = "dataset"): string {
  if (rows.length === 0) return "";
  const tbl = sqlIdent(tableName);
  const cols = rows[0].map((c, idx) => sqlIdent(c || `col_${idx + 1}`));
  const body = rows.slice(1);
  const colDefs = cols.map((col, idx) => {
    const nonEmpty = body.map((r) => (r[idx] ?? "").trim()).filter(Boolean);
    const isNum = nonEmpty.length > 0 && nonEmpty.every((v) => Number.isFinite(Number(v)));
    return `  ${col} ${isNum ? "NUMERIC" : "TEXT"}`;
  });
  const createStmt = `CREATE TABLE ${tbl} (\n${colDefs.join(",\n")}\n);`;
  const inserts = body.map((r) => {
    const vals = cols.map((_, idx) => {
      const raw = r[idx] ?? "";
      if (raw.trim() === "") return "NULL";
      const n = Number(raw);
      return Number.isFinite(n) && raw.trim() !== "" ? String(n) : sqlLiteral(raw);
    });
    return `INSERT INTO ${tbl} (${cols.join(", ")}) VALUES (${vals.join(", ")});`;
  });
  return [createStmt, "", ...inserts].join("\n");
}

export function jsonToSql(rawJson: string, tableName = "records"): string {
  const parsed: unknown = JSON.parse(rawJson);
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  const objects: Array<Record<string, unknown>> = arr.map((item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? (item as Record<string, unknown>)
      : ({ value: item } as Record<string, unknown>),
  );
  if (objects.length === 0) return "";
  const cols = Array.from(new Set(objects.flatMap((o) => Object.keys(o))));
  const safeCols = cols.map(sqlIdent);
  const tbl = sqlIdent(tableName);
  const colDefs = safeCols.map((sc, i) => {
    const origKey = cols[i];
    const sample = objects.map((o) => o[origKey]).find((v) => v !== null && v !== undefined);
    const sqlType =
      typeof sample === "number"
        ? "NUMERIC"
        : typeof sample === "boolean"
          ? "BOOLEAN"
          : "TEXT";
    return `  ${sc} ${sqlType}`;
  });
  const createStmt = `CREATE TABLE ${tbl} (\n${colDefs.join(",\n")}\n);`;
  const inserts = objects.map((o) => {
    const vals = cols.map((k) => sqlLiteral(o[k]));
    return `INSERT INTO ${tbl} (${safeCols.join(", ")}) VALUES (${vals.join(", ")});`;
  });
  return [createStmt, "", ...inserts].join("\n");
}

export function jsonToCsvText(rawJson: string, delimiter = ","): string {
  const parsed: unknown = JSON.parse(rawJson);
  const list = Array.isArray(parsed) ? parsed : [parsed];
  const flatRows: Array<Record<string, unknown>> = list.map((item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? flattenJsonValue(item)
      : ({ value: item } as Record<string, unknown>),
  );
  const headers = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r))));
  const table = [
    headers,
    ...flatRows.map((r) =>
      headers.map((h) => {
        const v = r[h];
        return v === null || v === undefined ? "" : String(v);
      }),
    ),
  ];
  return stringifyDelimited(table, delimiter);
}

export function flattenJsonValue(val: unknown, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (val === null || typeof val !== "object") {
    out[prefix || "value"] = val;
    return out;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) {
      out[prefix || "value"] = "[]";
      return out;
    }
    val.forEach((item, idx) => {
      const nextKey = prefix ? `${prefix}.${idx}` : String(idx);
      Object.assign(out, flattenJsonValue(item, nextKey));
    });
    return out;
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0 && prefix) {
    out[prefix] = "{}";
    return out;
  }
  for (const [k, v] of entries) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") {
      Object.assign(out, flattenJsonValue(v, nextKey));
    } else {
      out[nextKey] = v;
    }
  }
  return out;
}

export function unflattenJsonObject(flat: Record<string, unknown>): unknown {
  const root: Record<string, unknown> = {};
  for (const [compoundKey, value] of Object.entries(flat)) {
    const parts = compoundKey.split(".");
    let cur: Record<string, unknown> | unknown[] = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const nextIsIndex = !isLast && /^\d+$/.test(parts[i + 1]);
      if (isLast) {
        (cur as Record<string, unknown>)[part] = value;
      } else {
        const container = cur as Record<string, unknown>;
        if (!container[part] || typeof container[part] !== "object") {
          container[part] = nextIsIndex ? [] : {};
        }
        cur = container[part] as Record<string, unknown>;
      }
    }
  }
  return normalizeArrayContainers(root);
}

function normalizeArrayContainers(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(normalizeArrayContainers);
  if (node && typeof node === "object") {
    const obj = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) out[k] = normalizeArrayContainers(v);
    return out;
  }
  return node;
}

export function sortJsonKeys(val: unknown, descending = false): unknown {
  if (Array.isArray(val)) return val.map((item) => sortJsonKeys(item, descending));
  if (val && typeof val === "object") {
    const keys = Object.keys(val as Record<string, unknown>).sort((a, b) =>
      descending ? b.localeCompare(a) : a.localeCompare(b),
    );
    const out: Record<string, unknown> = {};
    for (const k of keys) {
      out[k] = sortJsonKeys((val as Record<string, unknown>)[k], descending);
    }
    return out;
  }
  return val;
}

export interface JsonDiffEntry {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
}

export function diffJson(left: unknown, right: unknown, path = "$"): JsonDiffEntry[] {
  if (Object.is(left, right)) return [];
  if (
    left === null ||
    right === null ||
    typeof left !== "object" ||
    typeof right !== "object" ||
    Array.isArray(left) !== Array.isArray(right)
  ) {
    return [{ path, kind: "changed", before: left, after: right }];
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    const diffs: JsonDiffEntry[] = [];
    const maxLen = Math.max(left.length, right.length);
    for (let i = 0; i < maxLen; i++) {
      if (i >= left.length) diffs.push({ path: `${path}[${i}]`, kind: "added", after: right[i] });
      else if (i >= right.length) diffs.push({ path: `${path}[${i}]`, kind: "removed", before: left[i] });
      else diffs.push(...diffJson(left[i], right[i], `${path}[${i}]`));
    }
    return diffs;
  }

  const lObj = left as Record<string, unknown>;
  const rObj = right as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(lObj), ...Object.keys(rObj)])).sort();
  const diffs: JsonDiffEntry[] = [];
  for (const k of keys) {
    const p = `${path}.${k}`;
    if (!(k in lObj)) diffs.push({ path: p, kind: "added", after: rObj[k] });
    else if (!(k in rObj)) diffs.push({ path: p, kind: "removed", before: lObj[k] });
    else diffs.push(...diffJson(lObj[k], rObj[k], p));
  }
  return diffs;
}

export function validateJsonWithLocation(raw: string): {
  valid: boolean;
  message: string;
  line?: number;
  column?: number;
  parsed?: unknown;
} {
  try {
    const parsed = JSON.parse(raw);
    return { valid: true, message: "Valid JSON.", parsed };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid JSON.";
    const posMatch = msg.match(/position\s+(\d+)/i);
    if (posMatch) {
      const idx = Number(posMatch[1]);
      const slice = raw.slice(0, idx);
      const lines = slice.split("\n");
      return {
        valid: false,
        message: msg,
        line: lines.length,
        column: lines[lines.length - 1].length + 1,
      };
    }
    return { valid: false, message: msg };
  }
}

export function inferJsonSchema(val: unknown): Record<string, unknown> {
  if (val === null) return { type: "null" };
  if (Array.isArray(val)) {
    return {
      type: "array",
      items: val.length > 0 ? inferJsonSchema(val[0]) : {},
    };
  }
  if (typeof val === "object") {
    const entries = Object.entries(val as Record<string, unknown>);
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of entries) {
      properties[k] = inferJsonSchema(v);
      required.push(k);
    }
    return { type: "object", properties, required };
  }
  if (typeof val === "number") {
    return { type: Number.isInteger(val) ? "integer" : "number" };
  }
  return { type: typeof val };
}

export function validateAgainstSchema(
  val: unknown,
  schema: Record<string, unknown>,
  path = "$",
): string[] {
  const errors: string[] = [];
  const expectedType = schema.type as string | undefined;
  if (expectedType) {
    const actualType =
      val === null ? "null" : Array.isArray(val) ? "array" : typeof val;
    const typeMatches =
      expectedType === "integer"
        ? typeof val === "number" && Number.isInteger(val)
        : actualType === expectedType || (expectedType === "number" && actualType === "number");
    if (!typeMatches) {
      errors.push(`${path}: expected type "${expectedType}", got "${actualType}".`);
      return errors;
    }
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((e) => Object.is(e, val))) {
    errors.push(`${path}: value not in allowed enum.`);
  }
  if (typeof val === "string") {
    if (typeof schema.minLength === "number" && val.length < schema.minLength) {
      errors.push(`${path}: length < minLength (${schema.minLength}).`);
    }
    if (typeof schema.maxLength === "number" && val.length > schema.maxLength) {
      errors.push(`${path}: length > maxLength (${schema.maxLength}).`);
    }
  }
  if (typeof val === "number") {
    if (typeof schema.minimum === "number" && val < schema.minimum) {
      errors.push(`${path}: ${val} < minimum (${schema.minimum}).`);
    }
    if (typeof schema.maximum === "number" && val > schema.maximum) {
      errors.push(`${path}: ${val} > maximum (${schema.maximum}).`);
    }
  }
  if (val && typeof val === "object" && !Array.isArray(val)) {
    const obj = val as Record<string, unknown>;
    if (Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (typeof key === "string" && !(key in obj)) {
          errors.push(`${path}.${key}: missing required property.`);
        }
      }
    }
    const props = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
    for (const [k, subSchema] of Object.entries(props)) {
      if (k in obj && subSchema && typeof subSchema === "object") {
        errors.push(...validateAgainstSchema(obj[k], subSchema, `${path}.${k}`));
      }
    }
  }
  if (Array.isArray(val) && schema.items && typeof schema.items === "object") {
    const itemSchema = schema.items as Record<string, unknown>;
    val.forEach((item, idx) => {
      errors.push(...validateAgainstSchema(item, itemSchema, `${path}[${idx}]`));
    });
  }
  return errors;
}

export function queryJsonPath(doc: unknown, expr: string): unknown[] {
  const clean = expr.trim();
  if (!clean.startsWith("$")) {
    throw new Error("JSONPath expression must start with '$'.");
  }
  if (clean === "$") return [doc];

  const tokens: Array<{ deep: boolean; key: string }> = [];
  let i = 1;
  while (i < clean.length) {
    if (clean[i] === "." && clean[i + 1] === ".") {
      i += 2;
      const end = clean.slice(i).search(/[.\[]/);
      const key = end === -1 ? clean.slice(i) : clean.slice(i, i + end);
      tokens.push({ deep: true, key });
      i += key.length;
    } else if (clean[i] === ".") {
      i += 1;
      const end = clean.slice(i).search(/[.\[]/);
      const key = end === -1 ? clean.slice(i) : clean.slice(i, i + end);
      tokens.push({ deep: false, key });
      i += key.length;
    } else if (clean[i] === "[") {
      const close = clean.indexOf("]", i);
      if (close === -1) throw new Error("Unclosed '[' in JSONPath expression.");
      const inside = clean.slice(i + 1, close).trim().replace(/^['"]|['"]$/g, "");
      tokens.push({ deep: false, key: `[${inside}]` });
      i = close + 1;
    } else {
      throw new Error(`Unexpected token near "${clean.slice(i)}".`);
    }
  }

  let current: unknown[] = [doc];
  const collectDeep = (node: unknown, key: string): unknown[] => {
    const found: unknown[] = [];
    if (Array.isArray(node)) {
      node.forEach((child) => found.push(...collectDeep(child, key)));
    } else if (node && typeof node === "object") {
      const obj = node as Record<string, unknown>;
      if (key === "*") {
        found.push(...Object.values(obj));
      } else if (key in obj) {
        found.push(obj[key]);
      }
      for (const child of Object.values(obj)) {
        found.push(...collectDeep(child, key));
      }
    }
    return found;
  };

  for (const tok of tokens) {
    const next: unknown[] = [];
    if (tok.deep) {
      current.forEach((n) => next.push(...collectDeep(n, tok.key)));
      current = next;
      continue;
    }
    if (tok.key.startsWith("[") && tok.key.endsWith("]")) {
      const inner = tok.key.slice(1, -1);
      for (const node of current) {
        if (inner === "*") {
          if (Array.isArray(node)) next.push(...node);
          else if (node && typeof node === "object") next.push(...Object.values(node));
        } else if (/^-?\d+$/.test(inner) && Array.isArray(node)) {
          const idx = Number(inner) < 0 ? node.length + Number(inner) : Number(inner);
          if (idx >= 0 && idx < node.length) next.push(node[idx]);
        } else if (node && typeof node === "object" && !Array.isArray(node)) {
          const obj = node as Record<string, unknown>;
          if (inner in obj) next.push(obj[inner]);
        }
      }
      current = next;
      continue;
    }
    for (const node of current) {
      if (tok.key === "*") {
        if (Array.isArray(node)) next.push(...node);
        else if (node && typeof node === "object") next.push(...Object.values(node));
      } else if (node && typeof node === "object" && !Array.isArray(node)) {
        const obj = node as Record<string, unknown>;
        if (tok.key in obj) next.push(obj[tok.key]);
      }
    }
    current = next;
  }

  return current;
}

export function jsonToTypeScript(val: unknown, rootName = "Root"): string {
  const defs: string[] = [];
  const seen = new Set<string>();

  const toPascal = (s: string) =>
    s
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join("") || "Item";

  const inferType = (node: unknown, nameHint: string): string => {
    if (node === null) return "null";
    if (Array.isArray(node)) {
      if (node.length === 0) return "unknown[]";
      const types = Array.from(new Set(node.map((item) => inferType(item, `${nameHint}Item`))));
      return types.length === 1 ? `${types[0]}[]` : `Array<${types.join(" | ")}>`;
    }
    if (typeof node === "object") {
      const iface = toPascal(nameHint);
      if (!seen.has(iface)) {
        seen.add(iface);
        const lines = Object.entries(node as Record<string, unknown>).map(([k, v]) => {
          const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${safeKey}: ${inferType(v, `${iface}${toPascal(k)}`)};`;
        });
        defs.push(`export interface ${iface} {\n${lines.join("\n")}\n}`);
      }
      return iface;
    }
    return typeof node;
  };

  const rootType = inferType(val, rootName);
  if (!seen.has(toPascal(rootName))) {
    defs.unshift(`export type ${toPascal(rootName)} = ${rootType};`);
  }
  return defs.join("\n\n");
}

function parseYamlScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === "" || s === "null" || s === "~") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s.startsWith("[") && s.endsWith("]")) {
    return s
      .slice(1, -1)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map(parseYamlScalar);
  }
  return s;
}

export function yamlToJson(yamlText: string): unknown {
  const lines = yamlText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+#.*$/, ""))
    .filter((line) => line.trim() !== "" && !line.trim().startsWith("#") && line.trim() !== "---");

  let index = 0;

  function parseBlock(minIndent: number): unknown {
    if (index >= lines.length) return {};
    const firstTrim = lines[index].trim();
    if (firstTrim.startsWith("- ")) {
      const arr: unknown[] = [];
      while (index < lines.length) {
        const line = lines[index];
        const indent = line.search(/\S/);
        if (indent < minIndent) break;
        const trim = line.trim();
        if (!trim.startsWith("- ")) break;
        const rest = trim.slice(2).trim();
        index++;
        if (!rest) {
          arr.push(parseBlock(indent + 1));
        } else if (/^[^:]+:\s*(.*)$/.test(rest)) {
          const obj: Record<string, unknown> = {};
          const m = rest.match(/^([^:]+):\s*(.*)$/)!;
          obj[m[1].trim()] = m[2] ? parseYamlScalar(m[2]) : parseBlock(indent + 3);
          while (index < lines.length && lines[index].search(/\S/) > indent && !lines[index].trim().startsWith("- ")) {
            const subLine = lines[index];
            const subIndent = subLine.search(/\S/);
            const subMatch = subLine.trim().match(/^([^:]+):\s*(.*)$/);
            if (!subMatch) {
              index++;
              continue;
            }
            index++;
            obj[subMatch[1].trim()] = subMatch[2]
              ? parseYamlScalar(subMatch[2])
              : parseBlock(subIndent + 1);
          }
          arr.push(obj);
        } else {
          arr.push(parseYamlScalar(rest));
        }
      }
      return arr;
    }

    const obj: Record<string, unknown> = {};
    while (index < lines.length) {
      const line = lines[index];
      const indent = line.search(/\S/);
      if (indent < minIndent) break;
      const trim = line.trim();
      if (trim.startsWith("- ")) break;
      const match = trim.match(/^([^:]+):\s*(.*)$/);
      if (!match) {
        index++;
        continue;
      }
      const key = match[1].trim().replace(/^['"]|['"]$/g, "");
      const valRaw = match[2];
      index++;
      if (valRaw !== "") {
        obj[key] = parseYamlScalar(valRaw);
      } else {
        const nextIndent = index < lines.length ? lines[index].search(/\S/) : -1;
        obj[key] = nextIndent > indent ? parseBlock(nextIndent) : null;
      }
    }
    return obj;
  }

  return parseBlock(0);
}

export function jsonToYaml(val: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (val === null || val === undefined) return "null";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  if (typeof val === "string") {
    if (
      val === "" ||
      /[:#\n\r]|^\s|\s$/.test(val) ||
      /^(true|false|null|\d+(\.\d+)?)$/.test(val)
    ) {
      return JSON.stringify(val);
    }
    return val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "[]";
    return val
      .map((item) => {
        if (item !== null && typeof item === "object") {
          const inner = jsonToYaml(item, indent + 1);
          return `${pad}- ${inner.trimStart()}`;
        }
        return `${pad}- ${jsonToYaml(item, indent + 1)}`;
      })
      .join("\n");
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  return entries
    .map(([k, v]) => {
      if (v !== null && typeof v === "object" && (!Array.isArray(v) || v.length > 0) && (!(typeof v === "object" && !Array.isArray(v)) || Object.keys(v).length > 0)) {
        return `${pad}${k}:\n${jsonToYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${jsonToYaml(v, indent + 1)}`;
    })
    .join("\n");
}

export interface NumericStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: string;
  min: number;
  max: number;
  range: number;
  varianceSample: number;
  variancePopulation: number;
  stdDevSample: number;
  stdDevPopulation: number;
  q1: number;
  q3: number;
  iqr: number;
}

export function computePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const clamped = Math.max(0, Math.min(100, p));
  const pos = (clamped / 100) * (sorted.length - 1);
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (pos - lower);
}

export function computeNumericStats(rawText: string): NumericStats | null {
  const nums = rawText
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;

  const sorted = [...nums].sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / count;
  const median = computePercentile(sorted, 50);

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const n of sorted) {
    const f = (freq.get(n) ?? 0) + 1;
    freq.set(n, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = Array.from(freq.entries())
    .filter(([, f]) => f === maxFreq && maxFreq > 1)
    .map(([v]) => v);

  const sqDiffs = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const variancePopulation = sqDiffs / count;
  const varianceSample = count > 1 ? sqDiffs / (count - 1) : 0;
  const q1 = computePercentile(sorted, 25);
  const q3 = computePercentile(sorted, 75);

  return {
    count,
    sum,
    mean,
    median,
    mode: modes.length > 0 ? modes.join(", ") : "No repeated value",
    min: sorted[0],
    max: sorted[count - 1],
    range: sorted[count - 1] - sorted[0],
    varianceSample,
    variancePopulation,
    stdDevSample: Math.sqrt(varianceSample),
    stdDevPopulation: Math.sqrt(variancePopulation),
    q1,
    q3,
    iqr: q3 - q1,
  };
}

const FIRST_NAMES = ["Aria", "Mateo", "Nadia", "Liam", "Sora", "Elena", "Julian", "Kira", "Devon", "Mila"];
const LAST_NAMES = ["Patel", "Reyes", "Keller", "Sato", "Novak", "Mercer", "Alvarez", "Brooks", "Chen", "Lind"];
const CITIES = ["Zurich", "Austin", "Toronto", "Kyoto", "Berlin", "Lisbon", "Melbourne", "Seattle"];
const COMPANIES = ["Northstar Labs", "Fieldline IO", "Veridian Works", "Kinetic Loom", "Atlas Telemetry"];

export type MockFieldType = "id" | "name" | "email" | "city" | "company" | "price" | "date" | "boolean";

export function generateMockRecords(
  fields: MockFieldType[],
  rowCount: number,
  seed = 1,
): Array<Record<string, string | number | boolean>> {
  const safeCount = Math.max(1, Math.min(200, rowCount));
  let state = seed >>> 0 || 1;
  const nextInt = (max: number) => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state % max;
  };

  return Array.from({ length: safeCount }, (_, idx) => {
    const first = FIRST_NAMES[nextInt(FIRST_NAMES.length)];
    const last = LAST_NAMES[nextInt(LAST_NAMES.length)];
    const row: Record<string, string | number | boolean> = {};
    for (const f of fields) {
      switch (f) {
        case "id":
          row.id = idx + 1;
          break;
        case "name":
          row.name = `${first} ${last}`;
          break;
        case "email":
          row.email = `${first.toLowerCase()}.${last.toLowerCase()}${idx + 1}@example.com`;
          break;
        case "city":
          row.city = CITIES[nextInt(CITIES.length)];
          break;
        case "company":
          row.company = COMPANIES[nextInt(COMPANIES.length)];
          break;
        case "price":
          row.price = Number((12 + nextInt(480) + nextInt(99) / 100).toFixed(2));
          break;
        case "date": {
          const month = String((idx % 12) + 1).padStart(2, "0");
          const day = String(((idx * 3) % 28) + 1).padStart(2, "0");
          row.date = `2026-${month}-${day}`;
          break;
        }
        case "boolean":
          row.active = nextInt(2) === 1;
          break;
      }
    }
    return row;
  });
}
