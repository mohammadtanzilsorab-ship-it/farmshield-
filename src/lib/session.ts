/**
 * FarmShield AI 2.0 — Session management.
 *
 * Stateless session based on a signed cookie. The session payload is
 * `{ uid, name, email, locale }` JSON-encoded and HMAC-signed with
 * FARMSHIELD_SESSION_SECRET (falls back to a dev secret in non-prod).
 */
import { cookies } from "next/headers";

const COOKIE_NAME = "farmshield_session";
const DEV_SECRET = "farmshield-dev-secret-do-not-use-in-prod";

function getSecret(): string {
  return process.env.FARMSHIELD_SESSION_SECRET || DEV_SECRET;
}

async function hmacSign(message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface SessionPayload {
  uid: string;
  name: string;
  email: string;
  locale: string;
}

export async function createSessionCookie(
  payload: SessionPayload,
): Promise<string> {
  const body = btoa(JSON.stringify(payload));
  const sig = await hmacSign(body);
  return `${body}.${sig}`;
}

export async function parseSessionCookie(
  raw: string | undefined,
): Promise<SessionPayload | null> {
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const expected = await hmacSign(body);
  if (!(await constantTimeEqual(sig, expected))) return null;
  try {
    return JSON.parse(atob(body)) as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  return parseSessionCookie(raw);
}

export async function setSession(payload: SessionPayload): Promise<void> {
  const store = await cookies();
  const value = await createSessionCookie(payload);
  store.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;

✕Merlin

