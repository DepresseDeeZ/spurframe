"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, Play, RefreshCw, RotateCcw, Send, Terminal, Upload } from "lucide-react";
import { decodeUtf8Base64, encodeUtf8Base64 } from "@/lib/tools/extra-utils";
import {
  calculateSubnet,
  computeLineDiff,
  convertNumberBase,
  decodeBase32,
  decodeBinary,
  decodeHex,
  decodeHtmlEntities,
  decodeMorse,
  decodeOctal,
  decodeUnicodeEscapes,
  describeCron,
  encodeBase32,
  encodeBinary,
  encodeHex,
  encodeHtmlEntities,
  encodeMorse,
  encodeOctal,
  encodeUnicodeEscapes,
  expandIpv6,
  formatCss,
  formatHtml,
  formatSql,
  formatXml,
  generateNanoIds,
  generateUuidList,
  intToIp,
  ipToInt,
  parseCurlCommand,
  parseSemver,
  rangeToCidrs,
  rot13,
  signJwtHs256,
  splitCidr,
  stripUtmFromUrl,
  textToAsciiCodes,
} from "@/lib/tools/developer-utils";
import { generateSecurePassword } from "@/lib/tools/extra-utils";
import { jsonToYaml } from "@/lib/tools/data-utils";

const HTTP_STATUS_REF: Array<[number, string, string]> = [
  [200, "OK", "Standard response for successful HTTP requests."],
  [201, "Created", "Request succeeded and a new resource was created."],
  [204, "No Content", "Succeeded cleanly without returning a response body."],
  [301, "Moved Permanently", "Resource permanently relocated to a new URI."],
  [304, "Not Modified", "Cached representation remains valid."],
  [400, "Bad Request", "Malformed syntax or invalid parameters."],
  [401, "Unauthorized", "Authentication required or invalid credentials."],
  [403, "Forbidden", "Authenticated caller lacks permission."],
  [404, "Not Found", "Requested endpoint or resource does not exist."],
  [409, "Conflict", "Request conflicts with current resource state."],
  [422, "Unprocessable Entity", "Payload syntax valid, validation failed."],
  [429, "Too Many Requests", "Rate limit exceeded; retry with backoff."],
  [500, "Internal Server Error", "Unexpected server-side exception."],
  [502, "Bad Gateway", "Upstream proxy received invalid response."],
  [503, "Service Unavailable", "Server overloaded or in maintenance."],
];

const HTTP_HEADERS_REF: Array<[string, string]> = [
  ["Accept", "Media types client expects in response (e.g. application/json)."],
  ["Authorization", "Credentials token such as Bearer <jwt>."],
  ["Cache-Control", "Caching directives like public, max-age=3600, no-store."],
  ["Content-Type", "MIME type of request or response payload."],
  ["Access-Control-Allow-Origin", "Origins permitted by CORS response policy."],
  ["Access-Control-Allow-Private-Network", "Permits HTTPS origins to call localhost private endpoints."],
  ["ETag", "Opaque validator hash for conditional GET and optimistic locking."],
  ["Content-Security-Policy", "Allowed script, style, media, and frame execution origins."],
];

const MIME_REF: Array<[string, string]> = [
  [".json", "application/json"], [".html", "text/html"], [".css", "text/css"],
  [".js / .mjs", "text/javascript"], [".svg", "image/svg+xml"], [".png", "image/png"],
  [".jpg / .jpeg", "image/jpeg"], [".webp", "image/webp"], [".pdf", "application/pdf"],
  [".zip", "application/zip"], [".wasm", "application/wasm"], [".mp4", "video/mp4"],
  [".mp3", "audio/mpeg"], [".wav", "audio/wav"], [".csv", "text/csv"],
];

const REGEX_LIBRARY = [
  { name: "Email", pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}", sample: "team@spurframe.app, invalid@" },
  { name: "HTTP/HTTPS URL", pattern: "https?://[\\w.-]+(?:/[\\w./?%&=-]*)?", sample: "Visit https://spurframe.dev/tools?q=1" },
  { name: "UUID v4", pattern: "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}", sample: "id: 550e8400-e29b-41d4-a716-446655440000" },
  { name: "IPv4 Address", pattern: "\\b(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)(?:\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)){3}\\b", sample: "Gateway 192.168.1.1 and 127.0.0.1" },
  { name: "SemVer", pattern: "v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-[0-9A-Za-z.-]+)?", sample: "Release v2.14.0-rc.1" },
  { name: "Hex Color", pattern: "#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b", sample: "Palette: #1749C9 #C8FA46 #0A291C" },
];

const GIT_CHEATSHEET: Array<[string, string]> = [
  ["git switch -c feat/my-branch", "Create and switch cleanly to a new branch."],
  ["git add -p", "Interactively stage individual hunks cleanly."],
  ["git commit --amend --no-edit", "Fold staged changes into the latest commit."],
  ["git rebase -i HEAD~3", "Squash, reword, or reorder the last 3 commits."],
  ["git stash push -u -m wip", "Stash tracked and untracked changes safely."],
  ["git cherry-pick <sha>", "Apply a specific commit onto current HEAD."],
  ["git reset --soft HEAD~1", "Undo last commit while keeping changes staged."],
];

