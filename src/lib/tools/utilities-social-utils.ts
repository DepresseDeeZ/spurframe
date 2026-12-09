/**
 * Client-side scientific math, engineering units, dates, finance, barcodes, and social formatters.
 */

export type UnitDomain = "length" | "weight" | "speed" | "area" | "volume" | "bytes";

export const UNIT_FACTORS: Record<UnitDomain, Record<string, number>> = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  weight: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.02834952, tonne: 1000 },
  speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  area: { sqm: 1, sqkm: 1_000_000, sqft: 0.092903, acre: 4046.856, hectare: 10_000 },
  volume: { l: 1, ml: 0.001, gal: 3.78541, cup: 0.236588, floz: 0.0295735 },
  bytes: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
};

export function convertUnitValue(domain: UnitDomain, value: number, from: string, to: string): number {
  const table = UNIT_FACTORS[domain];
  const f = table[from] ?? 1;
  const t = table[to] ?? 1;
  return (value * f) / t;
}

export function convertTemperature(value: number, from: "C" | "F" | "K", to: "C" | "F" | "K"): number {
  const c = from === "C" ? value : from === "F" ? ((value - 32) * 5) / 9 : value - 273.15;
  if (to === "C") return c;
  if (to === "F") return (c * 9) / 5 + 32;
  return c + 273.15;
}

export function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.min(3999, Math.floor(num)));
  const pairs: Array<[number, string]> = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let rem = n;
  let out = "";
  for (const [v, sym] of pairs) {
    while (rem >= v) {
      out += sym;
      rem -= v;
    }
  }
  return out;
}

export function fromRomanNumeral(roman: string): number {
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const s = roman.trim().toUpperCase();
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = map[s[i]] ?? 0;
    const nxt = map[s[i + 1]] ?? 0;
    total += cur < nxt ? -cur : cur;
  }
  return total;
}

export function safeEvaluateMath(expr: string): number {
  // Shunting-yard arithmetic parser supporting +, -, *, /, ^, parentheses, and math constants/functions (no eval).
  const normalized = expr
    .replace(/\bpi\b/gi, String(Math.PI))
    .replace(/\be\b/g, String(Math.E))
    .replace(/\s+/g, "");
  const tokens = normalized.match(/\d+(?:\.\d+)?|[A-Za-z]+|[+\-*/^()]/g);
  if (!tokens) throw new Error("Empty math expression.");

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): number {
    let val = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePow();
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parsePow();
      val = op === "*" ? val * right : val / right;
    }
    return val;
  }

  function parsePow(): number {
    const base = parseUnary();
    if (peek() === "^") {
      consume();
      return base ** parsePow();
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === "-") {
      consume();
      return -parseUnary();
    }
    if (peek() === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const t = consume();
    if (!t) throw new Error("Unexpected end of expression.");
    if (t === "(") {
      const inside = parseExpr();
      if (consume() !== ")") throw new Error("Missing closing parenthesis.");
      return inside;
    }
    if (/^\d+(?:\.\d+)?$/.test(t)) return Number(t);
    if (peek() === "(") {
      consume();
      const arg = parseExpr();
      if (consume() !== ")") throw new Error("Missing function closing parenthesis.");
      const fn = t.toLowerCase();
      if (fn === "sqrt") return Math.sqrt(arg);
      if (fn === "sin") return Math.sin(arg);
      if (fn === "cos") return Math.cos(arg);
      if (fn === "tan") return Math.tan(arg);
      if (fn === "log") return Math.log10(arg);
      if (fn === "ln") return Math.log(arg);
      if (fn === "abs") return Math.abs(arg);
    }
    throw new Error(`Unsupported token "${t}".`);
  }

  const res = parseExpr();
  if (pos !== tokens.length) throw new Error("Unexpected trailing tokens.");
  return res;
}

export function isPrime(n: number): { prime: boolean; factors: number[] } {
  const num = Math.floor(Math.abs(n));
  if (num < 2) return { prime: false, factors: [] };
  const factors: number[] = [];
  let rem = num;
  for (let d = 2; d * d <= rem; d++) {
    while (rem % d === 0) {
      factors.push(d);
      rem /= d;
    }
  }
  if (rem > 1) factors.push(rem);
  return { prime: factors.length === 1, factors };
}

export function gcdTwo(a: number, b: number): number {
  let x = Math.abs(Math.floor(a));
  let y = Math.abs(Math.floor(b));
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

export function splitSocialThread(text: string, limit = 280): string[] {
  const maxChars = Math.max(40, Math.min(2000, limit - 8));
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rawChunks: string[] = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) current = candidate;
    else {
      if (current) rawChunks.push(current);
      current = w;
    }
  }
  if (current) rawChunks.push(current);
  return rawChunks.map((c, idx) => `${c} (${idx + 1}/${rawChunks.length})`);
}

export function computeEanCheckDigit(digits12: string): string {
  const clean = digits12.replace(/\D/g, "").padEnd(12, "0").slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(clean[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return `${clean}${check}`;
}
