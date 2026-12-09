import "dotenv/config";
import express from "express";
import { mountPeacefulGatewayReceiver } from '../gateway-express-route';
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { readAdminSessionFromRequest } from "./adminSession";
import { serveStatic, setupVite } from "./vite";
import {
  initializeAllWorkbooks,
  prepareInquiriesWorkbookDownload,
  prepareOrdersWorkbookDownload,
} from "../excel-storage";
import fs from "node:fs";
import { applySecurityHeaders } from "./securityHeaders";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.disable("x-powered-by");
  mountPeacefulGatewayReceiver(app);
  app.use(express.json({ limit: "12mb" }));
  app.use(express.urlencoded({ limit: "12mb", extended: true }));
  app.use((_req, res, next) => {
    applySecurityHeaders(res);
    next();
  });
  await initializeAllWorkbooks();

  app.get("/api/admin/export/orders", async (req, res) => {
    if (!readAdminSessionFromRequest(req)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const ordersFile = await prepareOrdersWorkbookDownload();

    if (!fs.existsSync(ordersFile)) {
      res.status(404).json({ error: "Orders workbook not found" });
      return;
    }

    res.download(ordersFile, "peaceful-taste-orders.xlsx");
  });

  app.get("/api/admin/export/inquiries", async (req, res) => {
    if (!readAdminSessionFromRequest(req)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const inquiriesFile = await prepareInquiriesWorkbookDownload();

    if (!fs.existsSync(inquiriesFile)) {
      res.status(404).json({ error: "Inquiries workbook not found" });
      return;
    }

    res.download(inquiriesFile, "peaceful-taste-inquiries.xlsx");
  });
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
