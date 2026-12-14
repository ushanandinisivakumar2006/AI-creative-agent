import type {
  AgentActivity,
  AgentAnswer,
  AgentArtifact,
  AgentFailure,
  AgentGenerationPreferences,
  AgentInputRequest,
  AgentOperation,
  AgentStatus,
} from "@fal-ai/client";

export interface ChatAttachmentInput {
  url: string;
  mimeType: string;
  fileName?: string;
}

export type ImageQuality = "standard" | "high" | "ultra";

export interface ChatRequestBody {
  message: string;
  conversationId?: string;
  agentModel?: string;
  imageModel?: string;
  mode?: "general" | "image" | "brainstorm" | "plan";
  aspectRatio?: AgentGenerationPreferences["aspect_ratio"];
  resolution?: AgentGenerationPreferences["resolution"];
  imageQuality?: ImageQuality;
  style?: string;
  negativePrompt?: string;
  reviewBeforeGenerating?: boolean;
  attachments?: ChatAttachmentInput[];
}

export interface EnhancePromptRequestBody {
  prompt: string;
  style?: string;
  aspectRatio?: string;
  negativePrompt?: string;
}

export interface EnhancePromptResponse {
  enhancedPrompt: string;
  suggestedNegativePrompt: string;
  provider: "fal-agent-sdk" | "free-fallback";
  fallbackReason?: string;
}

export interface AnswerRequestBody {
  responseId: string;
  inputRequestId: string;
  answer: AgentAnswer;
}

export interface SerializedAgentSnapshot {
  responseId: string;
  conversationId: string;
  provider?: "fal-agent-sdk" | "free-fallback";
  fallbackReason?: string;
  status: AgentStatus;
  phase: "queued" | "running" | "waiting_for_input" | "cancelling" | "finished";
  sequenceNumber: number;
  outputText: string;
  operations: AgentOperation[];
  artifacts: AgentArtifact[];
  pendingInputs: AgentInputRequest[];
  activities: AgentActivity[];
  error: AgentFailure | null;
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number | null;
  } | null;
}
