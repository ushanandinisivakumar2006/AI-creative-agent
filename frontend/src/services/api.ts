import type {
  AgentAnswerPayload,
  AgentModelOption,
  ApiErrorInfo,
  AspectRatio,
  CreativeMode,
  ImageModelOption,
  ImageQuality,
  ResolutionOption,
  SerializedAgentSnapshot,
  UploadedAttachment,
} from "../types/studio";

export interface HealthResponse {
  status: string;
  service: string;
  falConfigured: boolean;
  allowFreeFallback?: boolean;
  timestamp: string;
}

export type FalConnectionStatus = "checking" | "connected" | "access_denied";

export interface FalConnectionCheckResponse {
  status: "connected" | "access_denied";
  endpoint: string;
  httpStatus: number;
  code?: string;
  message: string;
  rawError?: string;
  agentModelCount?: number;
  checkedAt: string;
}

export interface ModelsResponse {
  source?: "fal-agent-sdk" | "free-fallback";
  fallbackReason?: string | null;
  agentModels: AgentModelOption[];
  imageModels: ImageModelOption[];
}

export class StudioApiError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly status: number;

  constructor(info: ApiErrorInfo, status = 500) {
    super(info.message);
    this.name = "StudioApiError";
    this.code = info.code;
    this.retryable = info.retryable;
    this.status = status;
  }
}

async function parseErrorResponse(res: Response): Promise<StudioApiError> {
  let rawText = "";
  try {
    rawText = await res.text();
    if (rawText.trim()) {
      const data = JSON.parse(rawText) as { error?: ApiErrorInfo };
      if (data?.error?.message) {
        return new StudioApiError(data.error, res.status);
      }
    }
  } catch {
    // ignore JSON parse failure
  }

  // Empty 500/502/503/504 responses from Vite dev proxy usually mean the backend on port 3001 is offline.
  if (res.status >= 500 && !rawText.trim()) {
    return new StudioApiError(
      {
        code: "BACKEND_UNREACHABLE",
        message:
          "Cannot reach the LUNOVA backend server on port 3001. Ensure the backend is running (start.bat or npm run dev) and click Retry.",
        retryable: true,
      },
      503
    );
  }

  return new StudioApiError(
    {
      code: "HTTP_ERROR",
      message:
        rawText.trim().slice(0, 180) ||
        `Server returned HTTP ${res.status}. Please check Settings -> API & Storage and click Retry.`,
      retryable: res.status >= 500,
    },
    res.status
  );
}

async function safeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    throw new StudioApiError(
      {
        code: "NETWORK_ERROR",
        message:
          "Network error: Unable to reach the LUNOVA backend server. Check that the backend is running and click Retry.",
        retryable: true,
      },
      503
    );
  }
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await safeFetch("/api/health");
  if (!res.ok) throw await parseErrorResponse(res);
  return (await res.json()) as HealthResponse;
}

export async function checkFalConnection(): Promise<FalConnectionCheckResponse> {
  const res = await safeFetch("/api/health/fal");
  if (!res.ok) throw await parseErrorResponse(res);
  return (await res.json()) as FalConnectionCheckResponse;
}

export async function fetchAvailableModels(): Promise<ModelsResponse> {
  const res = await safeFetch("/api/models");
  if (!res.ok) throw await parseErrorResponse(res);
  return (await res.json()) as ModelsResponse;
}

export async function uploadImageFile(file: File): Promise<UploadedAttachment> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await safeFetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) throw await parseErrorResponse(res);

  const data = (await res.json()) as {
    url: string;
    mimeType: string;
    fileName: string;
    size: number;
  };

  return {
    id: crypto.randomUUID(),
    url: data.url,
    mimeType: data.mimeType,
    fileName: data.fileName,
    size: data.size,
  };
}

export interface EnhancePromptResponse {
  enhancedPrompt: string;
  suggestedNegativePrompt: string;
  provider: "fal-agent-sdk" | "free-fallback";
  fallbackReason?: string;
}

export interface StreamChatParams {
  message: string;
  conversationId?: string;
  agentModel?: string;
  imageModel?: string;
  mode?: CreativeMode;
  aspectRatio?: AspectRatio;
  resolution?: ResolutionOption;
  imageQuality?: ImageQuality;
  style?: string;
  negativePrompt?: string;
  reviewBeforeGenerating?: boolean;
  attachments?: UploadedAttachment[];
  signal?: AbortSignal;
  onSnapshot: (snapshot: SerializedAgentSnapshot) => void;
}

