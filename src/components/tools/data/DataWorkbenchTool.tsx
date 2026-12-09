"use client";

import React, { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy, Download, Plus, RotateCcw, Upload } from "lucide-react";
import {
  cleanCsvRows,
  computeNumericStats,
  computePercentile,
  dedupeCsvRows,
  diffJson,
  flattenJsonValue,
  generateMockRecords,
  handleMissingCsvCells,
  inferJsonSchema,
  jsonToCsvText,
  jsonToSql,
  jsonToTypeScript,
  jsonToYaml,
  mergeCsvColumns,
  parseDelimited,
  profileCsv,
  queryJsonPath,
  rowsToSql,
  sortAndFilterCsv,
  sortJsonKeys,
  splitCsvColumn,
  stringifyDelimited,
  unflattenJsonObject,
  validateAgainstSchema,
  validateCsv,
  validateJsonWithLocation,
  yamlToJson,
  type MockFieldType,
} from "@/lib/tools/data-utils";

const SAMPLE_CSV = [
  "id,name,department,salary,active",
  "1,Aria Patel,Engineering,128000,true",
  "2,Mateo Reyes,Design,112000,true",
  "3,Nadia Keller,Engineering,135000,false",
  "4,Liam Sato,Product,121000,true",
  "5,Nadia Keller,Engineering,135000,false",
].join("\n");

const SAMPLE_TSV = SAMPLE_CSV.replace(/,/g, "\t");

const SAMPLE_JSON = JSON.stringify(
  {
    studio: "SPURFRAME",
    version: 2,
    features: ["local", "private", "fast"],
    owner: { name: "Aria Patel", role: "Lead Engineer" },
    metrics: [
      { quarter: "Q1", revenue: 42000 },
      { quarter: "Q2", revenue: 58500 },
    ],
  },
  null,
  2,
);

const SAMPLE_JSON_ARRAY = JSON.stringify(
  [
    { id: 1, name: "Aria Patel", score: 94, active: true },
    { id: 2, name: "Mateo Reyes", score: 88, active: true },
    { id: 3, name: "Nadia Keller", score: 97, active: false },
  ],
  null,
  2,
);

const SAMPLE_YAML = [
  "studio: SPURFRAME",
  "version: 2",
  "features:",
  "  - local",
  "  - private",
  "owner:",
  "  name: Aria Patel",
  "  role: Lead Engineer",
].join("\n");

const SAMPLE_NUMS = "12, 18, 22, 25, 25, 31, 38, 42, 49, 64";

function getInitialPrimary(slug: string): string {
  if (slug === "tsv-to-csv") return SAMPLE_TSV;
  if (slug.startsWith("csv-")) {
    if (slug === "csv-missing") {
      return "id,name,city,score\n1,Aria,Zurich,95\n2,,Berlin,\n3,Liam,Toronto,89";
    }
    if (slug === "csv-split-column") {
      return "id,full_name,role\n1,Aria Patel,Engineer\n2,Mateo Reyes,Designer\n3,Liam Sato,Product";
    }
    if (slug === "csv-delimiter-converter") return SAMPLE_CSV.replace(/,/g, ";");
    return SAMPLE_CSV;
  }
  if (slug === "yaml-json") return SAMPLE_YAML;
  if (slug === "json-unflatten") {
    return JSON.stringify({ "studio.name": "SPURFRAME", "owner.name": "Aria Patel", version: 2 }, null, 2);
  }
  if (slug === "json-to-csv" || slug === "json-to-sql") return SAMPLE_JSON_ARRAY;
  if (slug === "json-escape") return 'Line one\nQuoted "value" and C:\\path';
  if (slug === "json-unescape") return '"Line one\\nQuoted \\"value\\" and C:\\\\path"';
  if (slug.startsWith("json-")) return SAMPLE_JSON;
  if (slug === "statistics-calculator" || slug === "standard-deviation" || slug === "percentile-calculator") {
    return SAMPLE_NUMS;
  }
  return SAMPLE_JSON;
}

