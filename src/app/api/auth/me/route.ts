/** GET /api/v1/auth/me — returns the currently authenticated user. */
import { getCurrentUser, okResponse } from "@/lib/api";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return okResponse({ user: null });
  return okResponse({ user });
}
