// @ts-nocheck
import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { createContext } from "./_core/context";
import { appRouter } from "./routers";
import { applySecurityHeaders } from "./_core/securityHeaders";

const app = express();

app.disable('x-powered-by');

app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ limit: "12mb", extended: true }));
app.use((req, res, next) => {
  applySecurityHeaders(res);
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  next();
});

const trpcMiddleware = createExpressMiddleware({
  router: appRouter,
  createContext,
});

app.use(trpcMiddleware);

export default app;
