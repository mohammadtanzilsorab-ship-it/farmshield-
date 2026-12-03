/**
 * FarmShield AI 2.0 — Shared API helpers.
 */
import { NextResponse } from "next/server";
import { getSession } from "./session";
import { db } from "./db";

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.uid },
    select: { id: true, name: true, email: true, locale: true },
  });
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "unauthorized", message: "Authentication required." },
        { status: 401 },
      ),
    };
  }
  return { user, response: null };
}

export function errorResponse(
  message: string,
  status = 400,
  code = "bad_request",
) {
  return NextResponse.json({ error: code, message }, { status });
}

export function okResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

/** Validate an email address without regex complexity. */
export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  if (!parts[0] || !parts[1]) return false;
  if (!parts[1].includes(".")) return false;
  return /^[\w!#$%&'*+/=?`{|}~^.-]+$/i.test(parts[0]) && /^[\w.-]+$/i.test(parts[1]);
}
