import { Router } from "express";
import { config } from "../config/env.js";
import { checkFalAgentConnection } from "../services/agentService.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "lunova-backend",
    falConfigured: config.hasFalKey,
    allowFreeFallback: config.allowFreeFallback,
    timestamp: new Date().toISOString(),
  });
});

healthRouter.get("/fal", async (_req, res) => {
  const result = await checkFalAgentConnection();
  res.json(result);
});
