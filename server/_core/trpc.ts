import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

function isTrustedAdminMutationOrigin(ctx: TrpcContext) {
  const origin = ctx.req.headers.origin;
  const referer = ctx.req.headers.referer;
  const host = ctx.req.headers.host;

  if (!host || Array.isArray(host)) return false;

  const candidates = [origin, referer].filter((value): value is string => typeof value === "string" && value.length > 0);

  if (candidates.length === 0) {
    return true;
  }

  return candidates.every((value) => {
    try {
      return new URL(value).host === host;
    } catch {
      return false;
    }
  });
}

const requireAdminSession = t.middleware(async opts => {
  const { ctx, next, type } = opts;

  if (!ctx.isAdminSession || !ctx.adminUser) {
    throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
  }

  if (type === "mutation" && !isTrustedAdminMutationOrigin(ctx)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Invalid admin request origin." });
  }

  return next({
    ctx: {
      ...ctx,
        isAdminSession: true,
        adminUser: ctx.adminUser,
    },
  });
});

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);

export const adminSessionProcedure = t.procedure.use(requireAdminSession);
