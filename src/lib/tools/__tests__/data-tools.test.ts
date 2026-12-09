import { describe, expect, it } from "vitest";
import { CATEGORIES, TOOLS, getCategoryCounts } from "@/lib/tools/registry";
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
} from "@/lib/tools/data-utils";

describe("SPURFRAME Data Suite", () => {
  it("reaches full 38-tool parity in the Data category", () => {
    const counts = getCategoryCounts();
    expect(CATEGORIES).toHaveLength(12);
    expect(counts.data).toBe(38);
    expect(counts.pdf).toBe(61);
    const slugs = new Set(TOOLS.map((t) => t.slug));
    expect(slugs.size).toBe(TOOLS.length);
  });

  it("handles CSV parsing, validation, cleaning, dedupe, split/merge, sort, and SQL export", () => {
    const raw = 'id,name,score\n1,"Patel, Aria",95\n2,Mateo Reyes,88\n3,Mateo Reyes,88';
    const rows = parseDelimited(raw, ",");
    expect(rows).toHaveLength(4);
    expect(validateCsv(raw).valid).toBe(true);
    expect(profileCsv(rows).columns[2].inferredType).toBe("number");

    const { rows: deduped, removed } = dedupeCsvRows(rows, 1);
    expect(removed).toBe(1);
    expect(deduped).toHaveLength(3);

    const cleaned = cleanCsvRows([[" name ", "ROLE"], [" aria  ", "eng"], ["", ""]], {
      trim: true,
      caseMode: "upper",
      dropBlankRows: true,
    });
    expect(cleaned).toEqual([
      ["name", "ROLE"],
      ["ARIA", "ENG"],
    ]);

    const imputed = handleMissingCsvCells([["a", "b"], ["1", ""]], "fill", "0");
    expect(imputed.rows[1][1]).toBe("0");

    const split = splitCsvColumn([["full"], ["Aria Patel"]], 0, " ");
    expect(split).toEqual([
      ["full_1", "full_2"],
      ["Aria", "Patel"],
    ]);

    const merged = mergeCsvColumns(split, [0, 1], " ", "full");
    expect(merged[1][0]).toBe("Aria Patel");

    const sorted = sortAndFilterCsv(
      [
        ["k", "v"],
        ["b", "10"],
        ["a", "2"],
      ],
      1,
      "asc",
      "",
    );
    expect(sorted[1][1]).toBe("2");

    const sql = rowsToSql(rows, "users");
    expect(sql).toContain("CREATE TABLE users");
    expect(sql).toContain("INSERT INTO users");
    expect(stringifyDelimited(rows, "\t")).toContain("id\tname\tscore");
  });

  it("handles JSON flatten/unflatten, diff, schema, JSONPath, TS, YAML, CSV, and SQL transforms", () => {
    const obj = { b: 1, a: { c: "hi", d: [10, 20] } };
    const flat = flattenJsonValue(obj);
    expect(flat["a.d.1"]).toBe(20);
    expect((unflattenJsonObject(flat) as { a: { c: string } }).a.c).toBe("hi");

    const sortedKeys = Object.keys(sortJsonKeys(obj) as Record<string, unknown>);
    expect(sortedKeys).toEqual(["a", "b"]);

    const diffs = diffJson({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 });
    expect(diffs).toHaveLength(2);

    const schema = inferJsonSchema({ name: "Aria", age: 30 });
    expect(validateAgainstSchema({ name: "Aria", age: 30 }, schema)).toEqual([]);
    expect(validateAgainstSchema({ name: "Aria" }, schema).length).toBeGreaterThan(0);

    const hits = queryJsonPath({ items: [{ price: 10 }, { price: 25 }] }, "$.items[*].price");
    expect(hits).toEqual([10, 25]);

    const ts = jsonToTypeScript({ user: "Aria", active: true }, "Account");
    expect(ts).toContain("export interface Account");

    const yamlText = jsonToYaml({ studio: "SPURFRAME", active: true });
    expect(yamlToJson(yamlText)).toEqual({ studio: "SPURFRAME", active: true });

    expect(jsonToCsvText('[{"name":"Aria","age":30}]')).toContain("name,age");
    expect(jsonToSql('[{"name":"Aria","age":30}]', "people")).toContain("CREATE TABLE people");
    expect(validateJsonWithLocation('{"a": 1}').valid).toBe(true);
    expect(validateJsonWithLocation('{"a": }').valid).toBe(false);
  });

  it("computes descriptive statistics, percentiles, and mock datasets", () => {
    const stats = computeNumericStats("10, 20, 30, 40, 50")!;
    expect(stats.mean).toBe(30);
    expect(stats.median).toBe(30);
    expect(stats.stdDevPopulation).toBeCloseTo(Math.sqrt(200), 5);
    expect(computePercentile([10, 20, 30, 40, 50], 75)).toBe(40);

    const mock = generateMockRecords(["id", "name", "email"], 5, 42);
    expect(mock).toHaveLength(5);
    expect(mock[0].id).toBe(1);
    expect(String(mock[0].email)).toContain("@example.com");
  });
});
