import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

function getSigningKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET wajib diisi dengan secret acak minimal 32 karakter.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(admin) {
  const token = await new SignJWT({
    id: admin.id,
    username: admin.username,
    role: "admin",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSigningKey());

  (await cookies()).set("himpana_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 43200,
  });
}

export async function getSession() {
  try {
    const token = (await cookies()).get("himpana_session")?.value;
    if (!token) return null;
    return (await jwtVerify(token, getSigningKey())).payload;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