async function readSseStream(
  res: Response,
  onSnapshot: (snapshot: SerializedAgentSnapshot) => void
): Promise<void> {
  if (!res.body) {
    throw new StudioApiError({
      code: "EMPTY_STREAM",
      message: "The server returned an empty stream.",
      retryable: true,
    });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join("\n");

    if (eventName === "snapshot") {
      const snapshot = JSON.parse(rawData) as SerializedAgentSnapshot;
      onSnapshot(snapshot);
    } else if (eventName === "error") {
      const payload = JSON.parse(rawData) as { error: ApiErrorInfo };
      throw new StudioApiError(
        payload.error ?? {
          code: "STREAM_ERROR",
          message: "Agent stream encountered an error.",
          retryable: true,
        }
      );
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const block = buffer.slice(0, boundaryIndex).trim();
      buffer = buffer.slice(boundaryIndex + 2);
      if (block) {
        processBlock(block);
      }
      boundaryIndex = buffer.indexOf("\n\n");
    }
  }

  if (buffer.trim()) {
    processBlock(buffer.trim());
  }
}

export async function streamAgentChat(params: StreamChatParams): Promise<void> {
  const res = await safeFetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: params.signal,
    body: JSON.stringify({
      message: params.message,
      conversationId: params.conversationId || undefined,
      agentModel: params.agentModel || undefined,
      imageModel: params.imageModel || undefined,
      mode: params.mode,
      aspectRatio: params.aspectRatio,
      resolution: params.resolution,
      imageQuality: params.imageQuality,
      style: params.style,
      negativePrompt: params.negativePrompt,
      reviewBeforeGenerating: params.reviewBeforeGenerating,
      attachments: params.attachments?.map((a) => ({
        url: a.url,
        mimeType: a.mimeType,
        fileName: a.fileName,
      })),
    }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  await readSseStream(res, params.onSnapshot);
}

export async function answerAgentPrompt(params: {
  responseId: string;
  inputRequestId: string;
  answer: AgentAnswerPayload;
  signal?: AbortSignal;
  onSnapshot: (snapshot: SerializedAgentSnapshot) => void;
}): Promise<void> {
  const res = await safeFetch("/api/chat/answer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: params.signal,
    body: JSON.stringify({
      responseId: params.responseId,
      inputRequestId: params.inputRequestId,
      answer: params.answer,
    }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  await readSseStream(res, params.onSnapshot);
}

export async function cancelAgentTask(responseId: string): Promise<SerializedAgentSnapshot> {
  const res = await fetch(`/api/chat/responses/${encodeURIComponent(responseId)}/cancel`, {
    method: "POST",
  });
  if (!res.ok) throw await parseErrorResponse(res);
  return (await res.json()) as SerializedAgentSnapshot;
}

export async function retrieveAgentTask(responseId: string): Promise<SerializedAgentSnapshot> {
  const res = await fetch(`/api/chat/responses/${encodeURIComponent(responseId)}`);
  if (!res.ok) throw await parseErrorResponse(res);
  return (await res.json()) as SerializedAgentSnapshot;
}

export async function enhancePromptApi(params: {
  prompt: string;
  style?: string;
  aspectRatio?: AspectRatio;
  negativePrompt?: string;
}): Promise<EnhancePromptResponse> {
  const res = await fetch("/api/chat/enhance-prompt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw await parseErrorResponse(res);
  return (await res.json()) as EnhancePromptResponse;
}

export async function deleteLocalAssetIfOwned(url: string): Promise<void> {
  if (!url.startsWith("/api/assets/")) return;
  const fileName = url.slice("/api/assets/".length);
  if (!fileName) return;
  try {
    await fetch(`/api/assets/${encodeURIComponent(fileName)}`, {
      method: "DELETE",
    });
  } catch {
    // Non-fatal cleanup
  }
}

/**
 * Triggers a reliable browser download for an image URL (with fallback to new tab if CORS restricts fetch).
 */
export async function downloadImageUrl(url: string, filename = "lunova-creation.png"): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Fetch failed");
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}