const GITIGNORE_PRESETS: Record<string, string> = {
  Node: "node_modules/\ndist/\n.env\n.env.local\nnpm-debug.log*\n",
  NextJS: ".next/\nout/\nnode_modules/\n.env*.local\nnext-env.d.ts\n",
  Python: "__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/\n",
  macOS: ".DS_Store\n.AppleDouble\n.LSOverride\n",
  Windows: "Thumbs.db\nDesktop.ini\n*.lnk\n",
};

function downloadTextFile(text: string, filename: string, mime = "text/plain") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function getDefaultDevInput(slug: string): string {
  if (slug.startsWith("sql-")) return "select id, name, email from users where active = 1 and role = 'editor' order by name;";
  if (slug.startsWith("xml-")) return "<studio><name>SPURFRAME</name><mode>local</mode><tools count=\"134\" /></studio>";
  if (slug.startsWith("html-")) return "<section class=\"hero\"><h1>SPURFRAME</h1><p>Zero upload tools</p></section>";
  if (slug === "css-minifier") return ".studio-card {\n  background: #ffffff;\n  border-radius: 2rem;\n  padding: 24px;\n}";
  if (slug === "yaml-formatter") return '{"studio":"SPURFRAME","privacy":{"uploads":false},"ports":[4173,4820]}';
  if (slug === "curl-converter" || slug === "curl-generator" || slug === "fetch-generator" || slug === "axios-generator" || slug === "httpie-generator") {
    return "curl -X POST https://api.spurframe.dev/v1/jobs -H \"Authorization: Bearer demo-token\" -H \"Content-Type: application/json\" -d '{\"quality\":\"1080p\"}'";
  }
  if (slug.includes("url") || slug.includes("utm") || slug.includes("query-string") || slug === "github-url-parser") {
    return slug === "github-url-parser"
      ? "https://github.com/vercel/next.js/blob/canary/packages/next/package.json"
      : "https://spurframe.dev/tools/json-studio?theme=forest&utm_source=social&utm_campaign=launch&fbclid=xyz123";
  }
  if (slug === "base64-decode") return "U1BVUkZSQU1FIFN0dWRpbw==";
  if (slug === "hex-decoder") return "53 50 55 52 46 52 41 4d 45";
  if (slug === "binary-converter") return "SPURFRAME";
  if (slug === "octal-converter") return "SPUR";
  if (slug === "html-decode") return "&lt;button&gt;SPURFRAME &amp; Studio&lt;/button&gt;";
  if (slug === "morse-code") return "SPURFRAME 4K";
  if (slug === "cron-helper") return "15 */2 * * 1-5";
  if (slug === "subnet-calculator" || slug === "cidr-splitter") return "192.168.10.42/24";
  if (slug === "ipv6-calculator") return "2001:0db8:85a3::8a2e:0370:7334";
  if (slug === "ip-converter") return "192.168.1.10";
  if (slug.startsWith("semver")) return "v2.14.3-beta.1";
  if (slug === "code-to-image") return "export function runLocal(bytes: Uint8Array) {\n  return crypto.subtle.digest('SHA-256', bytes);\n}";
  if (slug === "javascript-playground") return "const vals = [8, 13, 21, 34, 55];\nconsole.log('Fibonacci slice:', vals.reduce((a, b) => a + b, 0));";
  return "SPURFRAME local kinetic workbench — zero server transfers.";
}

