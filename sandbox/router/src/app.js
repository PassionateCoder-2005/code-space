import express from "express";
import http from "http";
import { createProxyMiddleware } from "http-proxy-middleware";
import morgan from "morgan";
import { refreshTTL } from "./config/redis.js";

const app = express();
app.use(morgan("combined"));

const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.get("/api/status/healthz", (req, res) => {
  res.status(200).json({ status: "ok" });
});
app.get("/api/status/readyz", (req, res) => {
  res.status(200).json({ status: "ready" });
});

const proxies = {};
const agentProxies = {};

function getProxy(sandboxId) {
  if (!proxies[sandboxId]) {
    proxies[sandboxId] = createProxyMiddleware({
      target: `http://sandbox-service-${sandboxId}`,
      changeOrigin: true,
    });
  }
  return proxies[sandboxId];
}

function getAgentProxy(sandboxId) {
  if (!agentProxies[sandboxId]) {
    agentProxies[sandboxId] = createProxyMiddleware({
      target: `http://sandbox-service-${sandboxId}:3000`,
      changeOrigin: true,
      // Add CORS headers for the agent proxy
      on: {
        proxyRes: (proxyRes, req) => {
          if (req.headers.origin !== frontendOrigin) return;

          proxyRes.headers["access-control-allow-origin"] = frontendOrigin;
          proxyRes.headers["access-control-allow-methods"] = "GET, POST, PATCH, DELETE, OPTIONS";
          proxyRes.headers["access-control-allow-headers"] = "Content-Type, Authorization";

          const vary = proxyRes.headers.vary;
          if (!String(vary || "").split(",").some((value) => value.trim().toLowerCase() === "origin")) {
            proxyRes.headers.vary = vary ? `${vary}, Origin` : "Origin";
          }
        },
      },
    });
  }
  return agentProxies[sandboxId];
}
// Middleware to handle CORS for agent subdomain

app.use((req, res, next) => {
  const hostParts = req.headers.host?.split(".");
  if (hostParts?.[1] !== "agent") return next();

  const allowedOrigin = req.get("Origin") === frontendOrigin;
  res.vary("Origin");

  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", frontendOrigin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(allowedOrigin ? 204 : 403);
  }

  return next();
});

app.use(async(req, res, next) => {
  const parts = req.headers.host.split(".");
  const sandboxId = parts[0];
  await refreshTTL(sandboxId); // Refresh the TTL for the sandbox key in Redis
  if (parts[1] === "agent") {
    return getAgentProxy(sandboxId)(req, res, next);
  }
  return getProxy(sandboxId)(req, res, next);
});

const server = http.createServer(app);

server.on("upgrade", (req, socket, head) => {
  const parts = req.headers.host.split(".");
  const sandboxId = parts[0];
  const type = parts[1];
  console.log(`Upgrade request: ${req.headers.host}, sandboxId: ${sandboxId}, type: ${type}`);

  if (type === "agent") {
    getAgentProxy(sandboxId).upgrade(req, socket, head);
  } else if (type === "preview") {
    getProxy(sandboxId).upgrade(req, socket, head);
  } else {
    socket.destroy();
  }
});

export default server;