/**
 * POST /api/v1/auth/register
 * Body: { name, email, password }
 *
 * Creates a user, hashes the password (PBKDF2), and sets a session
 * cookie. Returns the public user object.
 */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { setSession } from "@/lib/session";
import { errorResponse, isValidEmail, okResponse } from "@/lib/api";

const MAX_NAME = 80;
const MAX_EMAIL = 254;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

export async function POST(req: NextRequest) {
  let body: { name?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON body.", 400, "invalid_body");
  }

  const name = (body.name || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (!name || name.length > MAX_NAME)
    return errorResponse(`Name is required (max ${MAX_NAME} chars).`, 400, "invalid_name");
  if (!email || email.length > MAX_EMAIL || !isValidEmail(email))
    return errorResponse("A valid email is required.", 400, "invalid_email");
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD)
    return errorResponse(
      `Password must be ${MIN_PASSWORD}-${MAX_PASSWORD} characters.`,
      400,
      "invalid_password",
    );

  const existing = await db.user.findUnique({ where: { email } });
  if (existing)
    return errorResponse("An account with that email already exists.", 409, "email_taken");

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({
    data: { name, email, passwordHash, locale: "en" },
    select: { id: true, name: true, email: true, locale: true, createdAt: true },
  });

  await setSession({
    uid: user.id,
    name: user.name,
    email: user.email,
    locale: user.locale,
  });

  return okResponse({ user }, 201);
}
