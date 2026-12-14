export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3";
export type ResolutionOption = "720p" | "1080p" | "2K" | "4K";
export type ImageQuality = "standard" | "high" | "ultra";
export type CreativeMode = "general" | "image" | "brainstorm" | "plan";
export type ActiveView = "chat" | "archived" | "history" | "library" | "image-studio";

export interface UploadedAttachment {
  id: string;
  url: string;
  mimeType: string;
  fileName: string;
  size: number;
  previewUrl?: string;
}

export interface AgentQuestionOption {
  id: string;
  label: string;
  description?: string;
}

export interface AgentQuestion {
  id: string;
  text: string;
  multiple: boolean;
  options: AgentQuestionOption[];
  allow_text: boolean;
}

export type AgentInputRequest =
  | {
      id: string;
      type: "fal.input_request";
      status: "pending" | "answered" | "rejected" | "expired" | "cancelled";
      prompt: string;
      expires_at?: string;
      kind: "clarification";
      questions: AgentQuestion[];
    }
  | {
      id: string;
      type: "fal.input_request";
      status: "pending" | "answered" | "rejected" | "expired" | "cancelled";
      prompt: string;
      expires_at?: string;
      kind: "approval";
      target: {
        item_id: string;
        revision: number;
      };
      accepted_answers: Array<"approve" | "reject">;
    };

export type AgentAnswerPayload =
  | {
      kind: "answers";
      answers: Array<{
        question_id: string;
        selected_option_ids: string[];
        text?: string;
      }>;
    }
  | {
      kind: "approval";
      decision: "approve" | "reject";
    };

export interface AgentArtifactFile {
  role: string;
  url: string;
  mime_type: string;
  url_expires_at?: string | null;
}

export interface AgentArtifact {
  id: string;
  type: "fal.artifact";
  kind: "media" | "file" | "data" | "composition";
  media_type?: "image" | "video" | "audio" | "3d";
  revision: 1;
  produced_by?: string;
  files?: AgentArtifactFile[];
  data?: unknown;
  metadata?: Record<string, unknown>;
}

export interface AgentOperation {
  id: string;
  type: "fal.operation";
  kind: string;
  name: string;
  status: "queued" | "in_progress" | "completed" | "failed" | "cancelled";
  artifact_ids: string[];
  error: { code: string; message: string } | null;
  progress?: {
    completed: number;
    total?: number;
    message?: string;
  };
}

export interface AgentActivity {
  id: string;
  turn_id: string;
  label: string;
  status: "running" | "completed";
  started_at: number;
  ended_at?: number;
  duration_ms?: number;
  kind: "tool" | "reasoning";
  name?: string;
}

export interface SerializedAgentSnapshot {
  responseId: string;
  conversationId: string;
  provider?: "fal-agent-sdk" | "free-fallback";
  fallbackReason?: string;
  status: "queued" | "in_progress" | "completed" | "incomplete" | "failed" | "cancelled";
  phase: "queued" | "running" | "waiting_for_input" | "cancelling" | "finished";
  sequenceNumber: number;
  outputText: string;
  operations: AgentOperation[];
  artifacts: AgentArtifact[];
  pendingInputs: AgentInputRequest[];
  activities: AgentActivity[];
  error: { code: string; message: string } | null;
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number | null;
  } | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  attachments?: UploadedAttachment[];
  /** Present on assistant messages backed by a fal Agent SDK or fallback response */
  responseId?: string;
  provider?: "fal-agent-sdk" | "free-fallback";
  fallbackReason?: string;
  status?: SerializedAgentSnapshot["status"];
  phase?: SerializedAgentSnapshot["phase"];
  operations?: AgentOperation[];
  artifacts?: AgentArtifact[];
  pendingInputs?: AgentInputRequest[];
  activities?: AgentActivity[];
  error?: string | null;
  promptUsed?: string;
  style?: string;
  aspectRatio?: AspectRatio;
  imageQuality?: ImageQuality;
  negativePrompt?: string;
  hasReferenceImage?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  falConversationId?: string;
  projectId?: string;
  mode: CreativeMode;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ProjectWorkspace {
  id: string;
  name: string;
  createdAt: string;
}

export interface LibraryItem {
  id: string;
  url: string;
  mimeType: string;
  prompt: string;
  conversationId: string;
  conversationTitle: string;
  messageId: string;
  artifactId: string;
  provider?: "fal-agent-sdk" | "free-fallback";
  style?: string;
  aspectRatio?: AspectRatio;
  imageQuality?: ImageQuality;
  createdAt: string;
}

export interface GenerationHistoryEntry {
  id: string;
  conversationId: string;
  conversationTitle: string;
  messageId: string;
  prompt: string;
  style?: string;
  aspectRatio?: AspectRatio;
  imageQuality?: ImageQuality;
  negativePrompt?: string;
  hasReferenceImage?: boolean;
  status: "queued" | "in_progress" | "completed" | "incomplete" | "failed" | "cancelled";
  provider?: "fal-agent-sdk" | "free-fallback";
  imageUrl?: string;
  error?: string | null;
  createdAt: string;
}

export interface StudioConfig {
  agentModel: string;
  imageModel: string;
  aspectRatio: AspectRatio;
  resolution: ResolutionOption;
  imageQuality: ImageQuality;
  style: string;
  negativePrompt: string;
  reviewBeforeGenerating: boolean;
}

export interface AgentModelOption {
  id: string;
  label: string;
  tag?: "recommended" | "experimental";
}

export interface ImageModelOption {
  id: string;
  modelId: string;
  title: string;
  category: string;
  shortDescription: string;
  thumbnailUrl: string | null;
}

export interface ApiErrorInfo {
  code: string;
  message: string;
  retryable: boolean;
}
