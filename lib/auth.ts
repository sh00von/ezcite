import { jwtVerify, SignJWT } from "jose";

const getSecretKey = () => {
  const secret = process.env.ADMIN_PASSWORD || "admin";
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
