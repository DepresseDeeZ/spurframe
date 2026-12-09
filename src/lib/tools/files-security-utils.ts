/**
 * Client-side binary inspection, AES-256-GCM encryption, TOTP, keypairs, and DXF parsing.
 */

export function detectFileSignature(bytes: Uint8Array, fileName = ""): string {
  const hex = (len: number) =>
    Array.from(bytes.slice(0, len))
      .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
      .join(" ");
  const head = hex(8);
  if (head.startsWith("89 50 4E 47 0D 0A 1A 0A")) return "PNG Image (image/png)";
  if (head.startsWith("FF D8 FF")) return "JPEG Image (image/jpeg)";
  if (head.startsWith("47 49 46 38")) return "GIF Image (image/gif)";
  if (head.startsWith("25 50 44 46")) return "PDF Document (application/pdf)";
  if (head.startsWith("50 4B 03 04") || head.startsWith("50 4B 05 06")) return "ZIP / OOXML Archive (application/zip)";
  if (head.startsWith("52 49 46 46")) {
    const fourcc = new TextDecoder("ascii").decode(bytes.slice(8, 12));
    if (fourcc === "WEBP") return "WebP Image (image/webp)";
    if (fourcc === "WAVE") return "WAV Audio (audio/wav)";
    return "RIFF Container";
  }
  if (head.startsWith("49 44 33") || head.startsWith("FF FB")) return "MP3 Audio (audio/mpeg)";
  if (head.startsWith("1A 45 DF A3")) return "WebM / Matroska Media (video/webm)";
  if (head.startsWith("4D 5A")) return "PE / Windows Executable (application/vnd.microsoft.portable-executable)";
  if (head.startsWith("7F 45 4C 46")) return "ELF Binary";
  const sample = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(0, 256)).trimStart();
  if (sample.startsWith("<svg")) return "SVG Vector Graphic (image/svg+xml)";
  if (sample.startsWith("{") || sample.startsWith("[")) return "Likely JSON Payload (application/json)";
  if (fileName.toLowerCase().endsWith(".dxf") || sample.includes("SECTION\n")) return "AutoCAD DXF Vector (image/vnd.dxf)";
  return `Binary / Text Stream (magic: ${hex(4) || "empty"})`;
}

export function formatHexDump(bytes: Uint8Array, limit = 1024): string {
  const slice = bytes.slice(0, limit);
  const lines: string[] = [];
  for (let offset = 0; offset < slice.length; offset += 16) {
    const chunk = slice.slice(offset, offset + 16);
    const hexPart = Array.from(chunk, (b) => b.toString(16).padStart(2, "0")).join(" ").padEnd(47, " ");
    const asciiPart = Array.from(chunk, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${offset.toString(16).padStart(8, "0")}  ${hexPart}  |${asciiPart}|`);
  }
  if (bytes.length > limit) lines.push(`… showing first ${limit} of ${bytes.length} bytes`);
  return lines.join("\n");
}

async function deriveAesKey(password: string, salt: Uint8Array, usage: KeyUsage[]): Promise<CryptoKey> {
  const raw = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 120_000, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    usage,
  );
}

export async function encryptBytesAesGcm(data: Uint8Array, password: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt, ["encrypt"]);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data as BufferSource);
  const cipherBytes = new Uint8Array(cipher);
  const out = new Uint8Array(4 + 16 + 12 + cipherBytes.length);
  out.set([0x53, 0x46, 0x45, 0x31], 0); // "SFE1" envelope
  out.set(salt, 4);
  out.set(iv, 20);
  out.set(cipherBytes, 32);
  return out;
}

export async function decryptBytesAesGcm(envelope: Uint8Array, password: string): Promise<Uint8Array> {
  if (envelope.length < 33 || envelope[0] !== 0x53 || envelope[1] !== 0x46 || envelope[2] !== 0x45) {
    throw new Error("Invalid encrypted SPURFRAME payload header.");
  }
  const salt = envelope.slice(4, 20);
  const iv = envelope.slice(20, 32);
  const cipher = envelope.slice(32);
  const key = await deriveAesKey(password, salt, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
  return new Uint8Array(plain);
}

export async function computeTotpCode(base32Secret: string, epochSec = Math.floor(Date.now() / 1000)): Promise<{ code: string; remainingSec: number }> {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = base32Secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let val = 0;
  const keyBytes: number[] = [];
  for (const ch of clean) {
    val = (val << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      keyBytes.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const step = Math.floor(epochSec / 30);
  const counter = new Uint8Array(8);
  let rem = step;
  for (let i = 7; i >= 0; i--) {
    counter[i] = rem & 0xff;
    rem = Math.floor(rem / 256);
  }
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(keyBytes.length ? keyBytes : [0]),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const hmac = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, counter));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const bin =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return {
    code: String(bin % 1_000_000).padStart(6, "0"),
    remainingSec: 30 - (epochSec % 30),
  };
}

function arrayBufferToPem(buf: ArrayBuffer, label: string): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin).replace(/(.{64})/g, "$1\n");
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

export async function generateCryptoKeyPairPem(): Promise<{ publicPem: string; privatePem: string }> {
  const pair = await crypto.subtle.generateKey(
    { name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["encrypt", "decrypt"],
  );
  const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
  const pkcs8 = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return {
    publicPem: arrayBufferToPem(spki, "PUBLIC KEY"),
    privatePem: arrayBufferToPem(pkcs8, "PRIVATE KEY"),
  };
}

const EFF_WORDS = [
  "amber", "anchor", "atlas", "beacon", "botanic", "breeze", "canyon", "cedar",
  "cobalt", "compass", "copper", "crimson", "cypress", "desert", "emerald", "falcon",
  "fern", "fjord", "forest", "glacier", "granite", "harbor", "horizon", "indigo",
  "ivory", "jasper", "kinetic", "lantern", "larch", "laurel", "meadow", "obsidian",
  "olive", "onyx", "orchard", "pebble", "prairie", "quartz", "redwood", "ripple",
  "river", "saffron", "sequoia", "shadow", "signal", "spruce", "summit", "timber",
  "topaz", "valley", "vector", "velvet", "vertex", "willow", "zephyr", "zenith",
];

export function generatePassphrase(words = 5, sep = "-"): string {
  const arr = new Uint32Array(Math.max(3, Math.min(12, words)));
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => EFF_WORDS[n % EFF_WORDS.length]).join(sep);
}

export interface DxfEntityLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function parseDxfLines(text: string): DxfEntityLine[] {
  const raw = text.replace(/\r\n/g, "\n").split("\n").map((l) => l.trim());
  const out: DxfEntityLine[] = [];
  for (let i = 0; i < raw.length - 1; i += 2) {
    if (raw[i] === "0" && raw[i + 1] === "LINE") {
      let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
      for (let j = i + 2; j < raw.length - 1; j += 2) {
        const code = raw[j];
        const val = raw[j + 1];
        if (code === "0") break;
        if (code === "10") x1 = Number(val) || 0;
        if (code === "20") y1 = Number(val) || 0;
        if (code === "11") x2 = Number(val) || 0;
        if (code === "21") y2 = Number(val) || 0;
      }
      out.push({ x1, y1, x2, y2 });
    }
  }
  return out;
}
