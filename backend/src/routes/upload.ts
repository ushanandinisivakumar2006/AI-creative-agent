import { Router } from "express";
import multer from "multer";
import { uploadReferenceFile } from "../services/agentService.js";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      const err = new Error(
        `Unsupported file format "${file.mimetype}". Please upload PNG, JPG, WEBP, or GIF images.`
      ) as Error & { status?: number };
      err.status = 400;
      cb(err);
      return;
    }
    cb(null, true);
  },
});

export const uploadRouter = Router();

uploadRouter.post("/", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({
        error: {
          code: "MISSING_FILE",
          message: "No file was uploaded. Please select an image to attach.",
          retryable: false,
        },
      });
      return;
    }

    const url = await uploadReferenceFile(
      req.file.buffer,
      req.file.mimetype,
      req.file.originalname
    );

    res.json({
      url,
      mimeType: req.file.mimetype,
      fileName: req.file.originalname,
      size: req.file.size,
    });
  } catch (err) {
    next(err);
  }
});
