import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ChatRequestBody,
  EnhancePromptRequestBody,
  EnhancePromptResponse,
  ImageQuality,
  SerializedAgentSnapshot,
} from "../types/api.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const GENERATED_ASSETS_DIR = path.resolve(__dirname, "../../generated_assets");

interface FallbackHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

const fallbackConversations = new Map<string, FallbackHistoryTurn[]>();

export async function saveLocalAsset(
  buffer: Buffer,
  extension = "jpg",
  prefix = "gen"
): Promise<string> {
  await fs.mkdir(GENERATED_ASSETS_DIR, { recursive: true });
  const safeExt = extension.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const fileName = `${prefix}-${crypto.randomUUID()}.${safeExt}`;
  await fs.writeFile(path.join(GENERATED_ASSETS_DIR, fileName), buffer);
  return `/api/assets/${fileName}`;
}

function getDimensionsForAspectRatio(
  aspectRatio?: string,
  quality: ImageQuality = "high"
): { width: number; height: number } {
  const scale = quality === "standard" ? 512 : quality === "ultra" ? 1024 : 768;
  switch (aspectRatio) {
    case "16:9":
      return quality === "standard"
        ? { width: 640, height: 360 }
        : quality === "ultra"
        ? { width: 1280, height: 720 }
        : { width: 1024, height: 576 };
    case "9:16":
      return quality === "standard"
        ? { width: 360, height: 640 }
        : quality === "ultra"
        ? { width: 720, height: 1280 }
        : { width: 576, height: 1024 };
    case "4:3":
      return quality === "standard"
        ? { width: 512, height: 384 }
        : quality === "ultra"
        ? { width: 1024, height: 768 }
        : { width: 768, height: 576 };
    case "1:1":
    default:
      return { width: scale, height: scale };
  }
}