export function DeveloperWorkbenchTool({ slug }: { slug: string }) {
  const [input, setInput] = useState(() => getDefaultDevInput(slug));
  const [secondary, setSecondary] = useState(() =>
    slug === "diff-checker"
      ? "studio: SPURFRAME\nmode: local\nuploads: zero\nspeed: 120fps"
      : slug === "ip-range-to-cidr"
        ? "192.168.1.10"
        : slug === "regex-tester" || slug === "regex-match-extractor" || slug === "regex-splitter"
          ? "\\b[A-Z][a-zA-Z0-9]+\\b"
          : "192.168.1.25",
  );
  const [regexFlags, setRegexFlags] = useState("g");
  const [decodeDir, setDecodeDir] = useState<"encode" | "decode">(
    slug.includes("decode") ? "decode" : "encode",
  );
  const [copied, setCopied] = useState(false);

  // Stateful controls for specialized interactive tools
  const [fromBase, setFromBase] = useState(10);
  const [toBase, setToBase] = useState(16);
  const [baseNumInput, setBaseNumInput] = useState("2026");

  const [chmodMask, setChmodMask] = useState(0o755);
  const [splitPrefix, setSplitPrefix] = useState(26);
  const [jwtSecret, setJwtSecret] = useState("spurframe-local-signing-key");
  const [jwtOutput, setJwtOutput] = useState("");
  const [idList, setIdList] = useState<string[]>(() =>
    slug === "nanoid-generator" ? generateNanoIds(5) : generateUuidList(5),
  );
  const [gitignoreSel, setGitignoreSel] = useState<string[]>(["Node", "NextJS", "macOS", "Windows"]);

  // Http client state
  const [httpMethod, setHttpMethod] = useState("GET");
  const [httpUrl, setHttpUrl] = useState("https://httpbin.org/json");
  const [httpHeaders, setHttpHeaders] = useState('{\n  "Accept": "application/json"\n}');
  const [httpBody, setHttpBody] = useState("");
  const [httpResult, setHttpResult] = useState<{ status: string; elapsed: number; body: string; error?: string } | null>(null);
  const [httpLoading, setHttpLoading] = useState(false);

  // Keyboard tester state
  const [keyLog, setKeyLog] = useState<Array<{ key: string; code: string; loc: number; mods: string }>>([]);

  // Sandboxed JS console output
  const [jsLogs, setJsLogs] = useState<string[]>([]);

  // Code to image & App icon generator
  const [codeTheme, setCodeTheme] = useState<"forest" | "espresso" | "sky">("forest");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const iconFileRef = useRef<HTMLInputElement>(null);
  const [iconPreviewUrl, setIconPreviewUrl] = useState<string | null>(null);
  const [iconBusy, setIconBusy] = useState(false);

  // Search filter for reference tools
  const [refQuery, setRefQuery] = useState("");

  useEffect(() => {
    if (slug !== "keyboard-tester") return;
    function onKeyDown(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      const mods = [
        e.ctrlKey ? "Ctrl" : "",
        e.shiftKey ? "Shift" : "",
        e.altKey ? "Alt" : "",
        e.metaKey ? "Meta" : "",
      ]
        .filter(Boolean)
        .join("+");
      setKeyLog((prev) => [{ key: e.key, code: e.code, loc: e.location, mods: mods || "None" }, ...prev.slice(0, 11)]);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slug]);

  useEffect(() => {
    if (slug !== "code-to-image") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const lines = input.replace(/\r\n/g, "\n").split("\n").slice(0, 18);
    const width = 920;
    const height = Math.max(300, 160 + lines.length * 26);
    canvas.width = width;
    canvas.height = height;
    const bgOuter = codeTheme === "forest" ? "#0A291C" : codeTheme === "espresso" ? "#1A1816" : "#1453AD";
    const bgCard = "#101614";
    ctx.fillStyle = bgOuter;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = bgCard;
    ctx.beginPath();
    ctx.roundRect(48, 42, width - 96, height - 84, 24);
    ctx.fill();
    ["#FF5F56", "#FFBD2E", "#27C93F"].forEach((dot, i) => {
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(82 + i * 22, 74, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = "16px monospace";
    lines.forEach((line, idx) => {
      ctx.fillStyle = "#7D968A";
      ctx.fillText(String(idx + 1).padStart(2, " "), 76, 120 + idx * 26);
      ctx.fillStyle = "#C8FA46";
      ctx.fillText(line.slice(0, 74), 114, 120 + idx * 26);
    });
  }, [slug, input, codeTheme]);

  async function copyValue(val: string) {
    await navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // Computed output for text/codec/network tools
  const computed = useMemo(() => {
    try {
      if (slug === "base64" || slug === "base64-decode") {
        return { ok: true as const, out: decodeDir === "encode" ? encodeUtf8Base64(input) : decodeUtf8Base64(input) };
      }
      if (slug === "url-encoder" || slug === "url-decoder") {
        const enc = slug === "url-encoder" && decodeDir !== "decode";
        return { ok: true as const, out: enc ? encodeURIComponent(input) : decodeURIComponent(input) };
      }
      if (slug === "html-entities" || slug === "html-decode") {
        const enc = slug === "html-entities" && decodeDir !== "decode";
        return { ok: true as const, out: enc ? encodeHtmlEntities(input) : decodeHtmlEntities(input) };
      }
      if (slug === "hex-encoder" || slug === "hex-decoder") {
        const enc = slug === "hex-encoder" && decodeDir !== "decode";
        return { ok: true as const, out: enc ? encodeHex(input) : decodeHex(input) };
      }
      if (slug === "binary-converter") {
        return { ok: true as const, out: decodeDir === "encode" ? encodeBinary(input) : decodeBinary(input) };
      }
      if (slug === "octal-converter") {
        return { ok: true as const, out: decodeDir === "encode" ? encodeOctal(input) : decodeOctal(input) };
      }
      if (slug === "ascii-converter") {
        return { ok: true as const, out: textToAsciiCodes(input) };
      }
      if (slug === "unicode-converter" || slug === "code-point-converter") {
        return {
          ok: true as const,
          out: decodeDir === "encode" ? encodeUnicodeEscapes(input) : decodeUnicodeEscapes(input),
        };
      }
      if (slug === "base32-encoder") {
        return { ok: true as const, out: decodeDir === "encode" ? encodeBase32(input) : decodeBase32(input) };
      }
      if (slug === "rot13") return { ok: true as const, out: rot13(input) };
      if (slug === "morse-code") {
        return { ok: true as const, out: decodeDir === "encode" ? encodeMorse(input) : decodeMorse(input) };
      }
      if (slug === "unicode-inspector") {
        const chars = Array.from(input).slice(0, 64).map((ch) => {
          const cp = ch.codePointAt(0) ?? 0;
          const utf8Bytes = new TextEncoder().encode(ch).length;
          return `${JSON.stringify(ch)}  U+${cp.toString(16).toUpperCase().padStart(4, "0")}  Dec:${cp}  UTF8:${utf8Bytes}B`;
        });
        return { ok: true as const, out: chars.join("\n") };
      }
      if (slug === "number-base-converter") {
        return { ok: true as const, out: convertNumberBase(baseNumInput, fromBase, toBase) };
      }
      if (slug === "sql-formatter" || slug === "sql-minifier") {
        return { ok: true as const, out: formatSql(input, slug === "sql-minifier") };
      }
      if (slug === "sql-insert-generator") {
        const rows = JSON.parse(input) as Array<Record<string, unknown>>;
        if (!Array.isArray(rows) || !rows.length) throw new Error("Provide JSON array of row objects.");
        const cols = Object.keys(rows[0]);
        const vals = rows.map((r) => `(${cols.map((c) => (typeof r[c] === "number" ? r[c] : `'${String(r[c] ?? "").replace(/'/g, "''")}'`)).join(", ")})`).join(",\n  ");
        return { ok: true as const, out: `INSERT INTO records (${cols.join(", ")})\nVALUES\n  ${vals};` };
      }
      if (slug === "sql-in-clause") {
        const items = input.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
        return { ok: true as const, out: `WHERE column_name IN (\n  ${items.map((x) => (/^\d+$/.test(x) ? x : `'${x.replace(/'/g, "''")}'`)).join(", ")}\n)` };
      }
      if (slug === "xml-formatter" || slug === "xml-validator") {
        const res = formatXml(input);
        if (!res.valid) return { ok: false as const, err: res.error ?? "Invalid XML" };
        return { ok: true as const, out: slug === "xml-validator" ? `Valid XML document (${res.formatted.length} bytes).` : res.formatted };
      }
      if (slug === "html-formatter" || slug === "html-minifier") {
        return { ok: true as const, out: formatHtml(input, slug === "html-minifier") };
      }
      if (slug === "css-minifier") return { ok: true as const, out: formatCss(input, true) };
      if (slug === "yaml-formatter") return { ok: true as const, out: jsonToYaml(input) };
      if (slug === "mock-json") {
        const list = Array.from({ length: 5 }, (_, i) => ({
          id: crypto.randomUUID().slice(0, 8),
          user: `member_${i + 1}`,
          role: ["engineer", "designer", "analyst"][i % 3],
          active: i % 2 === 0,
        }));
        return { ok: true as const, out: JSON.stringify(list, null, 2) };
      }
      if (slug === "curl-converter" || slug === "curl-generator" || slug === "fetch-generator" || slug === "axios-generator" || slug === "httpie-generator") {
        const parsed = parseCurlCommand(input);
        const hStr = JSON.stringify(parsed.headers, null, 2);
        const target = slug === "axios-generator" ? "axios" : slug === "httpie-generator" ? "httpie" : slug === "curl-generator" ? "curl" : "fetch";
        if (target === "curl") {
          const hdrs = Object.entries(parsed.headers).map(([k, v]) => `-H '${k}: ${v}'`).join(" ");
          return { ok: true as const, out: `curl -X ${parsed.method} '${parsed.url}' ${hdrs}${parsed.body ? ` -d '${parsed.body}'` : ""}` };
        }
        if (target === "httpie") {
          const hdrs = Object.entries(parsed.headers).map(([k, v]) => `'${k}:${v}'`).join(" ");
          return { ok: true as const, out: `http ${parsed.method} '${parsed.url}' ${hdrs}` };
        }
        if (target === "axios") {
          return { ok: true as const, out: `await axios({\n  method: "${parsed.method}",\n  url: "${parsed.url}",\n  headers: ${hStr}${parsed.body ? `,\n  data: ${parsed.body}` : ""}\n});` };
        }
        return { ok: true as const, out: `await fetch("${parsed.url}", {\n  method: "${parsed.method}",\n  headers: ${hStr}${parsed.body ? `,\n  body: ${JSON.stringify(parsed.body)}` : ""}\n});` };
      }
      if (slug === "url-parser" || slug === "query-string-parser") {
        const u = new URL(input);
        return {
          ok: true as const,
          out: JSON.stringify(
            {
              protocol: u.protocol,
              host: u.host,
              pathname: u.pathname,
              params: Object.fromEntries(u.searchParams.entries()),
              hash: u.hash,
            },
            null,
            2,
          ),
        };
      }
      if (slug === "url-cleaner" || slug === "utm-cleaner") {
        const res = stripUtmFromUrl(input);
        return { ok: true as const, out: `${res.cleaned}\n\nRemoved tracking keys: ${res.removed.join(", ") || "none"}` };
      }
      if (slug === "query-string-builder") {
        const lines = input.split("\n").filter(Boolean);
        const params = new URLSearchParams();
        for (const l of lines) {
          const [k, ...rest] = l.split(/[=:]/);
          if (k) params.set(k.trim(), rest.join(":").trim());
        }
        return { ok: true as const, out: `?${params.toString()}` };
      }
      if (slug === "github-url-parser") {
        const u = new URL(input);
        const parts = u.pathname.split("/").filter(Boolean);
        const [owner, repo, mode, branch, ...pathParts] = parts;
        return {
          ok: true as const,
          out: JSON.stringify(
            {
              owner,
              repo,
              mode: mode || "repo",
              branch: branch || "main",
              filePath: pathParts.join("/"),
              rawUrl: owner && repo && branch ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${pathParts.join("/")}` : "",
            },
            null,
            2,
          ),
        };
      }
      if (slug === "subnet-calculator") {
        return { ok: true as const, out: JSON.stringify(calculateSubnet(input), null, 2) };
      }
      if (slug === "cidr-splitter") {
        return { ok: true as const, out: splitCidr(input, splitPrefix).join("\n") };
      }
      if (slug === "ip-range-to-cidr") {
        return { ok: true as const, out: rangeToCidrs(secondary, input).join("\n") };
      }
      if (slug === "ipv6-calculator") {
        return { ok: true as const, out: `Expanded: ${expandIpv6(input)}` };
      }
      if (slug === "ip-converter") {
        if (/^\d+$/.test(input.trim())) {
          const n = Number(input.trim());
          return { ok: true as const, out: `IPv4: ${intToIp(n)}\nHex: 0x${(n >>> 0).toString(16).padStart(8, "0")}` };
        }
        const n = ipToInt(input);
        return { ok: true as const, out: `Integer: ${n}\nHex: 0x${n.toString(16).padStart(8, "0")}\nBinary: ${n.toString(2).padStart(32, "0")}` };
      }
      if (slug === "cron-helper") {
        const d = describeCron(input);
        return { ok: true as const, out: `${d.summary}\n\nNext 5 UTC matches:\n${d.nextRuns.join("\n")}` };
      }
      if (slug === "timestamp-converter" || slug === "unix-timestamp") {
        const num = Number(input.trim());
        const d = Number.isFinite(num) && input.trim()
          ? new Date(Math.abs(num) < 1e12 ? num * 1000 : num)
          : new Date();
        return {
          ok: true as const,
          out: `ISO 8601: ${d.toISOString()}\nUnix sec: ${Math.floor(d.getTime() / 1000)}\nUnix ms: ${d.getTime()}\nLocal: ${d.toString()}`,
        };
      }
      if (slug === "semver-parser" || slug === "semver-calculator") {
        const s = parseSemver(input);
        return {
          ok: true as const,
          out: JSON.stringify(
            {
              ...s,
              nextPatch: `${s.major}.${s.minor}.${s.patch + 1}`,
              nextMinor: `${s.major}.${s.minor + 1}.0`,
              nextMajor: `${s.major + 1}.0.0`,
            },
            null,
            2,
          ),
        };
      }
      if (slug === "git-branch-name") {
        const clean = input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        return { ok: true as const, out: `feat/${clean}` };
      }
      if (slug === "conventional-commit") {
        return { ok: true as const, out: `feat(studio): ${input.trim().toLowerCase()}` };
      }
      if (slug === "regex-escape") {
        return { ok: true as const, out: input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") };
      }
      if (slug === "regex-splitter") {
        const re = new RegExp(secondary, regexFlags.replace("g", ""));
        return { ok: true as const, out: input.split(re).map((p, i) => `[${i}] ${p}`).join("\n") };
      }
      if (slug === "regex-tester" || slug === "regex-match-extractor") {
        const flags = regexFlags.includes("g") ? regexFlags : `${regexFlags}g`;
        const re = new RegExp(secondary, flags);
        const matches = Array.from(input.matchAll(re)).map((m, idx) => `${idx + 1}. ${m[0]} (index ${m.index ?? 0})`);
        return { ok: true as const, out: matches.length ? matches.join("\n") : "No matches found." };
      }
      return { ok: true as const, out: input };
    } catch (err) {
      return { ok: false as const, err: err instanceof Error ? err.message : "Processing error." };
    }
  }, [slug, input, secondary, regexFlags, decodeDir, baseNumInput, fromBase, toBase, splitPrefix]);

  // Dedicated: Live Keyboard Tester
  if (slug === "keyboard-tester") {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)]">
          <p className="font-display text-2xl font-bold">Press any key on your keyboard</p>
          <p className="mt-1 text-xs text-[var(--fg-on-forest-muted)]">
            Live local key event inspector capturing key value, physical code, location, and modifiers.
          </p>
        </div>
        {keyLog.length === 0 ? (
          <p className="rounded-2xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-muted)]">
            Waiting for keydown events anywhere outside text fields…
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {keyLog.map((k, i) => (
              <div key={i} className="rounded-2xl bg-[var(--bg-soft)] p-4">
                <p className="font-display text-lg font-bold text-[var(--fg-primary)]">{k.key === " " ? "Space" : k.key}</p>
                <p className="font-mono-tech mt-1 text-xs text-[var(--fg-muted)]">code: {k.code} | mods: {k.mods}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Dedicated: Browser / User Agent Inspector
  if (slug === "browser-info" || slug === "user-agent") {
    const info = typeof navigator !== "undefined" ? {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      cores: navigator.hardwareConcurrency ?? "unknown",
      viewport: `${window.innerWidth} x ${window.innerHeight}`,
      pixelRatio: window.devicePixelRatio,
      online: navigator.onLine,
    } : {};
    const out = JSON.stringify(info, null, 2);
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => void copyValue(out)} className="btn-forest inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold">
          <Copy size={14} /> <span>{copied ? "Copied" : "Copy report"}</span>
        </button>
        <pre className="font-mono-tech overflow-auto rounded-3xl bg-[var(--bg-soft)] p-5 text-xs text-[var(--fg-ink)]">{out}</pre>
      </div>
    );
  }

  // Dedicated: Chmod Calculator
  if (slug === "chmod-calculator") {
    const scopes = [
      { label: "Owner", shift: 6 },
      { label: "Group", shift: 3 },
      { label: "Public", shift: 0 },
    ];
    const bits = [
      { label: "Read (4)", val: 4 },
      { label: "Write (2)", val: 2 },
      { label: "Execute (1)", val: 1 },
    ];
    const octal = `0${chmodMask.toString(8).padStart(3, "0")}`;
    const sym = scopes
      .map((s) => {
        const digit = (chmodMask >> s.shift) & 7;
        return `${digit & 4 ? "r" : "-"}${digit & 2 ? "w" : "-"}${digit & 1 ? "x" : "-"}`;
      })
      .join("");
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {scopes.map((s) => (
            <div key={s.label} className="rounded-3xl bg-[var(--bg-soft)] p-5">
              <p className="font-display text-lg font-bold text-[var(--fg-primary)]">{s.label}</p>
              <div className="mt-3 space-y-2">
                {bits.map((b) => {
                  const checked = Boolean((chmodMask >> s.shift) & b.val);
                  return (
                    <label key={b.label} className="flex items-center gap-2 text-sm text-[var(--fg-ink)]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setChmodMask((m) => m ^ (b.val << s.shift))}
                        className="accent-studio-control h-4 w-4"
                      />
                      <span>{b.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[var(--bg-forest)] p-5 text-[var(--fg-on-forest)]">
          <div>
            <p className="font-mono-tech text-2xl font-bold text-[var(--accent-lime)]">chmod {chmodMask.toString(8).padStart(3, "0")} file</p>
            <p className="font-mono-tech mt-1 text-xs text-[var(--fg-on-forest-muted)]">Symbolic: {sym} | Octal: {octal}</p>
          </div>
          <button type="button" onClick={() => void copyValue(`chmod ${chmodMask.toString(8).padStart(3, "0")}`)} className="btn-lime rounded-full px-4 py-2 text-xs font-bold">
            {copied ? "Copied" : "Copy command"}
          </button>
        </div>
      </div>
    );
  }

  // Dedicated: Searchable Reference Tools
  if (slug === "http-status" || slug === "http-headers-reference" || slug === "mime-lookup" || slug === "git-commands" || slug === "ascii-table" || slug === "regex-library") {
    const q = refQuery.trim().toLowerCase();
    const rows: Array<[string, string]> =
      slug === "http-status"
        ? HTTP_STATUS_REF.map(([c, n, d]) => [`${c} ${n}`, d])
        : slug === "http-headers-reference"
          ? HTTP_HEADERS_REF
          : slug === "mime-lookup"
            ? MIME_REF
            : slug === "git-commands"
              ? GIT_CHEATSHEET
              : slug === "regex-library"
                ? REGEX_LIBRARY.map((r) => [`${r.name}: ${r.pattern}`, r.sample])
                : Array.from({ length: 95 }, (_, i) => {
                    const code = i + 32;
                    return [`Dec ${code} | 0x${code.toString(16).toUpperCase()}`, `Character: ${String.fromCharCode(code)}`];
                  });
    const filtered = rows.filter(([k, v]) => !q || k.toLowerCase().includes(q) || v.toLowerCase().includes(q));
    return (
      <div className="space-y-4">
        <input
          type="search"
          value={refQuery}
          onChange={(e) => setRefQuery(e.target.value)}
          placeholder="Filter reference entries…"
          aria-label="Filter reference entries"
          className="w-full rounded-full bg-[var(--bg-soft)] px-5 py-3 text-sm text-[var(--fg-ink)]"
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {filtered.slice(0, 60).map(([title, desc]) => (
            <button
              key={title}
              type="button"
              onClick={() => void copyValue(title)}
              className="rounded-2xl bg-[var(--bg-soft)] p-4 text-left transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
            >
              <p className="font-mono-tech text-xs font-bold">{title}</p>
              <p className="mt-1 text-xs opacity-80">{desc}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Dedicated: HTTP Client
  if (slug === "http-client") {
    async function sendRequest() {
      setHttpLoading(true);
      const t0 = performance.now();
      try {
        const hdrs = JSON.parse(httpHeaders || "{}") as Record<string, string>;
        const resp = await fetch(httpUrl, {
          method: httpMethod,
          headers: hdrs,
          body: httpMethod === "GET" || httpMethod === "HEAD" ? undefined : httpBody || undefined,
        });
        const text = await resp.text();
        setHttpResult({
          status: `${resp.status} ${resp.statusText}`,
          elapsed: Math.round(performance.now() - t0),
          body: text.slice(0, 12000),
        });
      } catch (err) {
        setHttpResult({
          status: "Blocked / Network Error",
          elapsed: Math.round(performance.now() - t0),
          body: "",
          error: err instanceof Error ? err.message : "CORS or network failure from browser context.",
        });
      } finally {
        setHttpLoading(false);
      }
    }
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <select value={httpMethod} onChange={(e) => setHttpMethod(e.target.value)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs font-bold text-[var(--fg-primary)]">
            {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => <option key={m}>{m}</option>)}
          </select>
          <input type="url" value={httpUrl} onChange={(e) => setHttpUrl(e.target.value)} className="font-mono-tech min-w-[240px] flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs text-[var(--fg-ink)]" />
          <button type="button" onClick={() => void sendRequest()} disabled={httpLoading} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold">
            <Send size={13} /> <span>{httpLoading ? "Sending…" : "Send"}</span>
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={5} value={httpHeaders} onChange={(e) => setHttpHeaders(e.target.value)} aria-label="Request headers JSON" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
          <textarea rows={5} value={httpBody} onChange={(e) => setHttpBody(e.target.value)} placeholder="Optional request body…" aria-label="Request body" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
        </div>
        {httpResult && (
          <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
            <p className="font-mono-tech text-xs font-bold text-[var(--fg-primary)]">
              Status: {httpResult.status} ({httpResult.elapsed} ms)
            </p>
            <pre className="font-mono-tech mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-xs text-[var(--fg-ink)]">
              {httpResult.error || httpResult.body}
            </pre>
          </div>
        )}
      </div>
    );
  }

  // Dedicated: Live HTML / JavaScript Sandboxed Playground
  if (slug === "html-playground" || slug === "javascript-playground") {
    const srcDoc = slug === "html-playground"
      ? input
      : `<script>const _log=console.log;console.log=(...a)=>{parent.postMessage({type:'sf-log',text:a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ')},'*');};try{${input}}catch(e){console.log('Error:',e.message);}</script>`;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setJsLogs((prev) => [...prev.slice(-12), `Run completed at ${new Date().toLocaleTimeString()}`])}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Play size={13} /> <span>Refresh sandbox</span>
          </button>
          <button type="button" onClick={() => void copyValue(input)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {copied ? "Copied" : "Copy source"}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={10} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Playground code" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-xs" />
          <div className="space-y-2 rounded-3xl bg-[var(--bg-soft)] p-4">
            <iframe title="Sandboxed live preview" sandbox="allow-scripts" srcDoc={srcDoc} className="h-56 w-full rounded-2xl bg-white" />
            {jsLogs.length > 0 && (
              <pre className="font-mono-tech text-[11px] text-[var(--fg-muted)]">{jsLogs.join("\n")}</pre>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Dedicated: Code to Image
  if (slug === "code-to-image") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {(["forest", "espresso", "sky"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setCodeTheme(t)} className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${codeTheme === t ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}>
                {t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              canvas.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "spurframe-code.png";
                a.click();
                URL.revokeObjectURL(url);
              });
            }}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Download size={14} /> <span>Export PNG</span>
          </button>
        </div>
        <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Code snippet" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
        <canvas ref={canvasRef} aria-label="Rendered code image canvas" className="w-full rounded-3xl" />
      </div>
    );
  }

  // Dedicated: App Icon Generator
  if (slug === "app-icon-generator") {
    async function exportIconZip() {
      if (!iconPreviewUrl) return;
      setIconBusy(true);
      try {
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        const img = new Image();
        img.src = iconPreviewUrl;
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
        for (const size of [64, 128, 192, 512, 1024]) {
          const c = document.createElement("canvas");
          c.width = size;
          c.height = size;
          const ctx = c.getContext("2d");
          ctx?.drawImage(img, 0, 0, size, size);
          const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
          if (blob) zip.file(`icon-${size}x${size}.png`, blob);
        }
        const out = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(out);
        const a = document.createElement("a");
        a.href = url;
        a.download = "app-icons.zip";
        a.click();
        URL.revokeObjectURL(url);
      } finally {
        setIconBusy(false);
      }
    }
    return (
      <div className="space-y-4">
        <input
          ref={iconFileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setIconPreviewUrl(URL.createObjectURL(f));
          }}
        />
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => iconFileRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Upload size={14} /> <span>Choose icon source image</span>
          </button>
          <button type="button" disabled={!iconPreviewUrl || iconBusy} onClick={() => void exportIconZip()} className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45">
            <Download size={14} /> <span>{iconBusy ? "Packaging ZIP…" : "Download icon bundle ZIP"}</span>
          </button>
        </div>
        {iconPreviewUrl && <img src={iconPreviewUrl} alt="Selected app icon preview" className="h-32 w-32 rounded-3xl object-cover" />}
      </div>
    );
  }

  // Dedicated: Diff Checker
  if (slug === "diff-checker") {
    const diff = computeLineDiff(input, secondary);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Original text" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
          <textarea rows={7} value={secondary} onChange={(e) => setSecondary(e.target.value)} aria-label="Modified text" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
        </div>
        <div className="overflow-hidden rounded-3xl bg-[var(--bg-soft)] p-4 font-mono-tech text-xs">
          {diff.map((row, idx) => (
            <div
              key={idx}
              className={`rounded px-3 py-1 ${
                row.type === "add"
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : row.type === "remove"
                    ? "bg-rose-500/20 text-rose-700 dark:text-rose-300"
                    : "text-[var(--fg-ink)]"
              }`}
            >
              {row.type === "add" ? "+ " : row.type === "remove" ? "- " : "  "}
              {row.line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Dedicated: ID & Token Generators (UUID, NanoID, JWT, Gitignore, Secret, Random String)
  if (slug === "uuid-generator" || slug === "nanoid-generator" || slug === "random-string" || slug === "secret-generator") {
    const regenerate = () => {
      if (slug === "uuid-generator") setIdList(generateUuidList(8));
      else if (slug === "nanoid-generator") setIdList(generateNanoIds(8, 21));
      else setIdList(Array.from({ length: 6 }, () => generateSecurePassword({ length: slug === "secret-generator" ? 40 : 24, upper: true, lower: true, digits: true, symbols: slug === "secret-generator" }).password));
    };
    const joined = idList.join("\n");
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={regenerate} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <RefreshCw size={14} /> <span>Regenerate batch</span>
          </button>
          <button type="button" onClick={() => void copyValue(joined)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {copied ? "Copied" : "Copy all"}
          </button>
        </div>
        <pre className="font-mono-tech rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-primary)]">{joined}</pre>
      </div>
    );
  }

  if (slug === "jwt-generator") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <input value={jwtSecret} onChange={(e) => setJwtSecret(e.target.value)} aria-label="HMAC secret" className="font-mono-tech flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <button
            type="button"
            onClick={async () => {
              const token = await signJwtHs256({ alg: "HS256", typ: "JWT" }, { sub: "spurframe", iat: Math.floor(Date.now() / 1000) }, jwtSecret);
              setJwtOutput(token);
            }}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Terminal size={14} /> <span>Sign HS256 JWT</span>
          </button>
        </div>
        <pre className="font-mono-tech break-all whitespace-pre-wrap rounded-3xl bg-[var(--bg-soft)] p-5 text-xs">{jwtOutput || "Click Sign HS256 JWT to sign locally using Web Crypto HMAC-SHA256."}</pre>
      </div>
    );
  }

  if (slug === "gitignore-generator") {
    const combined = gitignoreSel.map((k) => `# ${k}\n${GITIGNORE_PRESETS[k] ?? ""}`).join("\n");
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {Object.keys(GITIGNORE_PRESETS).map((k) => {
            const active = gitignoreSel.includes(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => setGitignoreSel((prev) => (active ? prev.filter((x) => x !== k) : [...prev, k]))}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold ${active ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}
              >
                {k}
              </button>
            );
          })}
          <button type="button" onClick={() => downloadTextFile(combined, ".gitignore")} className="btn-forest ml-auto inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold">
            <Download size={14} /> <span>Download .gitignore</span>
          </button>
        </div>
        <pre className="font-mono-tech rounded-3xl bg-[var(--bg-soft)] p-5 text-xs">{combined}</pre>
      </div>
    );
  }

  // Standard input -> output Developer Studio workbench
  const showDirectionToggle = [
    "base64", "url-encoder", "html-entities", "hex-encoder",
    "binary-converter", "octal-converter", "unicode-converter", "code-point-converter",
    "base32-encoder", "morse-code",
  ].includes(slug);

  const showRegexControls = ["regex-tester", "regex-match-extractor", "regex-splitter"].includes(slug);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {showDirectionToggle && (
            <div className="inline-flex rounded-full bg-[var(--bg-soft)] p-1">
              {(["encode", "decode"] as const).map((dir) => (
                <button key={dir} type="button" onClick={() => setDecodeDir(dir)} className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${decodeDir === dir ? "tab-active-pill" : "text-[var(--fg-muted)]"}`}>
                  {dir}
                </button>
              ))}
            </div>
          )}
          {slug === "number-base-converter" && (
            <div className="flex flex-wrap items-center gap-2">
              <input value={baseNumInput} onChange={(e) => setBaseNumInput(e.target.value)} aria-label="Number value" className="font-mono-tech w-28 rounded-full bg-[var(--bg-soft)] px-4 py-1.5 text-xs" />
              <select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className="rounded-full bg-[var(--bg-soft)] px-3 py-1.5 text-xs">
                {[2, 8, 10, 16, 36].map((b) => <option key={b} value={b}>From base {b}</option>)}
              </select>
              <select value={toBase} onChange={(e) => setToBase(Number(e.target.value))} className="rounded-full bg-[var(--bg-soft)] px-3 py-1.5 text-xs">
                {[2, 8, 10, 16, 36].map((b) => <option key={b} value={b}>To base {b}</option>)}
              </select>
            </div>
          )}
          {slug === "cidr-splitter" && (
            <label className="flex items-center gap-2 text-xs font-semibold">
              <span>Target prefix /{splitPrefix}</span>
              <input type="range" min={16} max={32} value={splitPrefix} onChange={(e) => setSplitPrefix(Number(e.target.value))} />
            </label>
          )}
          <button type="button" onClick={() => setInput(getDefaultDevInput(slug))} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs">
            <RotateCcw size={13} /> <span>Reset sample</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!computed.ok}
            onClick={() => computed.ok && void copyValue(computed.out)}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied" : "Copy output"}</span>
          </button>
          <button
            type="button"
            disabled={!computed.ok}
            onClick={() => computed.ok && downloadTextFile(computed.out, `${slug}-output.txt`)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            <Download size={14} /> <span>Download</span>
          </button>
        </div>
      </div>

      {showRegexControls && (
        <div className="flex flex-wrap gap-2">
          <input value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="Regex pattern" aria-label="Regex pattern" className="font-mono-tech flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs" />
          <input value={regexFlags} onChange={(e) => setRegexFlags(e.target.value)} placeholder="Flags" aria-label="Regex flags" className="font-mono-tech w-24 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs" />
        </div>
      )}

      {slug === "ip-range-to-cidr" && (
        <div className="flex flex-wrap gap-2">
          <input value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="Start IP" aria-label="Start IP" className="font-mono-tech flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="End IP" aria-label="End IP" className="font-mono-tech flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs" />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {slug !== "number-base-converter" && slug !== "ip-range-to-cidr" && (
          <textarea
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Developer tool input"
            className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-xs text-[var(--fg-ink)]"
          />
        )}
        <pre className="font-mono-tech min-h-[210px] overflow-auto whitespace-pre-wrap break-all rounded-3xl bg-[var(--bg-soft)] p-5 text-xs text-[var(--fg-ink)]">
          {computed.ok ? computed.out : computed.err}
        </pre>
      </div>
    </div>
  );
}
