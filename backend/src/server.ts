import cors from "cors";
import express from "express";
import { config } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { assetsRouter } from "./routes/assets.js";
import { chatRouter } from "./routes/chat.js";
import { healthRouter } from "./routes/health.js";
import { modelsRouter } from "./routes/models.js";
import { uploadRouter } from "./routes/upload.js";

const app = express();

app.use(
  cors({
    origin: [config.frontendOrigin, "http://127.0.0.1:5173", "http://localhost:5173"],
    credentials: false,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "lunova-backend",
    message: "LUNOVA backend server is running. Open the web app at http://localhost:5173.",
    health: "/api/health",
  });
});

app.use("/api/health", healthRouter);
app.use("/api/models", modelsRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/chat", chatRouter);
app.use("/api/assets", assetsRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "API route not found.",
      retryable: false,
    },
  });
});

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(
    `[LUNOVA Backend] Server listening on http://localhost:${config.port} (FAL_KEY configured: ${config.hasFalKey})`
  );
});
