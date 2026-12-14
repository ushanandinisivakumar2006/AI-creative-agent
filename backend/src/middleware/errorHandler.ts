import type { NextFunction, Request, Response } from "express";
import { AgentProtocolError, AgentRequestError, ApiError, ValidationError } from "@fal-ai/client";
import multer from "multer";
import { MissingApiKeyError } from "../config/falClient.js";

export interface FriendlyErrorPayload {
  error: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

/**
 * Maps internal or SDK errors to safe, user-friendly HTTP responses without exposing secrets or stack traces.
 */
export function mapErrorToFriendlyResponse(err: unknown): { status: number; payload: FriendlyErrorPayload } {
  if (err instanceof MissingApiKeyError) {
    return {
      status: 503,
      payload: {
        error: {
          code: err.code,
          message: err.message,
          retryable: false,
        },
      },
    };
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return {
        status: 400,
        payload: {
          error: {
            code: "FILE_TOO_LARGE",
            message: "Uploaded file exceeds the 10 MB size limit. Please choose a smaller image.",
            retryable: false,
          },
        },
      };
    }
    return {
      status: 400,
      payload: {
        error: {
          code: "UPLOAD_ERROR",
          message: err.message || "File upload failed.",
          retryable: false,
        },
      },
    };
  }

  if (err instanceof ValidationError) {
    return {
      status: 422,
      payload: {
        error: {
          code: "VALIDATION_ERROR",
          message: err.message || "Invalid input parameters for the selected model.",
          retryable: false,
        },
      },
    };
  }

  if (err instanceof AgentRequestError || err instanceof ApiError) {
    const status = err.status ?? 502;
    const rawMsg = err.message || "";

    if (status === 401 || /unauthorized|invalid.*key|authentication/i.test(rawMsg)) {
      return {
        status: 401,
        payload: {
          error: {
            code: "INVALID_API_KEY",
            message:
              "Authentication with fal.ai failed. Please verify that FAL_KEY in backend/.env is valid and has the AGENT permission preset.",
            retryable: false,
          },
        },
      };
    }

    if (status === 402 || /credit|balance|exhausted|billing|payment/i.test(rawMsg)) {
      return {
        status: 402,
        payload: {
          error: {
            code: "INSUFFICIENT_CREDITS",
            message:
              "Insufficient fal.ai account credits or account locked. Top up your balance at fal.ai/dashboard/billing.",
            retryable: false,
          },
        },
      };
    }

    if (status === 403) {
      const isMissingAgentPreset = /AGENT preset/i.test(rawMsg);
      return {
        status: 403,
        payload: {
          error: {
            code: isMissingAgentPreset ? "MISSING_AGENT_PRESET" : "FORBIDDEN",
            message: isMissingAgentPreset
              ? "fal.ai returned HTTP 403: This API key requires the AGENT preset permissions. Create an API key with the AGENT preset at fal.ai/dashboard/keys."
              : "Access denied by fal.ai. Make sure your API key includes the AGENT permission preset and your account is active.",
            retryable: false,
          },
        },
      };
    }

    if (status === 429) {
      return {
        status: 429,
        payload: {
          error: {
            code: "RATE_LIMITED",
            message: "Rate limit reached. Please wait a moment and retry.",
            retryable: true,
          },
        },
      };
    }

    return {
      status: status >= 400 && status < 600 ? status : 502,
      payload: {
        error: {
          code: "FAL_AGENT_ERROR",
          message: rawMsg || "The fal Agent encountered an unexpected error.",
          retryable: status >= 500,
        },
      },
    };
  }

  if (err instanceof AgentProtocolError) {
    return {
      status: 502,
      payload: {
        error: {
          code: "AGENT_PROTOCOL_ERROR",
          message: "Lost synchronization with the fal Agent stream. You can retry or recover the task.",
          retryable: true,
        },
      },
    };
  }

  if (err instanceof Error) {
    const msg = err.message || "Unexpected error";
    if (/fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|network/i.test(msg)) {
      return {
        status: 503,
        payload: {
          error: {
            code: "NETWORK_ERROR",
            message: "Unable to reach fal.ai services. Check your internet connection and try again.",
            retryable: true,
          },
        },
      };
    }

    // Never leak FAL_KEY or sensitive env values if accidentally included in error message
    const sanitized = msg.replace(/fal_[a-zA-Z0-9_:-]+/g, "[REDACTED]");
    return {
      status: (err as { status?: number }).status ?? 500,
      payload: {
        error: {
          code: "INTERNAL_ERROR",
          message: sanitized,
          retryable: true,
        },
      },
    };
  }

  return {
    status: 500,
    payload: {
      error: {
        code: "UNKNOWN_ERROR",
        message: "An unexpected server error occurred.",
        retryable: true,
      },
    },
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const { status, payload } = mapErrorToFriendlyResponse(err);
  // Log minimal diagnostic info without secrets
  console.error(`[LUNOVA API Error] ${status} ${payload.error.code}: ${payload.error.message}`);
  if (!res.headersSent) {
    res.status(status).json(payload);
  }
}
