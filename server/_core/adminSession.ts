import crypto from "node:crypto";
import * as cookie from "cookie";
import type { Request, Response } from "express";
import { ENV } from "./env";
import type { AdminRole } from "../admin-management-storage";

export const ADMIN_COOKIE_NAME = "peaceful_taste_admin";
const ADMIN_SESSION_DURATION_MS = 1000 * 60 * 60 * 8;

export type AdminSessionPayload = {
  exp: number;
  userId?: string;
  email?: string;
  name?: string;
  role?: AdminRole;
};

function getAdminPassword() {
  const configuredPassword = process.env.ADMIN_PASSWORD?.trim();

  if (configuredPassword) {
    return configuredPassword;
  }

  if (ENV.isProduction) {
    throw new Error("ADMIN_PASSWORD must be set in production.");
  }

  return "peaceful123";
}

function getSigningSecret() {
  return ENV.cookieSecret || getAdminPassword();
}

function signValue(value: string) {
  return crypto.createHmac("sha256", getSigningSecret()).update(value).digest("hex");
}

export function isValidAdminPassword(password: string) {
  const expectedPassword = getAdminPassword();
  const provided = Buffer.from(password);
  const expected = Buffer.from(expectedPassword);

  if (provided.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(provided, expected);
}

export function createAdminSessionToken(admin?: {
  userId?: string;
  email?: string;
  name?: string;
  role?: AdminRole;
}) {
  const payload: AdminSessionPayload = {
    exp: Date.now() + ADMIN_SESSION_DURATION_MS,
    userId: admin?.userId,
    email: admin?.email,
    name: admin?.name,
    role: admin?.role,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = signValue(encoded);
  return `${encoded}.${signature}`;
}

export function readAdminSessionPayloadFromToken(token?: string | null): AdminSessionPayload | null {
  if (!token) return null;
  if (token.length > 2048) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expectedSignature = signValue(encoded);
  if (signature.length !== expectedSignature.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSessionPayload;
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
      return null;
    }
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export function verifyAdminSessionToken(token?: string | null) {
  return Boolean(readAdminSessionPayloadFromToken(token));
}

export function readAdminSessionPayloadFromRequest(req: Request) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookies = cookie.parse(cookieHeader);
  return readAdminSessionPayloadFromToken(cookies[ADMIN_COOKIE_NAME]);
}

export function readAdminSessionFromRequest(req: Request) {
  return Boolean(readAdminSessionPayloadFromRequest(req));
}

function buildCookieString(token: string, maxAge: number) {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];

  if (ENV.isProduction) {
    parts.push("Secure");
  }

  return parts.join("; ");
}

export function setAdminSessionCookie(res: Response, token: string) {
  res.append(
    "Set-Cookie",
    buildCookieString(token, Math.floor(ADMIN_SESSION_DURATION_MS / 1000))
  );
}

export function clearAdminSessionCookie(res: Response) {
  res.append(
    "Set-Cookie",
    buildCookieString("", 0)
  );
}
