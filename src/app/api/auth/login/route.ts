/**
 * POST /api/v1/auth/login
 * Body: { email, password }
 */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { setSession } from "@/lib/session";
import { errorResponse, okResponse } from "@/lib/api";

export async function POST(req: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON body.", 400, "invalid_body");
  }

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (!email || !password)
    return errorResponse("Email and password are required.", 400, "missing_credentials");

  const user = await db.user.findUnique({ where: { email } });
  if (!user)
    return errorResponse("Invalid email or password.", 401, "invalid_credentials");

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok)
    return errorResponse("Invalid email or password.", 401, "invalid_credentials");

  await setSession({
    uid: user.id,
    name: user.name,
    email: user.email,
    locale: user.locale,
  });

  return okResponse({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      locale: user.locale,
      createdAt: user.createdAt,
    },
  });
}
