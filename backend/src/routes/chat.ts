import { Router, type Response } from "express";
import { mapErrorToFriendlyResponse } from "../middleware/errorHandler.js";
import {
  answerAndStreamAgent,
  cancelAgentResponse,
  enhancePrompt,
  retrieveAgentResponse,
  streamAgentChat,
  streamExistingResponse,
} from "../services/agentService.js";
import type {
  AnswerRequestBody,
  ChatRequestBody,
  EnhancePromptRequestBody,
} from "../types/api.js";

export const chatRouter = Router();

function initSseHeaders(res: Response) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
}

function sendSseEvent(res: Response, event: string, data: unknown) {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

chatRouter.post("/", async (req, res) => {
  const body = req.body as Partial<ChatRequestBody> | undefined;
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!message) {
    res.status(400).json({
      error: {
        code: "EMPTY_PROMPT",
        message: "Please enter a prompt or question before submitting.",
        retryable: false,
      },
    });
    return;
  }

  if (body?.attachments && !Array.isArray(body.attachments)) {
    res.status(400).json({
      error: {
        code: "INVALID_ATTACHMENTS",
        message: "Attachments must be an array of uploaded file references.",
        retryable: false,
      },
    });
    return;
  }

  initSseHeaders(res);

  const abortController = new AbortController();
  res.on("close", () => {
    abortController.abort();
  });

  try {
    for await (const snapshot of streamAgentChat(
      {
        message,
        conversationId: body?.conversationId,
        agentModel: body?.agentModel,
        imageModel: body?.imageModel,
        mode: body?.mode,
        aspectRatio: body?.aspectRatio,
        resolution: body?.resolution,
        imageQuality: body?.imageQuality,
        style: body?.style,
        negativePrompt: body?.negativePrompt,
        reviewBeforeGenerating: body?.reviewBeforeGenerating,
        attachments: body?.attachments,
      },
      abortController.signal
    )) {
      sendSseEvent(res, "snapshot", snapshot);
    }
    sendSseEvent(res, "done", { ok: true });
    res.end();
  } catch (err) {
    if (abortController.signal.aborted) {
      res.end();
      return;
    }
    const { payload } = mapErrorToFriendlyResponse(err);
    console.error(`[LUNOVA Chat Stream Error] ${payload.error.code}: ${payload.error.message}`);
    sendSseEvent(res, "error", payload);
    res.end();
  }
});

chatRouter.post("/enhance-prompt", async (req, res, next) => {
  try {
    const body = req.body as Partial<EnhancePromptRequestBody> | undefined;
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      res.status(400).json({
        error: {
          code: "EMPTY_PROMPT",
          message: "Please enter a prompt first before enhancing it.",
          retryable: false,
        },
      });
      return;
    }

    const result = await enhancePrompt({
      prompt,
      style: body?.style,
      aspectRatio: body?.aspectRatio,
      negativePrompt: body?.negativePrompt,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

chatRouter.post("/answer", async (req, res) => {
  const body = req.body as Partial<AnswerRequestBody> | undefined;

  if (!body?.responseId || !body?.inputRequestId || !body?.answer) {
    res.status(400).json({
      error: {
        code: "INVALID_ANSWER_PAYLOAD",
        message: "responseId, inputRequestId, and answer are required.",
        retryable: false,
      },
    });
    return;
  }

  initSseHeaders(res);

  const abortController = new AbortController();
  res.on("close", () => {
    abortController.abort();
  });

  try {
    for await (const snapshot of answerAndStreamAgent(
      body.responseId,
      body.inputRequestId,
      body.answer,
      abortController.signal
    )) {
      sendSseEvent(res, "snapshot", snapshot);
    }
    sendSseEvent(res, "done", { ok: true });
    res.end();
  } catch (err) {
    if (abortController.signal.aborted) {
      res.end();
      return;
    }
    const { payload } = mapErrorToFriendlyResponse(err);
    console.error(`[LUNOVA Answer Stream Error] ${payload.error.code}: ${payload.error.message}`);
    sendSseEvent(res, "error", payload);
    res.end();
  }
});

chatRouter.get("/responses/:id", async (req, res, next) => {
  try {
    const snapshot = await retrieveAgentResponse(req.params.id);
    res.json(snapshot);
  } catch (err) {
    next(err);
  }
});

chatRouter.get("/responses/:id/stream", async (req, res) => {
  initSseHeaders(res);
  const abortController = new AbortController();
  res.on("close", () => {
    abortController.abort();
  });

  try {
    for await (const snapshot of streamExistingResponse(req.params.id, abortController.signal)) {
      sendSseEvent(res, "snapshot", snapshot);
    }
    sendSseEvent(res, "done", { ok: true });
    res.end();
  } catch (err) {
    if (abortController.signal.aborted) {
      res.end();
      return;
    }
    const { payload } = mapErrorToFriendlyResponse(err);
    sendSseEvent(res, "error", payload);
    res.end();
  }
});

chatRouter.post("/responses/:id/cancel", async (req, res, next) => {
  try {
    const snapshot = await cancelAgentResponse(req.params.id);
    res.json(snapshot);
  } catch (err) {
    next(err);
  }
});
