import {
  AgentRequestError,
  ApiError,
  type AgentAnswer,
  type AgentConversation,
  type AgentGenerationPreferences,
  type AgentInputContent,
  type AgentMessage,
  type AgentOperation,
  type AgentRequest,
  type AgentResponseView,
} from "@fal-ai/client";
import { config, reloadEnv } from "../config/env.js";
import { getFalClient, MissingApiKeyError } from "../config/falClient.js";
import { mapErrorToFriendlyResponse } from "../middleware/errorHandler.js";
import type {
  ChatRequestBody,
  EnhancePromptRequestBody,
  EnhancePromptResponse,
  SerializedAgentSnapshot,
} from "../types/api.js";
import {
  enhancePromptWithFallback,
  saveLocalAsset,
  streamFallbackChat,
} from "./fallbackService.js";

export interface FalConnectionCheckResult {
  status: "connected" | "access_denied";
  endpoint: string;
  httpStatus: number;
  code?: string;
  message: string;
  rawError?: string;
  agentModelCount?: number;
  checkedAt: string;
}

/**
 * Directly tests the official fal Agent SDK connection without using fallback.
 */
export async function checkFalAgentConnection(): Promise<FalConnectionCheckResult> {
  reloadEnv();
  const endpoint = "https://fal.ai/api/agent-v2/sdk/models";
  const checkedAt = new Date().toISOString();

  try {
    const { agent } = getFalClient();
    const agentModels = await agent.models.listAgentModels();
    return {
      status: "connected",
      endpoint,
      httpStatus: 200,
      message: "Connected to fal Agent SDK.",
      agentModelCount: agentModels.length,
      checkedAt,
    };
  } catch (err) {
    const { status, payload } = mapErrorToFriendlyResponse(err);
    const rawError = err instanceof Error ? err.message.replace(/fal_[a-zA-Z0-9_:-]+/g, "[REDACTED]") : undefined;
    return {
      status: "access_denied",
      endpoint,
      httpStatus: status,
      code: payload.error.code,
      message: payload.error.message,
      rawError,
      checkedAt,
    };
  }
}

function getFallbackReasonIfEligible(err: unknown): string | null {
  if (!config.allowFreeFallback) return null;

  if (err instanceof MissingApiKeyError) {
    return "FAL_KEY is not configured. Using documented free creative fallback.";
  }

  if (err instanceof AgentRequestError || err instanceof ApiError) {
    const status = err.status;
    const msg = err.message || "";
    if (
      status === 401 ||
      status === 402 ||
      status === 403 ||
      /AGENT preset|Exhausted balance|credit|billing/i.test(msg)
    ) {
      return `fal.ai returned HTTP ${status ?? 403} (${msg || "AGENT preset or credits required"}). Using documented free creative fallback.`;
    }
  }

  return null;
}

/**
 * Converts a raw fal AgentResponseView snapshot into a clean, frontend-friendly payload.
 */
export function serializeSnapshot(response: AgentResponseView): SerializedAgentSnapshot {
  const operations: AgentOperation[] = [];
  for (const item of response.output ?? []) {
    if (item.type === "fal.operation") {
      operations.push(item);
    }
  }

  // Extract output text (AgentResponseView provides output_text, fallback to message blocks if needed)
  let outputText = response.output_text ?? "";
  if (!outputText && Array.isArray(response.output)) {
    const parts: string[] = [];
    for (const item of response.output) {
      if (item.type === "message") {
        const msg = item as AgentMessage;
        for (const block of msg.content ?? []) {
          if (block.type === "output_text" && block.text) {
            parts.push(block.text);
          } else if (block.type === "fal.block" && block.fallback_text) {
            parts.push(block.fallback_text);
          }
        }
      }
    }
    outputText = parts.join("\n\n");
  }

  return {
    responseId: response.id,
    conversationId: response.fal.conversation_id,
    provider: "fal-agent-sdk",
    status: response.status,
    phase: response.fal.phase,
    sequenceNumber: response.fal.sequence_number,
    outputText,
    operations,
    artifacts: response.artifacts ?? [],
    pendingInputs: response.pending_inputs ?? [],
    activities: response.fal.activities ?? [],
    error: response.error ?? null,
    usage: response.usage
      ? {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        costUsd: response.usage.cost?.settled ?? response.usage.cost?.estimated ?? null,
      }
      : null,
  };
}

/**
 * Builds a valid AgentRequest object from the incoming ZYRION chat request body.
 */
