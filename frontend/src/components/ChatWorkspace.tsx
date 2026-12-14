import React, { useEffect, useRef } from "react";
import { Loader2, Sparkles, User } from "lucide-react";
import type {
  AgentAnswerPayload,
  ChatMessage,
} from "../types/studio";
import { LunovaLogo } from "./LunovaLogo";
import { PendingInputCard } from "./PendingInputCard";
import { ResultCard } from "./ResultCard";

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  isSubmitting: boolean;
  onPreviewImage: (url: string, prompt: string) => void;
  onRegenerate: (prompt: string) => void;
  onCreateVariation: (prompt: string, imageUrl?: string) => void;
  onUseAsReference: (imageUrl: string, prompt: string) => void;
  onExportConversation: () => void;
  onRetryMessage: (message: ChatMessage) => void;
  onSubmitPendingAnswer: (
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswerPayload
  ) => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  isSubmitting,
  onPreviewImage,
  onRegenerate,
  onCreateVariation,
  onUseAsReference,
  onExportConversation,
  onRetryMessage,
  onSubmitPendingAnswer,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pt-14 lg:pt-6 pb-6 space-y-6">
      {messages.map((msg) => {
        if (msg.role === "user") {
          return (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[85%] sm:max-w-[75%] flex items-start gap-3">
                <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-zyrion-primary/20 to-zyrion-secondary/20 border border-zyrion-primary/35 px-4 py-3 text-sm text-zyrion-text leading-relaxed shadow-md">
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2.5 flex flex-wrap gap-2">
                      {msg.attachments.map((att) => (
                        <img
                          key={att.id}
                          src={att.previewUrl || att.url}
                          alt={att.fileName}
                          onClick={() => onPreviewImage(att.url, att.fileName)}
                          className="h-20 w-20 rounded-xl object-cover border border-zyrion-border cursor-zoom-in"
                        />
                      ))}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zyrion-card border border-zyrion-border text-zyrion-muted">
                  <User className="h-4 w-4" />
                </div>
              </div>
            </div>
          );
        }

        // Assistant Message
        const isStreamingThis =
          msg.status === "queued" || msg.status === "in_progress";
        const isWaitingInput = msg.phase === "waiting_for_input";

        const imageFiles: Array<{ url: string; mimeType: string }> = [];
        for (const artifact of msg.artifacts ?? []) {
          for (const f of artifact.files ?? []) {
            if (f.url && f.mime_type.startsWith("image/")) {
              imageFiles.push({ url: f.url, mimeType: f.mime_type });
            }
          }
        }

        const hasActiveOperation = (msg.operations ?? []).some(
          (op) => op.status === "queued" || op.status === "in_progress"
        );
        const failedOperation = (msg.operations ?? []).find(
          (op) => op.status === "failed"
        );

        const showGeneratingCard =
          (isStreamingThis && !isWaitingInput && imageFiles.length === 0 && (hasActiveOperation || msg.phase === "running")) ||
          hasActiveOperation;

        return (
          <div key={msg.id} className="flex items-start gap-3">
            <LunovaLogo size="sm" />

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold tracking-wide text-zyrion-text">LUNOVA Agent</span>
                {msg.provider && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border ${
                      msg.provider === "free-fallback"
                        ? "bg-zyrion-secondary/15 text-zyrion-accent border-zyrion-secondary/40"
                        : "bg-zyrion-primary/15 text-zyrion-accent border-zyrion-primary/40"
                    }`}
                  >
                    {msg.provider === "free-fallback" ? "Free Fallback" : "fal Agent SDK"}
                  </span>
                )}
                {isStreamingThis && !isWaitingInput && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-zyrion-accent">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Thinking...
                  </span>
                )}
              </div>

              {/* Agent Activity Pills */}
              {msg.activities && msg.activities.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.activities.slice(-4).map((act) => (
                    <span
                      key={act.id}
                      className="inline-flex items-center gap-1 rounded-full bg-zyrion-card border border-zyrion-border px-2.5 py-0.5 text-[11px] text-zyrion-muted"
                    >
                      <Sparkles
                        className={`h-2.5 w-2.5 ${
                          act.status === "running"
                            ? "text-zyrion-accent animate-pulse"
                            : "text-zyrion-secondary"
                        }`}
                      />
                      <span className="truncate max-w-[240px]">{act.label}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Assistant Output Text */}
              {msg.content && (
                <div className="rounded-2xl rounded-tl-sm bg-zyrion-panel border border-zyrion-border/80 px-4 py-3 text-sm text-zyrion-text/95 leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </div>
              )}

              {/* Pending Inputs (Clarification Questions / Approvals) */}
              {msg.responseId &&
                msg.pendingInputs?.map((req) => (
                  <PendingInputCard
                    key={req.id}
                    request={req}
                    responseId={msg.responseId!}
                    onSubmitAnswer={onSubmitPendingAnswer}
                    disabled={isSubmitting}
                  />
                ))}

              {/* Active Generation Progress Card */}
              {showGeneratingCard && (
                <ResultCard
                  status="generating"
                  provider={msg.provider}
                  promptUsed={msg.promptUsed || "Creative task"}
                  isBusy={isSubmitting}
                />
              )}

              {/* Generated Image Result Gallery */}
              {imageFiles.length > 0 && (
                <div
                  className={
                    imageFiles.length > 1
                      ? "mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4"
                      : ""
                  }
                >
                  {imageFiles.map((file, idx) => (
                    <ResultCard
                      key={`${file.url}-${idx}`}
                      status="completed"
                      provider={msg.provider}
                      imageUrl={file.url}
                      mimeType={file.mimeType}
                      promptUsed={msg.promptUsed || "Generated visual"}
                      onPreview={onPreviewImage}
                      onRegenerate={onRegenerate}
                      onCreateVariation={onCreateVariation}
                      onUseAsReference={onUseAsReference}
                      onExportConversation={onExportConversation}
                      fullWidth={imageFiles.length > 1}
                      isBusy={isSubmitting}
                    />
                  ))}
                </div>
              )}

              {/* Failure Card */}
              {(msg.status === "failed" || msg.error || failedOperation) && (
                <ResultCard
                  status="failed"
                  promptUsed={msg.promptUsed || ""}
                  errorMessage={
                    msg.error ||
                    failedOperation?.error?.message ||
                    "The fal Agent SDK could not complete this request."
                  }
                  onRetry={() => onRetryMessage(msg)}
                  isBusy={isSubmitting}
                />
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
};