function TreeNode({ label, value, query }: { label: string; value: unknown; query: string }) {
  const [open, setOpen] = useState(true);
  const isObj = value !== null && typeof value === "object";
  const matchesQuery =
    !query.trim() ||
    label.toLowerCase().includes(query.toLowerCase()) ||
    (!isObj && String(value).toLowerCase().includes(query.toLowerCase()));

  if (!isObj) {
    if (!matchesQuery) return null;
    return (
      <div className="flex items-baseline gap-2 py-0.5 pl-4 font-mono-tech text-xs">
        <span className="font-semibold text-[var(--accent-azure)]">{label}:</span>
        <span className="break-all text-[var(--fg-primary)]">{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = Array.isArray(value)
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div className="pl-3 font-mono-tech text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 py-0.5 font-semibold text-[var(--fg-primary)] hover:text-[var(--accent-azure)]"
      >
        {open ? <ChevronDown size={12} aria-hidden="true" /> : <ChevronRight size={12} aria-hidden="true" />}
        <span>{label}</span>
        <span className="text-[var(--fg-muted)]">
          {Array.isArray(value) ? `[${value.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="border-l border-[var(--border-subtle)] pl-2">
          {entries.map(([k, v]) => (
            <TreeNode key={k} label={k} value={v} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}

const ALL_MOCK_FIELDS: MockFieldType[] = ["id", "name", "email", "city", "company", "price", "date", "boolean"];

export function DataWorkbenchTool({ slug }: { slug: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [primary, setPrimary] = useState(() => getInitialPrimary(slug));
  const [secondary, setSecondary] = useState(() =>
    slug === "json-diff"
      ? JSON.stringify(
          {
            studio: "SPURFRAME",
            version: 3,
            features: ["local", "private", "fast", "offline"],
            owner: { name: "Aria Patel", role: "Principal Architect" },
          },
          null,
          2,
        )
      : JSON.stringify(inferJsonSchema(JSON.parse(SAMPLE_JSON)), null, 2),
  );
  const [copied, setCopied] = useState(false);

  // CSV options
  const [delimiterIn, setDelimiterIn] = useState(",");
  const [delimiterOut, setDelimiterOut] = useState(";");
  const [caseMode, setCaseMode] = useState<"none" | "lower" | "upper">("none");
  const [dropBlanks, setDropBlanks] = useState(true);
  const [dedupeCol, setDedupeCol] = useState<string>("all");
  const [missingMode, setMissingMode] = useState<"fill" | "drop">("fill");
  const [fillValue, setFillValue] = useState("N/A");
  const [splitColIdx, setSplitColIdx] = useState(1);
  const [splitSep, setSplitSep] = useState(" ");
  const [mergeCols, setMergeCols] = useState<number[]>([0, 1]);
  const [mergeSep, setMergeSep] = useState(" ");
  const [mergeHeader, setMergeHeader] = useState("combined");
  const [sortColIdx, setSortColIdx] = useState(0);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filterQuery, setFilterQuery] = useState("");
  const [chartMode, setChartMode] = useState<"bar" | "line" | "pie">("bar");
  const [sqlTable, setSqlTable] = useState("records");

  // JSON options
  const [studioMode, setStudioMode] = useState<"format" | "minify" | "sort">("format");
  const [treeSearch, setTreeSearch] = useState("");
  const [sortDesc, setSortDesc] = useState(false);
  const [yamlDir, setYamlDir] = useState<"yaml-to-json" | "json-to-yaml">("yaml-to-json");
  const [jsonPathExpr, setJsonPathExpr] = useState("$.metrics[*].revenue");
  const [tsRootName, setTsRootName] = useState("RootPayload");

  // Stats options
  const [percentileP, setPercentileP] = useState(90);

  // Mock data options
  const [mockFields, setMockFields] = useState<MockFieldType[]>(["id", "name", "email", "city", "price"]);
  const [mockRows, setMockRows] = useState(8);
  const [mockSeed, setMockSeed] = useState(1);
  const [mockFormat, setMockFormat] = useState<"json" | "csv" | "sql">(
    slug === "mock-csv" ? "csv" : "json",
  );

  const parsedCsv = useMemo(() => {
    const delim = slug === "tsv-to-csv" ? "\t" : slug === "csv-delimiter-converter" ? delimiterIn : ",";
    return parseDelimited(primary, delim);
  }, [primary, slug, delimiterIn]);

  const csvHeaders = useMemo(() => parsedCsv[0] ?? [], [parsedCsv]);

  const computed = useMemo<{
    outputText: string;
    error: string | null;
    ext: string;
    extraInfo?: string;
    parsedJson?: unknown;
  }>(() => {
    try {
      switch (slug) {
        case "csv-studio":
        case "csv-formatter": {
          return { outputText: stringifyDelimited(parsedCsv, ","), error: null, ext: "csv" };
        }
        case "csv-analyzer": {
          const prof = profileCsv(parsedCsv);
          return {
            outputText: JSON.stringify(prof, null, 2),
            error: null,
            ext: "json",
            extraInfo: `${prof.rowCount} data rows across ${prof.columnCount} columns`,
          };
        }
        case "csv-cleaner": {
          const cleaned = cleanCsvRows(parsedCsv, { trim: true, caseMode, dropBlankRows: dropBlanks });
          return { outputText: stringifyDelimited(cleaned, ","), error: null, ext: "csv" };
        }
        case "csv-chart": {
          return { outputText: stringifyDelimited(parsedCsv, ","), error: null, ext: "csv" };
        }
        case "csv-duplicates": {
          const colChoice = dedupeCol === "all" ? "all" : Number(dedupeCol);
          const { rows, removed } = dedupeCsvRows(parsedCsv, colChoice);
          return {
            outputText: stringifyDelimited(rows, ","),
            error: null,
            ext: "csv",
            extraInfo: `${removed} duplicate row(s) removed`,
          };
        }
        case "csv-missing": {
          const { rows, affected } = handleMissingCsvCells(parsedCsv, missingMode, fillValue);
          return {
            outputText: stringifyDelimited(rows, ","),
            error: null,
            ext: "csv",
            extraInfo: `${affected} ${missingMode === "drop" ? "row(s) dropped" : "empty cell(s) filled"}`,
          };
        }
        case "csv-split-column": {
          const safeIdx = Math.max(0, Math.min(csvHeaders.length - 1, splitColIdx));
          return {
            outputText: stringifyDelimited(splitCsvColumn(parsedCsv, safeIdx, splitSep), ","),
            error: null,
            ext: "csv",
          };
        }
        case "csv-merge-columns": {
          const valid = mergeCols.filter((i) => i >= 0 && i < csvHeaders.length);
          const next = valid.length > 0 ? mergeCsvColumns(parsedCsv, valid, mergeSep, mergeHeader) : parsedCsv;
          return { outputText: stringifyDelimited(next, ","), error: null, ext: "csv" };
        }
        case "csv-sort-filter": {
          const safeIdx = Math.max(0, Math.min(csvHeaders.length - 1, sortColIdx));
          return {
            outputText: stringifyDelimited(sortAndFilterCsv(parsedCsv, safeIdx, sortDir, filterQuery), ","),
            error: null,
            ext: "csv",
          };
        }
        case "tsv-to-csv": {
          return { outputText: stringifyDelimited(parsedCsv, ","), error: null, ext: "csv" };
        }
        case "csv-to-tsv": {
          return { outputText: stringifyDelimited(parsedCsv, "\t"), error: null, ext: "tsv" };
        }
        case "csv-delimiter-converter": {
          const outDelim = delimiterOut === "\\t" ? "\t" : delimiterOut;
          return { outputText: stringifyDelimited(parsedCsv, outDelim), error: null, ext: "csv" };
        }
        case "csv-validator": {
          const res = validateCsv(primary, ",");
          return {
            outputText: JSON.stringify(res, null, 2),
            error: null,
            ext: "json",
            extraInfo: res.valid ? "Valid RFC CSV structure" : `${res.issues.length} issue(s) found`,
          };
        }
        case "csv-to-sql": {
          return { outputText: rowsToSql(parsedCsv, sqlTable), error: null, ext: "sql" };
        }
        case "json-to-csv": {
          return { outputText: jsonToCsvText(primary, ","), error: null, ext: "csv" };
        }
        case "json-studio": {
          const parsed = JSON.parse(primary);
          if (studioMode === "minify") return { outputText: JSON.stringify(parsed), error: null, ext: "json", parsedJson: parsed };
          if (studioMode === "sort") return { outputText: JSON.stringify(sortJsonKeys(parsed), null, 2), error: null, ext: "json", parsedJson: parsed };
          return { outputText: JSON.stringify(parsed, null, 2), error: null, ext: "json", parsedJson: parsed };
        }
        case "json-validator": {
          const res = validateJsonWithLocation(primary);
          return {
            outputText: res.valid ? JSON.stringify(res.parsed, null, 2) : `${res.message}${res.line ? ` (line ${res.line}, col ${res.column})` : ""}`,
            error: res.valid ? null : `${res.message}${res.line ? ` at line ${res.line}, column ${res.column}` : ""}`,
            ext: "json",
            extraInfo: res.valid ? "Valid JSON syntax" : "Syntax error detected",
          };
        }
        case "json-viewer": {
          const parsed = JSON.parse(primary);
          return { outputText: JSON.stringify(parsed, null, 2), error: null, ext: "json", parsedJson: parsed };
        }
        case "json-schema": {
          const val = JSON.parse(primary);
          const schemaObj = JSON.parse(secondary) as Record<string, unknown>;
          const errs = validateAgainstSchema(val, schemaObj);
          return {
            outputText: errs.length === 0 ? "Schema check passed: 0 violations." : errs.join("\n"),
            error: null,
            ext: "txt",
            extraInfo: errs.length === 0 ? "Payload conforms to schema" : `${errs.length} violation(s)`,
          };
        }
        case "json-diff": {
          const l = JSON.parse(primary);
          const r = JSON.parse(secondary);
          const diffs = diffJson(l, r);
          return {
            outputText: JSON.stringify(diffs, null, 2),
            error: null,
            ext: "json",
            extraInfo: diffs.length === 0 ? "Identical JSON structures" : `${diffs.length} difference(s) found`,
          };
        }
        case "yaml-json": {
          if (yamlDir === "yaml-to-json") {
            const parsed = yamlToJson(primary);
            return { outputText: JSON.stringify(parsed, null, 2), error: null, ext: "json" };
          }
          const parsed = JSON.parse(primary);
          return { outputText: jsonToYaml(parsed), error: null, ext: "yaml" };
        }
        case "json-minifier": {
          const parsed = JSON.parse(primary);
          const out = JSON.stringify(parsed);
          const pct = primary.length > 0 ? Math.round((1 - out.length / primary.length) * 100) : 0;
          return {
            outputText: out,
            error: null,
            ext: "json",
            extraInfo: `${primary.length} bytes to ${out.length} bytes (${pct}% smaller)`,
          };
        }
        case "json-sort-keys": {
          const parsed = JSON.parse(primary);
          return { outputText: JSON.stringify(sortJsonKeys(parsed, sortDesc), null, 2), error: null, ext: "json" };
        }
        case "json-flatten": {
          const parsed = JSON.parse(primary);
          return { outputText: JSON.stringify(flattenJsonValue(parsed), null, 2), error: null, ext: "json" };
        }
        case "json-unflatten": {
          const parsed = JSON.parse(primary) as Record<string, unknown>;
          return { outputText: JSON.stringify(unflattenJsonObject(parsed), null, 2), error: null, ext: "json" };
        }
        case "json-escape": {
          return { outputText: JSON.stringify(primary), error: null, ext: "txt" };
        }
        case "json-unescape": {
          const unescaped = JSON.parse(primary.trim().startsWith('"') ? primary.trim() : `"${primary}"`);
          return { outputText: String(unescaped), error: null, ext: "txt" };
        }
        case "json-path": {
          const doc = JSON.parse(primary);
          const matches = queryJsonPath(doc, jsonPathExpr);
          return {
            outputText: JSON.stringify(matches, null, 2),
            error: null,
            ext: "json",
            extraInfo: `${matches.length} matched node(s)`,
          };
        }
        case "json-to-typescript": {
          const doc = JSON.parse(primary);
          return { outputText: jsonToTypeScript(doc, tsRootName || "RootPayload"), error: null, ext: "ts" };
        }
        case "json-to-sql": {
          return { outputText: jsonToSql(primary, sqlTable), error: null, ext: "sql" };
        }
        case "statistics-calculator":
        case "standard-deviation":
        case "percentile-calculator": {
          const stats = computeNumericStats(primary);
          if (!stats) {
            return { outputText: "", error: "Enter at least one valid number.", ext: "json" };
          }
          return { outputText: JSON.stringify(stats, null, 2), error: null, ext: "json" };
        }
        case "mock-data-generator":
        case "mock-csv": {
          const activeFields: MockFieldType[] = mockFields.length > 0 ? mockFields : ["id", "name", "email"];
          const rows = generateMockRecords(activeFields, mockRows, mockSeed);
          const fmt = slug === "mock-csv" ? "csv" : mockFormat;
          if (fmt === "csv") {
            const headers = Object.keys(rows[0] ?? {});
            const matrix = [headers, ...rows.map((r) => headers.map((h) => String(r[h] ?? "")))];
            return { outputText: stringifyDelimited(matrix, ","), error: null, ext: "csv" };
          }
          if (fmt === "sql") {
            return { outputText: jsonToSql(JSON.stringify(rows), sqlTable), error: null, ext: "sql" };
          }
          return { outputText: JSON.stringify(rows, null, 2), error: null, ext: "json" };
        }
        default:
          return { outputText: primary, error: null, ext: "txt" };
      }
    } catch (err) {
      return { outputText: "", error: err instanceof Error ? err.message : "Could not process input.", ext: "txt" };
    }
  }, [
    slug,
    primary,
    secondary,
    parsedCsv,
    csvHeaders.length,
    caseMode,
    dropBlanks,
    dedupeCol,
    missingMode,
    fillValue,
    splitColIdx,
    splitSep,
    mergeCols,
    mergeSep,
    mergeHeader,
    sortColIdx,
    sortDir,
    filterQuery,
    delimiterOut,
    sqlTable,
    studioMode,
    yamlDir,
    sortDesc,
    jsonPathExpr,
    tsRootName,
    mockFields,
    mockRows,
    mockSeed,
    mockFormat,
  ]);

  const statsSummary = useMemo(() => {
    if (slug !== "statistics-calculator" && slug !== "standard-deviation" && slug !== "percentile-calculator") {
      return null;
    }
    return computeNumericStats(primary);
  }, [slug, primary]);

  const percentileValue = useMemo(() => {
    if (slug !== "percentile-calculator") return null;
    const sorted = primary
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    if (sorted.length === 0) return null;
    return computePercentile(sorted, percentileP);
  }, [slug, primary, percentileP]);

  function handleCellEdit(rIdx: number, cIdx: number, val: string) {
    const next = parsedCsv.map((r, ri) => (ri === rIdx ? r.map((c, ci) => (ci === cIdx ? val : c)) : r));
    setPrimary(stringifyDelimited(next, ","));
  }

  function addGridRow() {
    const width = Math.max(1, csvHeaders.length);
    const next = [...parsedCsv, Array.from({ length: width }, () => "")];
    setPrimary(stringifyDelimited(next, ","));
  }

  async function handleCopy() {
    if (!computed.outputText) return;
    await navigator.clipboard.writeText(computed.outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!computed.outputText) return;
    const blob = new Blob([computed.outputText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spurframe-${slug}.${computed.ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const isGenerator = slug === "mock-data-generator" || slug === "mock-csv";
  const isTwoPane = slug === "json-diff" || slug === "json-schema";
  const chartData = useMemo(() => {
    if (slug !== "csv-chart" || parsedCsv.length < 2) return [];
    const numCol = Math.max(
      1,
      parsedCsv[0].findIndex((_, ci) => ci > 0 && Number.isFinite(Number(parsedCsv[1]?.[ci]))),
    );
    return parsedCsv.slice(1, 13).map((r) => ({
      label: r[0] || "Item",
      val: Number(r[numCol]) || 0,
    }));
  }, [slug, parsedCsv]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!isGenerator && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.tsv,.json,.yaml,.yml,.txt"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    void f.text().then((txt) => setPrimary(txt));
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn-forest inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
              >
                <Upload size={14} aria-hidden="true" />
                <span>Load file</span>
              </button>
            </>
          )}

          {slug === "json-schema" && (
            <button
              type="button"
              onClick={() => {
                try {
                  setSecondary(JSON.stringify(inferJsonSchema(JSON.parse(primary)), null, 2));
                } catch {
                  // validation error shows automatically
                }
              }}
              className="btn-azure inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <span>Infer schema from JSON</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!computed.outputText}
            onClick={() => void handleCopy()}
            className="btn-forest inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy output"}</span>
          </button>
          <button
            type="button"
            disabled={!computed.outputText}
            onClick={handleDownload}
            className="btn-azure inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            <Download size={14} aria-hidden="true" />
            <span>Download .{computed.ext}</span>
          </button>
          <button
            type="button"
            onClick={() => setPrimary(getInitialPrimary(slug))}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Sample</span>
          </button>
        </div>
      </div>

      {/* Tool-specific controls */}
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--bg-soft)] p-4 text-xs">
        {slug === "csv-cleaner" && (
          <>
            <select
              aria-label="Case normalization"
              value={caseMode}
              onChange={(e) => setCaseMode(e.target.value as typeof caseMode)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--fg-primary)]"
            >
              <option value="none">Keep original case</option>
              <option value="lower">lowercase cells</option>
              <option value="upper">UPPERCASE cells</option>
            </select>
            <label className="flex items-center gap-2 font-semibold text-[var(--fg-primary)]">
              <input type="checkbox" checked={dropBlanks} onChange={(e) => setDropBlanks(e.target.checked)} className="accent-studio-control" />
              <span>Drop blank rows</span>
            </label>
          </>
        )}

        {slug === "csv-duplicates" && (
          <label className="flex items-center gap-2 font-semibold text-[var(--fg-primary)]">
            <span>Key column:</span>
            <select
              value={dedupeCol}
              onChange={(e) => setDedupeCol(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--fg-primary)]"
            >
              <option value="all">Full row match</option>
              {csvHeaders.map((h, idx) => (
                <option key={idx} value={String(idx)}>
                  {h || `Col ${idx + 1}`}
                </option>
              ))}
            </select>
          </label>
        )}

        {slug === "csv-missing" && (
          <>
            <select
              aria-label="Missing cell action"
              value={missingMode}
              onChange={(e) => setMissingMode(e.target.value as typeof missingMode)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--fg-primary)]"
            >
              <option value="fill">Fill empty cells</option>
              <option value="drop">Drop incomplete rows</option>
            </select>
            {missingMode === "fill" && (
              <input
                type="text"
                value={fillValue}
                onChange={(e) => setFillValue(e.target.value)}
                aria-label="Fill value"
                placeholder="Fill value"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--fg-primary)]"
              />
            )}
          </>
        )}

        {slug === "csv-split-column" && (
          <>
            <select
              aria-label="Column to split"
              value={splitColIdx}
              onChange={(e) => setSplitColIdx(Number(e.target.value))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--fg-primary)]"
            >
              {csvHeaders.map((h, i) => (
                <option key={i} value={i}>
                  {h || `Col ${i + 1}`}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={splitSep}
              onChange={(e) => setSplitSep(e.target.value)}
              aria-label="Separator"
              placeholder="Separator"
              className="w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tech text-[var(--fg-primary)]"
            />
          </>
        )}

        {slug === "csv-merge-columns" && (
          <>
            <div className="flex flex-wrap gap-2">
              {csvHeaders.map((h, i) => (
                <label key={i} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3 py-1 font-semibold">
                  <input
                    type="checkbox"
                    checked={mergeCols.includes(i)}
                    onChange={(e) =>
                      setMergeCols((prev) =>
                        e.target.checked ? [...prev, i].sort((a, b) => a - b) : prev.filter((x) => x !== i),
                      )
                    }
                    className="accent-studio-control"
                  />
                  <span>{h || `Col ${i + 1}`}</span>
                </label>
              ))}
            </div>
            <input
              type="text"
              value={mergeSep}
              onChange={(e) => setMergeSep(e.target.value)}
              aria-label="Join separator"
              placeholder="Join with"
              className="w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
            />
            <input
              type="text"
              value={mergeHeader}
              onChange={(e) => setMergeHeader(e.target.value)}
              aria-label="Merged column name"
              placeholder="New header"
              className="w-32 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
            />
          </>
        )}

        {slug === "csv-sort-filter" && (
          <>
            <select
              aria-label="Sort column"
              value={sortColIdx}
              onChange={(e) => setSortColIdx(Number(e.target.value))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
            >
              {csvHeaders.map((h, i) => (
                <option key={i} value={i}>
                  {h || `Col ${i + 1}`}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort order"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value as typeof sortDir)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter contains..."
              aria-label="Filter substring"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
            />
          </>
        )}

        {slug === "csv-delimiter-converter" && (
          <>
            <label className="flex items-center gap-2 font-semibold">
              <span>From:</span>
              <select value={delimiterIn} onChange={(e) => setDelimiterIn(e.target.value)} className="rounded-xl bg-[var(--bg-surface)] px-3 py-2">
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
                <option value={"\t"}>Tab</option>
              </select>
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <span>To:</span>
              <select value={delimiterOut} onChange={(e) => setDelimiterOut(e.target.value)} className="rounded-xl bg-[var(--bg-surface)] px-3 py-2">
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
                <option value="\t">Tab</option>
              </select>
            </label>
          </>
        )}

        {(slug === "csv-to-sql" || slug === "json-to-sql" || (slug === "mock-data-generator" && mockFormat === "sql")) && (
          <label className="flex items-center gap-2 font-semibold">
            <span>SQL Table:</span>
            <input
              type="text"
              value={sqlTable}
              onChange={(e) => setSqlTable(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tech"
            />
          </label>
        )}

        {slug === "json-studio" && (
          <div className="flex flex-wrap gap-2">
            {(["format", "minify", "sort"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setStudioMode(m)}
                className={`rounded-full px-4 py-1.5 font-semibold capitalize ${
                  studioMode === m ? "tab-active-pill" : "bg-[var(--bg-surface)] text-[var(--fg-muted)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        {slug === "yaml-json" && (
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "yaml-to-json", label: "YAML to JSON" },
                { id: "json-to-yaml", label: "JSON to YAML" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setYamlDir(opt.id);
                  setPrimary(opt.id === "yaml-to-json" ? SAMPLE_YAML : SAMPLE_JSON);
                }}
                className={`rounded-full px-4 py-1.5 font-semibold ${
                  yamlDir === opt.id ? "tab-active-pill" : "bg-[var(--bg-surface)] text-[var(--fg-muted)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {slug === "json-sort-keys" && (
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={sortDesc} onChange={(e) => setSortDesc(e.target.checked)} className="accent-studio-control" />
            <span>Sort keys Z to A (descending)</span>
          </label>
        )}

        {slug === "json-path" && (
          <label className="flex flex-1 items-center gap-2 font-semibold">
            <span>Expression:</span>
            <input
              type="text"
              value={jsonPathExpr}
              onChange={(e) => setJsonPathExpr(e.target.value)}
              placeholder="$.metrics[*].revenue"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tech"
            />
          </label>
        )}

        {slug === "json-to-typescript" && (
          <label className="flex items-center gap-2 font-semibold">
            <span>Root interface:</span>
            <input
              type="text"
              value={tsRootName}
              onChange={(e) => setTsRootName(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tech"
            />
          </label>
        )}

        {slug === "percentile-calculator" && (
          <label className="flex w-full items-center gap-4 font-semibold">
            <span>Percentile: P{percentileP}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={percentileP}
              onChange={(e) => setPercentileP(Number(e.target.value))}
              className="morph-range flex-1"
            />
            {percentileValue !== null && (
              <span className="font-mono-tech rounded-full bg-[var(--bg-forest)] px-3 py-1 text-[var(--accent-lime)]">
                {Number(percentileValue.toFixed(4))}
              </span>
            )}
          </label>
        )}

        {isGenerator && (
          <div className="flex w-full flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {ALL_MOCK_FIELDS.map((field) => (
                <label key={field} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3 py-1 font-semibold">
                  <input
                    type="checkbox"
                    checked={mockFields.includes(field)}
                    onChange={(e) =>
                      setMockFields((prev) =>
                        e.target.checked ? [...prev, field] : prev.filter((x) => x !== field),
                      )
                    }
                    className="accent-studio-control"
                  />
                  <span>{field}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 font-semibold">
                <span>Rows: {mockRows}</span>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={mockRows}
                  onChange={(e) => setMockRows(Number(e.target.value))}
                  className="morph-range w-36"
                />
              </label>
              {slug === "mock-data-generator" && (
                <div className="flex gap-1.5">
                  {(["json", "csv", "sql"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setMockFormat(fmt)}
                      className={`rounded-full px-3 py-1 font-semibold ${
                        mockFormat === fmt ? "tab-active-pill" : "bg-[var(--bg-surface)] text-[var(--fg-muted)]"
                      }`}
                    >
                      {fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setMockSeed((s) => s + 1)}
                className="btn-forest rounded-full px-4 py-1.5 font-semibold"
              >
                Regenerate seed
              </button>
            </div>
          </div>
        )}

        {computed.extraInfo && (
          <span className="font-mono-tech ml-auto rounded-full bg-[var(--bg-forest)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-lime)]">
            {computed.extraInfo}
          </span>
        )}
      </div>

      {computed.error && (
        <p role="alert" className="rounded-2xl bg-[var(--accent-crimson-solid)] px-4 py-2.5 text-sm text-[var(--accent-crimson-ink)]">
          {computed.error}
        </p>
      )}

      {/* Specialized visual displays */}
      {slug === "csv-studio" && parsedCsv.length > 0 && (
        <div className="space-y-3 rounded-3xl bg-[var(--bg-soft)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--fg-primary)]">
              Interactive Spreadsheet Grid ({parsedCsv.length} rows)
            </span>
            <button
              type="button"
              onClick={addGridRow}
              className="btn-forest inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold"
            >
              <Plus size={12} aria-hidden="true" />
              <span>Add row</span>
            </button>
          </div>
          <div className="max-h-72 overflow-auto rounded-2xl bg-[var(--bg-surface)]">
            <table className="w-full text-left font-mono-tech text-xs">
              <tbody>
                {parsedCsv.map((row, ri) => (
                  <tr key={ri} className={ri === 0 ? "bg-[var(--bg-soft)] font-bold" : "border-t border-[var(--border-subtle)]"}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="p-1.5">
                        <input
                          value={cell}
                          aria-label={`Row ${ri + 1} Column ${ci + 1}`}
                          onChange={(e) => handleCellEdit(ri, ci, e.target.value)}
                          className="w-full min-w-[90px] rounded-lg bg-transparent px-2 py-1 text-[var(--fg-primary)] focus:bg-[var(--bg-soft)] focus:outline-none"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {slug === "csv-chart" && chartData.length > 0 && (
        <div className="space-y-4 rounded-3xl bg-[var(--bg-soft)] p-5">
          <div className="flex gap-2">
            {(["bar", "line", "pie"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMode(m)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
                  chartMode === m ? "tab-active-pill" : "bg-[var(--bg-surface)] text-[var(--fg-muted)]"
                }`}
              >
                {m} chart
              </button>
            ))}
          </div>
          {(() => {
            const maxVal = Math.max(1, ...chartData.map((d) => Math.abs(d.val)));
            if (chartMode === "pie") {
              const total = Math.max(1, chartData.reduce((a, b) => a + Math.max(0, b.val), 0));
              const palette = ["var(--bg-forest)", "var(--accent-azure)", "var(--accent-coral)", "var(--accent-lime)", "var(--accent-teal)"];
              return (
                <div className="flex flex-wrap items-center gap-6">
                  <svg viewBox="0 0 120 120" className="h-44 w-44" aria-hidden="true">
                    {chartData.reduce<{ acc: number; nodes: React.ReactNode[] }>(
                      (state, d, i) => {
                        const pct = Math.max(0, d.val) / total;
                        const circ = 2 * Math.PI * 40;
                        const dash = pct * circ;
                        const offset = -(state.acc * circ);
                        state.nodes.push(
                          <circle
                            key={i}
                            cx="60"
                            cy="60"
                            r="40"
                            fill="none"
                            stroke={palette[i % palette.length]}
                            strokeWidth="32"
                            strokeDasharray={`${dash} ${circ}`}
                            strokeDashoffset={offset}
                            transform="rotate(-90 60 60)"
                          />,
                        );
                        state.acc += pct;
                        return state;
                      },
                      { acc: 0, nodes: [] },
                    ).nodes}
                  </svg>
                  <ul className="space-y-1 text-xs">
                    {chartData.map((d, i) => (
                      <li key={i} className="font-mono-tech flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: palette[i % palette.length] }} />
                        <span>{d.label}: {d.val}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            }
            if (chartMode === "line") {
              const pts = chartData
                .map((d, i) => {
                  const x = 30 + (i / Math.max(1, chartData.length - 1)) * 440;
                  const y = 170 - (Math.max(0, d.val) / maxVal) * 140;
                  return `${x},${y}`;
                })
                .join(" ");
              return (
                <svg viewBox="0 0 500 200" className="h-52 w-full rounded-2xl bg-[var(--bg-surface)] p-2" aria-hidden="true">
                  <polyline fill="none" stroke="var(--accent-azure)" strokeWidth="3" points={pts} />
                  {chartData.map((d, i) => {
                    const x = 30 + (i / Math.max(1, chartData.length - 1)) * 440;
                    const y = 170 - (Math.max(0, d.val) / maxVal) * 140;
                    return <circle key={i} cx={x} cy={y} r="4.5" fill="var(--bg-forest)" />;
                  })}
                </svg>
              );
            }
            return (
              <svg viewBox="0 0 500 200" className="h-52 w-full rounded-2xl bg-[var(--bg-surface)] p-2" aria-hidden="true">
                {chartData.map((d, i) => {
                  const bw = Math.max(14, 420 / chartData.length - 8);
                  const x = 24 + i * (420 / chartData.length);
                  const bh = (Math.max(0, d.val) / maxVal) * 140;
                  return (
                    <g key={i}>
                      <rect x={x} y={165 - bh} width={bw} height={bh} rx="6" fill="var(--bg-forest)" />
                      <text x={x + bw / 2} y={185} textAnchor="middle" fontSize="9" fill="currentColor">
                        {d.label.slice(0, 8)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            );
          })()}
        </div>
      )}

      {slug === "json-viewer" && computed.parsedJson !== undefined && (
        <div className="space-y-3 rounded-3xl bg-[var(--bg-soft)] p-5">
          <input
            type="text"
            value={treeSearch}
            onChange={(e) => setTreeSearch(e.target.value)}
            placeholder="Filter tree keys or values..."
            aria-label="Filter JSON tree"
            className="w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--fg-primary)]"
          />
          <div className="max-h-80 overflow-auto rounded-2xl bg-[var(--bg-surface)] p-4">
            <TreeNode label="$" value={computed.parsedJson} query={treeSearch} />
          </div>
        </div>
      )}

      {statsSummary && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Count", val: statsSummary.count },
            { label: "Mean", val: Number(statsSummary.mean.toFixed(4)) },
            { label: "Median", val: Number(statsSummary.median.toFixed(4)) },
            { label: "Std Dev (Sample)", val: Number(statsSummary.stdDevSample.toFixed(4)) },
            { label: "Std Dev (Pop)", val: Number(statsSummary.stdDevPopulation.toFixed(4)) },
            { label: "Variance (Sample)", val: Number(statsSummary.varianceSample.toFixed(4)) },
            { label: "Min / Max", val: `${statsSummary.min} / ${statsSummary.max}` },
            { label: "Mode", val: statsSummary.mode },
          ].map((m) => (
            <div key={m.label} className="rounded-3xl bg-[var(--bg-soft)] p-4">
              <dt className="text-xs font-semibold text-[var(--fg-muted)]">{m.label}</dt>
              <dd className="font-mono-tech mt-1 text-lg font-bold text-[var(--fg-primary)]">{m.val}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Input / Output text panes */}
      <div className={`grid grid-cols-1 gap-4 ${isGenerator ? "" : "lg:grid-cols-2"}`}>
        {!isGenerator && (
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[var(--fg-primary)]">
              {slug === "json-diff" ? "Left JSON" : "Input data"}
              <textarea
                rows={12}
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
                className="font-mono-tech mt-2 w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-4 text-xs text-[var(--fg-primary)] focus:outline-none"
              />
            </label>
            {isTwoPane && (
              <label className="block text-xs font-semibold text-[var(--fg-primary)]">
                {slug === "json-diff" ? "Right JSON" : "JSON Schema"}
                <textarea
                  rows={8}
                  value={secondary}
                  onChange={(e) => setSecondary(e.target.value)}
                  className="font-mono-tech mt-2 w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-4 text-xs text-[var(--fg-primary)] focus:outline-none"
                />
              </label>
            )}
          </div>
        )}

        <label className="block text-xs font-semibold text-[var(--fg-primary)]">
          Output preview
          <textarea
            readOnly
            rows={isTwoPane ? 22 : 12}
            value={computed.outputText}
            className="font-mono-tech mt-2 w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--fg-primary)] focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}
