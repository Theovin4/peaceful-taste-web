import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { readAdminSessionPayloadFromRequest, type AdminSessionPayload } from "./adminSession";
import { getSdk } from "./sdk";
import { findAdminUserById, getLegacySuperAdmin, type AdminActor } from "../admin-management-storage";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  isAdminSession: boolean;
  adminSession: AdminSessionPayload | null;
  adminUser: AdminActor | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await getSdk().authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  const adminSession = readAdminSessionPayloadFromRequest(opts.req);
  let adminUser: AdminActor | null = null;

  if (adminSession) {
    const storedUser = adminSession.userId
      ? await findAdminUserById(adminSession.userId)
      : await getLegacySuperAdmin();

    if (storedUser && storedUser.status === 'active') {
      adminUser = {
        id: storedUser.id,
        name: storedUser.name,
        email: storedUser.email,
        role: storedUser.role,
      };
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    isAdminSession: Boolean(adminUser),
    adminSession,
    adminUser,
  };
}