export async function enhancePromptWithFallback(
  body: EnhancePromptRequestBody,
  fallbackReason?: string
): Promise<EnhancePromptResponse> {
  const base = body.prompt.trim();
  const styleText = body.style && body.style !== "None" ? body.style : "";

  try {
    const response = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai",
        messages: [
          {
            role: "system",
            content:
              'You are an expert AI visual prompt engineer. Return ONLY valid JSON (no markdown) with exact keys: {"enhancedPrompt": string, "suggestedNegativePrompt": string}. Make enhancedPrompt rich in lighting, composition, texture, and mood while preserving the user core idea.',
          },
          {
            role: "user",
            content: [
              `Original prompt: ${base}`,
              styleText ? `Preferred style: ${styleText}` : "",
              body.aspectRatio ? `Aspect ratio: ${body.aspectRatio}` : "",
              body.negativePrompt ? `Current negative prompt: ${body.negativePrompt}` : "",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = (data.choices?.[0]?.message?.content ?? "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(raw) as Partial<EnhancePromptResponse>;
    if (parsed.enhancedPrompt && typeof parsed.enhancedPrompt === "string") {
      return {
        enhancedPrompt: parsed.enhancedPrompt.trim(),
        suggestedNegativePrompt:
          typeof parsed.suggestedNegativePrompt === "string" && parsed.suggestedNegativePrompt.trim()
            ? parsed.suggestedNegativePrompt.trim()
            : body.negativePrompt || "blurry, low resolution, distorted anatomy, watermark, text",
        provider: "free-fallback",
        fallbackReason,
      };
    }
  } catch {
    // Deterministic prompt enrichment fallback if remote text endpoint is busy
  }

  const enriched = [
    base,
    styleText ? `${styleText} aesthetic` : "cinematic lighting",
    "intricate textures, balanced composition, sharp focus, rich atmospheric depth",
  ]
    .filter(Boolean)
    .join(", ");

  return {
    enhancedPrompt: enriched,
    suggestedNegativePrompt:
      body.negativePrompt?.trim() ||
      "blurry, low quality, oversaturated, deformed proportions, watermark, signature",
    provider: "free-fallback",
    fallbackReason,
  };
}

interface AgentDecision {
  reply: string;
  shouldGenerateImage: boolean;
  imagePrompt: string;
}

function looksLikeImageRequest(message: string, mode?: string): boolean {
  if (mode === "image") return true;
  if (mode === "brainstorm" || mode === "plan") {
    return /\b(generate|create|draw|render|make)\s+(an?\s+)?(image|picture|photo|illustration|logo|artwork|portrait)\b/i.test(
      message
    );
  }
  if (
    /\b(generate|create|draw|render|paint|sketch|design|make|show|edit|change|turn|transform|variation|regenerate)\b.*\b(image|picture|photo|portrait|city|logo|landscape|scene|wallpaper|poster|artwork|background|perfume|anime|3d|visual|flower|lily)\b/i.test(
      message
    )
  ) {
    return true;
  }

  // In general studio mode, treat descriptive visual phrases (like "A realistic white lily flower")
  // as image generation prompts unless it looks like a greeting or conversational question.
  const trimmed = message.trim();
  const isConversational =
    /^(hi|hello|hey|good morning|good evening|thanks|thank you|who are you|what can you do|help|how|why|what|can you explain|brainstorm|plan)\b/i.test(
      trimmed
    ) || trimmed.endsWith("?");
  return !isConversational && trimmed.split(/\s+/).length >= 2;
}

function extractJsonDecision(rawText: string, originalPrompt: string, mode?: string): AgentDecision {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as Partial<AgentDecision>;
    if (typeof parsed.reply === "string") {
      return {
        reply: parsed.reply,
        shouldGenerateImage:
          typeof parsed.shouldGenerateImage === "boolean"
            ? parsed.shouldGenerateImage
            : looksLikeImageRequest(originalPrompt, mode),
        imagePrompt:
          typeof parsed.imagePrompt === "string" && parsed.imagePrompt.trim()
            ? parsed.imagePrompt.trim()
            : originalPrompt,
      };
    }
  } catch {
    // Fallback if model returned plain prose instead of JSON
  }

  return {
    reply: rawText.trim() || "Here is my creative response.",
    shouldGenerateImage: looksLikeImageRequest(originalPrompt, mode),
    imagePrompt: originalPrompt,
  };
}

async function decideNextStep(
  conversationId: string,
  body: ChatRequestBody,
  signal?: AbortSignal
): Promise<AgentDecision> {
  const history = fallbackConversations.get(conversationId) ?? [];
  const hasAttachments = Boolean(body.attachments && body.attachments.length > 0);

  const systemPrompt = [
    "You are LUNOVA, an intelligent AI Creative Studio agent.",
    "Respond ONLY with valid JSON matching this exact schema (no markdown fences):",
    '{"reply": string, "shouldGenerateImage": boolean, "imagePrompt": string}',
    "Rules:",
    "- If the user asks to create, generate, design, draw, restyle, regenerate, or create a variation of an image—OR describes a visual scene or subject (e.g., 'A realistic white lily flower')—set shouldGenerateImage=true and write a vivid, detailed imagePrompt.",
    "- Only set shouldGenerateImage=false if the user is greeting, asking a general question, brainstorming ideas, asking to improve a prompt without generating, or asking for a text plan.",
    "- Keep 'reply' concise, encouraging, and natural.",
    hasAttachments
      ? `- The user attached ${body.attachments!.length} reference image(s). Note honestly in 'reply' that pixel-level image-to-image editing requires an active fal.ai AGENT key, and write a rich imagePrompt combining the user's edit goal.`
      : "",
    body.style && body.style !== "None" ? `- Apply visual style: ${body.style}.` : "",
    body.imageQuality ? `- Target quality tier: ${body.imageQuality}.` : "",
    body.mode ? `- Current studio mode: ${body.mode}.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-8),
    { role: "user", content: body.message },
  ];

  try {
    const response = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        model: "openai",
        messages,
      }),
    });

    if (!response.ok) {
      throw new Error(`Fallback text API returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const decision = extractJsonDecision(rawContent, body.message, body.mode);

    fallbackConversations.set(conversationId, [
      ...history,
      { role: "user", content: body.message },
      { role: "assistant", content: decision.reply },
    ]);

    return decision;
  } catch (err) {
    if (signal?.aborted) throw err;
    // Deterministic local intent routing if text endpoint times out
    const shouldGen = looksLikeImageRequest(body.message, body.mode);
    return {
      reply: shouldGen
        ? "Great! I'll generate that visual for you now."
        : "I'm ready to collaborate with you! Tell me what visual concept, style, or image prompt you'd like to create or refine.",
      shouldGenerateImage: shouldGen,
      imagePrompt: body.message,
    };
  }
}

export async function* streamFallbackChat(
  body: ChatRequestBody,
  fallbackReason: string,
  signal?: AbortSignal
): AsyncGenerator<SerializedAgentSnapshot> {
  const conversationId = body.conversationId || `fallback-conv-${crypto.randomUUID()}`;
  const responseId = `fallback-resp-${crypto.randomUUID()}`;
  let seq = 1;

  yield {
    responseId,
    conversationId,
    provider: "free-fallback",
    fallbackReason,
    status: "in_progress",
    phase: "running",
    sequenceNumber: seq++,
    outputText: "",
    operations: [],
    artifacts: [],
    pendingInputs: [],
    activities: [
      {
        id: `act-plan-${responseId}`,
        turn_id: responseId,
        label: "Understanding creative request (Free Fallback)",
        status: "running",
        started_at: Date.now(),
        kind: "reasoning",
        content: "Analyzing prompt intent in Free Fallback mode.",
      },
    ],
    error: null,
    usage: null,
  };

  const decision = await decideNextStep(conversationId, body, signal);

  if (!decision.shouldGenerateImage) {
    yield {
      responseId,
      conversationId,
      provider: "free-fallback",
      fallbackReason,
      status: "completed",
      phase: "finished",
      sequenceNumber: seq++,
      outputText: decision.reply,
      operations: [],
      artifacts: [],
      pendingInputs: [],
      activities: [
        {
          id: `act-plan-${responseId}`,
          turn_id: responseId,
          label: "Creative Assistant (Free Fallback)",
          status: "completed",
          started_at: Date.now(),
          ended_at: Date.now(),
          kind: "reasoning",
          content: "Completed conversational creative response.",
        },
      ],
      error: null,
      usage: null,
    };
    return;
  }

  const operationId = `op-img-${crypto.randomUUID()}`;
  yield {
    responseId,
    conversationId,
    provider: "free-fallback",
    fallbackReason,
    status: "in_progress",
    phase: "running",
    sequenceNumber: seq++,
    outputText: decision.reply,
    operations: [
      {
        id: operationId,
        type: "fal.operation",
        kind: "text-to-image",
        name: "Pollinations Free Image Fallback",
        status: "in_progress",
        artifact_ids: [],
        error: null,
      },
    ],
    artifacts: [],
    pendingInputs: [],
    activities: [
      {
        id: `act-img-${responseId}`,
        turn_id: responseId,
        label: "Generating image via free fallback",
        status: "running",
        started_at: Date.now(),
        kind: "tool",
        node: "pollinations-fallback",
        name: "pollinations/flux",
      },
    ],
    error: null,
    usage: null,
  };

  const styleSuffix =
    body.style && body.style !== "None" && !decision.imagePrompt.toLowerCase().includes(body.style.toLowerCase())
      ? `, ${body.style} style`
      : "";
  const qualitySuffix =
    body.imageQuality === "ultra"
      ? ", ultra-detailed, crisp focus, high dynamic range"
      : body.imageQuality === "high"
      ? ", high detail, clean lighting"
      : "";
  const finalPrompt = `${decision.imagePrompt}${styleSuffix}${qualitySuffix}`;

  const { width, height } = getDimensionsForAspectRatio(body.aspectRatio, body.imageQuality);
  const negParam = body.negativePrompt?.trim()
    ? `&negative_prompt=${encodeURIComponent(body.negativePrompt.trim())}`
    : "";

  const waitWithAbort = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new Error("Request aborted"));
        return;
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new Error("Request aborted"));
      };
      signal?.addEventListener("abort", onAbort, { once: true });
    });

  const fetchPollinationsImage = async (attemptSeed: number): Promise<Response> => {
    const requestController = new AbortController();
    const timeoutId = setTimeout(() => requestController.abort(), 45_000);
    const onCallerAbort = () => requestController.abort();
    signal?.addEventListener("abort", onCallerAbort, { once: true });

    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      finalPrompt
    )}?model=flux&width=${width}&height=${height}&seed=${attemptSeed}&nologo=true${negParam}`;

    try {
      return await fetch(imageUrl, {
        signal: requestController.signal,
        headers: { "User-Agent": "LUNOVA-Creative-Studio/1.0" },
      });
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onCallerAbort);
    }
  };

  const parseFallbackErrorBody = async (imgRes: Response): Promise<{ detail: string; retryAfterSec?: number }> => {
    let detail = `Free image service returned HTTP ${imgRes.status}.`;
    let retryAfterSec: number | undefined;
    try {
      const rawText = await imgRes.text();
      try {
        const errJson = JSON.parse(rawText) as { error?: { message?: string; code?: string }; message?: string };
        const msg = errJson?.error?.message || errJson?.message;
        if (msg) {
          detail = msg;
          const retryMatch = msg.match(/Retry after\s+(\d+(?:\.\d+)?)s/i);
          if (retryMatch) {
            retryAfterSec = Number(retryMatch[1]);
          }
        }
      } catch {
        if (rawText.trim() && rawText.trim().length < 240) {
          detail = rawText.trim();
        }
      }
    } catch {
      // ignore read failure
    }
    return { detail, retryAfterSec };
  };

  try {
    let seed = Math.floor(Math.random() * 1_000_000);
    let imgRes = await fetchPollinationsImage(seed);

    // Retry once automatically for transient 503s or short rate-limit cooldowns (<= 8s)
    if (!imgRes.ok && (imgRes.status === 503 || imgRes.status === 429 || imgRes.status === 402)) {
      const parsedErr = await parseFallbackErrorBody(imgRes);
      const waitMs =
        parsedErr.retryAfterSec !== undefined && parsedErr.retryAfterSec <= 8
          ? Math.ceil((parsedErr.retryAfterSec + 0.5) * 1000)
          : imgRes.status === 503
          ? 2000
          : 0;

      if (waitMs > 0 && !signal?.aborted) {
        await waitWithAbort(waitMs);
        seed = Math.floor(Math.random() * 1_000_000);
        imgRes = await fetchPollinationsImage(seed);
      } else {
        if (imgRes.status === 402 && parsedErr.retryAfterSec !== undefined) {
          throw new Error(
            `Free fallback rate limit reached (1 image per 45s). Wait ${Math.ceil(
              parsedErr.retryAfterSec
            )}s and click Retry, or add a funded fal.ai AGENT key.`
          );
        }
        throw new Error(parsedErr.detail);
      }
    }

    if (!imgRes.ok) {
      const parsedErr = await parseFallbackErrorBody(imgRes);
      if (imgRes.status === 402 && parsedErr.retryAfterSec !== undefined) {
        throw new Error(
          `Free fallback rate limit reached (1 image per 45s). Wait ${Math.ceil(
            parsedErr.retryAfterSec
          )}s and click Retry, or add a funded fal.ai AGENT key.`
        );
      }
      throw new Error(parsedErr.detail);
    }

    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      throw new Error("Free fallback service returned an unexpected non-image response. Please click Retry.");
    }

    const arrayBuffer = await imgRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
    const localUrl = await saveLocalAsset(buffer, ext, "gen");
    const artifactId = `art-${crypto.randomUUID()}`;

    yield {
      responseId,
      conversationId,
      provider: "free-fallback",
      fallbackReason,
      status: "completed",
      phase: "finished",
      sequenceNumber: seq++,
      outputText: decision.reply,
      operations: [
        {
          id: operationId,
          type: "fal.operation",
          kind: "text-to-image",
          name: "Pollinations Free Image Fallback",
          status: "completed",
          artifact_ids: [artifactId],
          error: null,
        },
      ],
      artifacts: [
        {
          id: artifactId,
          type: "fal.artifact",
          kind: "media",
          media_type: "image",
          revision: 1,
          produced_by: operationId,
          files: [
            {
              role: "image",
              url: localUrl,
              mime_type: contentType,
            },
          ],
          metadata: {
            prompt: decision.imagePrompt,
            width,
            height,
            provider: "pollinations-free-fallback",
          },
        },
      ],
      pendingInputs: [],
      activities: [
        {
          id: `act-img-${responseId}`,
          turn_id: responseId,
          label: "Generated image via free fallback",
          status: "completed",
          started_at: Date.now(),
          ended_at: Date.now(),
          kind: "tool",
          node: "pollinations-fallback",
          name: "pollinations/flux",
        },
      ],
      error: null,
      usage: null,
    };
  } catch (err) {
    if (signal?.aborted) throw err;
    const msg = err instanceof Error ? err.message : "Image fallback generation failed.";
    yield {
      responseId,
      conversationId,
      provider: "free-fallback",
      fallbackReason,
      status: "failed",
      phase: "finished",
      sequenceNumber: seq++,
      outputText: decision.reply,
      operations: [
        {
          id: operationId,
          type: "fal.operation",
          kind: "text-to-image",
          name: "Pollinations Free Image Fallback",
          status: "failed",
          artifact_ids: [],
          error: { code: "FALLBACK_IMAGE_FAILED", message: msg },
        },
      ],
      artifacts: [],
      pendingInputs: [],
      activities: [],
      error: { code: "FALLBACK_IMAGE_FAILED", message: msg },
      usage: null,
    };
  }
}
