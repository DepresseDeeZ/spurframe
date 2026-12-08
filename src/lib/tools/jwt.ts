export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  issuedAt: string | null;
  expiresAt: string | null;
  notBefore: string | null;
  isExpired: boolean | null;
}

function decodeBase64UrlToUtf8(segment: string): string {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function formatEpochClaim(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const date = new Date(value * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function decodeJwtToken(token: string, nowMs: number = Date.now()): DecodedJwt {
  const trimmed = token.trim();
  if (!trimmed) {
    throw new Error("Paste a JWT token to decode its header and payload.");
  }

  const parts = trimmed.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1]) {
    throw new Error("A valid JWT must have three dot-separated segments (header.payload.signature).");
  }

  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(decodeBase64UrlToUtf8(parts[0]));
  } catch {
    throw new Error("Unable to parse JWT header as Base64URL JSON.");
  }

  try {
    payload = JSON.parse(decodeBase64UrlToUtf8(parts[1]));
  } catch {
    throw new Error("Unable to parse JWT payload as Base64URL JSON.");
  }

  if (typeof header !== "object" || header === null || Array.isArray(header)) {
    throw new Error("JWT header must decode to a JSON object.");
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new Error("JWT payload must decode to a JSON object.");
  }

  const recordPayload = payload as Record<string, unknown>;
  const exp = typeof recordPayload.exp === "number" ? recordPayload.exp : null;

  return {
    header: header as Record<string, unknown>,
    payload: recordPayload,
    signature: parts[2],
    issuedAt: formatEpochClaim(recordPayload.iat),
    expiresAt: formatEpochClaim(recordPayload.exp),
    notBefore: formatEpochClaim(recordPayload.nbf),
    isExpired: exp !== null ? exp * 1000 < nowMs : null,
  };
}
