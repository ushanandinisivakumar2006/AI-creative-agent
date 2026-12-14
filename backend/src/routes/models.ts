import { Router } from "express";
import { getModelCapabilities, listAvailableModels } from "../services/agentService.js";

export const modelsRouter = Router();

modelsRouter.get("/", async (_req, res, next) => {
  try {
    const models = await listAvailableModels();
    res.json(models);
  } catch (err) {
    next(err);
  }
});

modelsRouter.get("/capabilities", async (req, res, next) => {
  try {
    const endpointId = typeof req.query.endpointId === "string" ? req.query.endpointId.trim() : "";
    if (!endpointId) {
      res.status(400).json({
        error: {
          code: "INVALID_REQUEST",
          message: "Query parameter endpointId is required.",
          retryable: false,
        },
      });
      return;
    }
    const capabilities = await getModelCapabilities(endpointId);
    res.json(capabilities);
  } catch (err) {
    next(err);
  }
});
