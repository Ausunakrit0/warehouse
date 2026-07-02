import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { db } from "./db";

const secret = new TextEncoder().encode(process.env.JWT_SECRET || "warehouse-secret-change-in-production");
const COOKIE_NAME = "token";

export async function signToken(userId: number, role: string) {
  const token = await new SignJWT({ sub: String(userId), role })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return token;
}

export async function getSession() {
  // Fast path: use headers set by proxy (avoids duplicate JWT verify)
  const heads = await headers();
  const userIdHeader = heads.get("x-user-id");
  if (userIdHeader) {
    const user = await db.user.findUnique({
      where: { id: Number(userIdHeader) },
      select: { id: true, username: true, role: true },
    });
    if (user) return user;
  }

  // Fallback: verify JWT directly (for non-HTTP contexts)
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    const userId = Number(payload.sub);
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, role: true },
    });
    return user;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