export function buildAgentRequest(body: ChatRequestBody): AgentRequest {
  const styleClause =
    body.style && body.style !== "None" ? `\nPreferred style: ${body.style}.` : "";
  const qualityClause = body.imageQuality ? `\nImage quality: ${body.imageQuality}.` : "";
  const negativeClause = body.negativePrompt?.trim()
    ? `\nAvoid (negative prompt): ${body.negativePrompt.trim()}.`
    : "";
  const promptText = `${body.message.trim()}${styleClause}${qualityClause}${negativeClause}`;

  let input: AgentRequest["input"] = promptText;
  if (body.attachments && body.attachments.length > 0) {
    const content: AgentInputContent[] = body.attachments.map((att) => {
      if (att.mimeType.startsWith("image/")) {
        return {
          type: "input_image",
          image_url: att.url,
        };
      }
      return {
        type: "input_file",
        file_url: att.url,
        mime_type: att.mimeType,
      };
    });
    content.push({
      type: "input_text",
      text: promptText,
    });
    input = [
      {
        role: "user",
        content,
      },
    ];
  }

  const preferences: NonNullable<
    NonNullable<AgentRequest["fal"]>["generation_settings_overrides"]
  >["preferences"] = {};

  if (body.aspectRatio) {
    preferences.aspect_ratio = body.aspectRatio as AgentGenerationPreferences["aspect_ratio"];
  }
  if (body.resolution) {
    preferences.resolution = body.resolution as AgentGenerationPreferences["resolution"];
  } else if (body.imageQuality) {
    preferences.resolution =
      body.imageQuality === "ultra"
        ? "2K"
        : body.imageQuality === "standard"
          ? "720p"
          : "1080p";
  }

  const preferredModels: NonNullable<
    NonNullable<AgentRequest["fal"]>["generation_settings_overrides"]
  >["preferredModels"] = {};

  if (body.imageModel) {
    preferredModels["text-to-image"] = body.imageModel;
  }

  const hasPreferences = Object.keys(preferences).length > 0;
  const hasPreferredModels = Object.keys(preferredModels).length > 0;
  const hasReviewSetting = typeof body.reviewBeforeGenerating === "boolean";

  const falOptions: NonNullable<AgentRequest["fal"]> = {};
  if (hasPreferences || hasPreferredModels || hasReviewSetting) {
    falOptions.generation_settings_overrides = {
      ...(hasPreferences ? { preferences } : {}),
      ...(hasPreferredModels ? { preferredModels } : {}),
      ...(hasReviewSetting ? { reviewBeforeGenerating: body.reviewBeforeGenerating } : {}),
    };
  }

  if (body.mode === "plan") {
    falOptions.on_ambiguity = "ask";
  }

  const request: AgentRequest = {
    input,
    ...(body.agentModel ? { model: body.agentModel } : {}),
    ...(body.conversationId ? { conversation: body.conversationId } : {}),
    ...(Object.keys(falOptions).length > 0 ? { fal: falOptions } : {}),
  };

  return request;
}

export async function listAvailableModels() {
  try {
    const { agent } = getFalClient();

    const [agentModels, imageModelsResult] = await Promise.all([
      agent.models.listAgentModels(),
      agent.models.list({
        categories: ["text-to-image", "image-to-image"],
        limit: 24,
      }),
    ]);

    return {
      source: "fal-agent-sdk" as const,
      fallbackReason: null as string | null,
      agentModels,
      imageModels: imageModelsResult.items.map((m) => ({
        id: m.id,
        modelId: m.modelId,
        title: m.title,
        category: m.category,
        shortDescription: m.shortDescription,
        thumbnailUrl: m.thumbnailUrl,
      })),
    };
  } catch (err) {
    const fallbackReason = getFallbackReasonIfEligible(err);
    if (!fallbackReason) throw err;

    return {
      source: "free-fallback" as const,
      fallbackReason,
      agentModels: [
        {
          id: "pollinations-creative-agent",
          label: "LUNOVA Creative Agent (Free Fallback)",
          tag: "recommended" as const,
        },
      ],
      imageModels: [
        {
          id: "pollinations-flux",
          modelId: "pollinations/flux",
          title: "Pollinations Flux (Free Fallback)",
          category: "text-to-image",
          shortDescription:
            "Free text-to-image fallback active when fal.ai AGENT preset or credits are unavailable.",
          thumbnailUrl: null,
        },
      ],
    };
  }
}

export async function getModelCapabilities(endpointId: string) {
  const { agent } = getFalClient();
  return agent.models.capabilities(endpointId);
}

