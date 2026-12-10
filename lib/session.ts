import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export type Session = {
  kind: "guest" | "employee";
  id: number;
  name: string;
  role?: string;
  restaurantId?: number | null; // ресторан сотрудника (null = все)
};

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 дней

function sign(data: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET не задан в .env.local");
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export async function createSession(session: Session) {
  const payload = Buffer.from(
    JSON.stringify({ ...session, exp: Date.now() + MAX_AGE * 1000 })
  ).toString("base64url");

  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function getSession(): Promise<Session | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;

  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;

  const a = Buffer.from(signature);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const { exp, ...session } = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );
    if (exp < Date.now()) return null;
    return session as Session;
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}