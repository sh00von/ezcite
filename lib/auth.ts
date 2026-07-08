import { jwtVerify, SignJWT } from "jose";

const getSecretKey = () => {
  const isProd = process.env.NODE_ENV === "production";
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (isProd) {
    if (!adminPassword || adminPassword === "admin") {
      throw new Error(
        "CRITICAL: ADMIN_PASSWORD environment variable must be configured in production and cannot be 'admin'.",
      );
    }
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (isProd) {
      throw new Error(
        "CRITICAL: JWT_SECRET environment variable must be configured in production.",
      );
    }
    // Fallback for development mode
    return new TextEncoder().encode(
      "dev_fallback_jwt_secret_key_at_least_32_characters_long",
    );
  }
  return new TextEncoder().encode(secret);
};

export async function signToken(payload: { authenticated: boolean }) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
  return token;
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as { authenticated: boolean };
  } catch (error) {
    return null;
  }
}
