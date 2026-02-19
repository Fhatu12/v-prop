export const agentSessionCookieName = "vprop_agent_session";
export const agentCsrfCookieName = "vprop_agent_csrf";

const fallbackSigningKey = "dev-agent-signing-key-local-only";
const sessionDurationSeconds = 60 * 60 * 8;

function getSigningKey(): string {
  const configuredKey = process.env.AGENT_COOKIE_SIGNING_KEY;
  if (configuredKey) {
    return configuredKey;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("AGENT_COOKIE_SIGNING_KEY is required in production");
  }

  return fallbackSigningKey;
}

function toHexString(input: ArrayBuffer): string {
  return Array.from(new Uint8Array(input))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function signPayload(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSigningKey()),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload),
  );

  return toHexString(signature);
}

export function safeCompare(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }

  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return mismatch === 0;
}

function getTimestampSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export async function createAgentSessionToken(): Promise<string> {
  const randomPart = crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
  const issuedAt = String(getTimestampSeconds());
  const payload = `${issuedAt}.${randomPart}`;
  const signature = await signPayload(payload);
  return `${payload}.${signature}`;
}

export async function verifyAgentSessionToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }

  const [issuedAt, randomPart, providedSignature] = parts;
  if (!issuedAt || !randomPart || !providedSignature) {
    return false;
  }

  const issuedAtNumber = Number.parseInt(issuedAt, 10);
  if (Number.isNaN(issuedAtNumber)) {
    return false;
  }

  if (getTimestampSeconds() - issuedAtNumber > sessionDurationSeconds) {
    return false;
  }

  const expectedSignature = await signPayload(`${issuedAt}.${randomPart}`);
  return safeCompare(expectedSignature, providedSignature);
}

export function getAgentCookieMaxAge(): number {
  return sessionDurationSeconds;
}

export function createAgentCsrfToken(): string {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(tokenBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
