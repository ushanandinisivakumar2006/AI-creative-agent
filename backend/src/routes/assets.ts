import { Router } from "express";
import fs from "node:fs";
import path from "node:path";
import { GENERATED_ASSETS_DIR } from "../services/fallbackService.js";

export const assetsRouter = Router();

assetsRouter.get("/:fileName", (req, res) => {
  const safeName = path.basename(req.params.fileName);
  const fullPath = path.join(GENERATED_ASSETS_DIR, safeName);

  if (!fs.existsSync(fullPath)) {
    res.status(404).json({
      error: {
        code: "ASSET_NOT_FOUND",
        message: "Asset not found.",
        retryable: false,
      },
    });
    return;
  }

  res.sendFile(fullPath);
});

assetsRouter.delete("/:fileName", (req, res) => {
  const safeName = path.basename(req.params.fileName);
  const fullPath = path.join(GENERATED_ASSETS_DIR, safeName);

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }

  res.json({ deleted: true, fileName: safeName });
});