export async function uploadReferenceFile(buffer: Buffer, mimeType: string, originalName: string) {
  try {
    const { storage } = getFalClient();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    const url = await storage.upload(blob);
    return url;
  } catch (err) {
    const fallbackReason = getFallbackReasonIfEligible(err);
    if (!fallbackReason) throw err;

    const extFromName = originalName.split(".").pop()?.toLowerCase();
    const ext = extFromName || (mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg");
    return saveLocalAsset(buffer, ext, "upload");
  }
}

export async function* streamAgentChat(
  body: ChatRequestBody,
  signal?: AbortSignal
): AsyncGenerator<SerializedAgentSnapshot> {
  // If continuing a fallback conversation, route directly to fallback to preserve context
  if (body.conversationId?.startsWith("fallback-conv-") && config.allowFreeFallback) {
    yield* streamFallbackChat(
      body,
      "Continuing conversation on free creative fallback.",
      signal
    );
    return;
  }

  try {
    const { agent } = getFalClient();
    const request = buildAgentRequest(body);

    for await (const snapshot of agent.stream(request, { signal })) {
      yield serializeSnapshot(snapshot);
    }
  } catch (err) {
    if (signal?.aborted) throw err;
    const fallbackReason = getFallbackReasonIfEligible(err);
    if (!fallbackReason) throw err;

    console.warn(`[LUNOVA Fallback] ${fallbackReason}`);
    yield* streamFallbackChat(body, fallbackReason, signal);
  }
}

export async function* answerAndStreamAgent(
  responseId: string,
  inputRequestId: string,
  answer: AgentAnswer,
  signal?: AbortSignal
): AsyncGenerator<SerializedAgentSnapshot> {
  const { agent } = getFalClient();

  const initialView = await agent.responses.answer(
    responseId,
    {
      input_request_id: inputRequestId,
      answer,
    },
    { signal }
  );

  yield serializeSnapshot(initialView);

  if (initialView.fal.phase !== "finished") {
    for await (const snapshot of agent.responses.stream(responseId, { signal })) {
      yield serializeSnapshot(snapshot);
    }
  }
}

export async function retrieveAgentResponse(responseId: string): Promise<SerializedAgentSnapshot> {
  if (responseId.startsWith("fallback-resp-")) {
    return {
      responseId,
      conversationId: "",
      provider: "free-fallback",
      status: "incomplete",
      phase: "finished",
      sequenceNumber: 1,
      outputText: "This fallback session finished or was interrupted before completion. Please retry your prompt.",
      operations: [],
      artifacts: [],
      pendingInputs: [],
      activities: [],
      error: null,
      usage: null,
    };
  }
  const { agent } = getFalClient();
  const view = await agent.responses.retrieve(responseId);
  return serializeSnapshot(view);
}

export async function* streamExistingResponse(
  responseId: string,
  signal?: AbortSignal
): AsyncGenerator<SerializedAgentSnapshot> {
  const { agent } = getFalClient();
  for await (const snapshot of agent.responses.stream(responseId, { signal })) {
    yield serializeSnapshot(snapshot);
  }
}

export async function cancelAgentResponse(responseId: string): Promise<SerializedAgentSnapshot> {
  if (responseId.startsWith("fallback-resp-")) {
    return {
      responseId,
      conversationId: "",
      provider: "free-fallback",
      status: "cancelled",
      phase: "finished",
      sequenceNumber: 1,
      outputText: "",
      operations: [],
      artifacts: [],
      pendingInputs: [],
      activities: [],
      error: null,
      usage: null,
    };
  }
  const { agent } = getFalClient();
  const view = await agent.responses.cancel(responseId);
  return serializeSnapshot(view);
}

export async function enhancePrompt(
  body: EnhancePromptRequestBody
): Promise<EnhancePromptResponse> {
  try {
    const { agent } = getFalClient();
    const instruction = [
      "Improve the following creative image prompt without generating an image yet.",
      "Reply ONLY with valid JSON: {\"enhancedPrompt\": \"...\", \"suggestedNegativePrompt\": \"...\"}.",
      `Prompt: ${body.prompt.trim()}`,
      body.style && body.style !== "None" ? `Style: ${body.style}` : "",
      body.aspectRatio ? `Aspect Ratio: ${body.aspectRatio}` : "",
      body.negativePrompt ? `Existing negative prompt: ${body.negativePrompt}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await agent.run({ input: instruction });
    const raw = (response.output_text || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    try {
      const parsed = JSON.parse(raw) as Partial<EnhancePromptResponse>;
      if (parsed.enhancedPrompt) {
        return {
          enhancedPrompt: parsed.enhancedPrompt.trim(),
          suggestedNegativePrompt:
            parsed.suggestedNegativePrompt?.trim() ||
            body.negativePrompt ||
            "blurry, low quality, watermark, deformed anatomy",
          provider: "fal-agent-sdk",
        };
      }
    } catch {
      // Use raw agent output if it returned prose
    }

    return {
      enhancedPrompt: raw || body.prompt.trim(),
      suggestedNegativePrompt:
        body.negativePrompt || "blurry, low quality, watermark, deformed anatomy",
      provider: "fal-agent-sdk",
    };
  } catch (err) {
    const fallbackReason = getFallbackReasonIfEligible(err);
    if (!fallbackReason) throw err;
    return enhancePromptWithFallback(body, fallbackReason);
  }
}

export async function listRemoteConversations(): Promise<AgentConversation[]> {
  const { agent } = getFalClient();
  const page = await agent.conversations.list({ limit: 30 });
  return page.data;
}
