import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUp,
  Layers,
  Loader2,
  Mic,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Settings,
  Sliders,
  Square,
  Wand2,
  X,
} from "lucide-react";
import type { FalConnectionStatus } from "../services/api";
import type {
  AgentModelOption,
  AspectRatio,
  CreativeMode,
  ImageModelOption,
  ResolutionOption,
  StudioConfig,
  UploadedAttachment,
} from "../types/studio";
import { PromptBuilderPanel } from "./PromptBuilderPanel";

interface PromptComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancelStream: () => void;
  onEnhancePrompt: () => void;
  onUndoEnhance: () => void;
  canUndoEnhance: boolean;
  isEnhancing: boolean;
  enhanceError: string | null;
  isSubmitting: boolean;
  attachments: UploadedAttachment[];
  isUploading: boolean;
  uploadError: string | null;
  onUploadFile: (file: File) => void;
  onRemoveAttachment: (id: string) => void;
  onOpenConfig: () => void;
  config: StudioConfig;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  mode: CreativeMode;
  onChangeMode: (mode: CreativeMode) => void;
  agentModels: AgentModelOption[];
  imageModels: ImageModelOption[];
  modelsLoading: boolean;
  modelsError: string | null;
  onRetryModels: () => void;
  falStatus: FalConnectionStatus;
  falStatusMessage: string | null;
  onRecheckFal: () => void;
  onOpenApiSettings: () => void;
  inputRef?: React.RefObject<HTMLTextAreaElement>;
}

const ASPECT_RATIOS: AspectRatio[] = ["1:1", "16:9", "9:16", "4:3"];
const RESOLUTIONS: ResolutionOption[] = ["720p", "1080p", "2K", "4K"];

const MODE_LABELS: Record<CreativeMode, string> = {
  general: "Creative Agent",
  image: "Image Studio",
  brainstorm: "Brainstorm",
  plan: "Project Plan",
};

export const PromptComposer: React.FC<PromptComposerProps> = ({
  value,
  onChange,
  onSubmit,
  onCancelStream,
  onEnhancePrompt,
  onUndoEnhance,
  canUndoEnhance,
  isEnhancing,
  enhanceError,
  isSubmitting,
  attachments,
  isUploading,
  uploadError,
  onUploadFile,
  onRemoveAttachment,
  onOpenConfig,
  config,
  onUpdateConfig,
  mode,
  onChangeMode,
  agentModels,
  imageModels,
  modelsLoading,
  modelsError,
  onRetryModels,
  falStatus,
  falStatusMessage,
  onRecheckFal,
  onOpenApiSettings,
  inputRef,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);

  const canSend =
    value.trim().length > 0 && !isSubmitting && !isUploading && !isEnhancing;
  const canEnhance =
    value.trim().length > 0 && !isSubmitting && !isUploading && !isEnhancing;

  const hasCustomBuilderSettings =
    (config.style && config.style !== "None") ||
    Boolean(config.negativePrompt.trim()) ||
    config.imageQuality !== "high";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = "";
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 pb-3 sm:pb-5 pt-1.5 shrink-0">
      <PromptBuilderPanel
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        config={config}
        onUpdateConfig={onUpdateConfig}
        onTriggerAttach={() => fileInputRef.current?.click()}
        hasAttachments={attachments.length > 0}
        isBusy={isSubmitting || isUploading}
      />

      <div className="relative rounded-3xl bg-zyrion-panel border border-zyrion-border focus-within:border-zyrion-primary/75 shadow-lg transition-colors px-4 pt-3.5 pb-3 sm:px-5 sm:pt-4 sm:pb-3.5">
        {/* Uploaded Reference Attachments */}
        {(attachments.length > 0 || isUploading || uploadError || enhanceError) && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative group flex items-center gap-2 rounded-xl bg-zyrion-card border border-zyrion-border p-1.5 pr-7"
              >
                <img
                  src={att.previewUrl || att.url}
                  alt={att.fileName}
                  className="h-10 w-10 rounded-lg object-cover border border-zyrion-border"
                />
                <div className="max-w-[140px]">
                  <div className="text-xs text-zyrion-text truncate">{att.fileName}</div>
                  <div className="text-[10px] text-zyrion-accent">Img2Img Reference</div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  className="absolute right-1.5 top-1.5 rounded-full bg-zyrion-bg p-0.5 text-zyrion-muted hover:text-zyrion-text border border-zyrion-border"
                  title="Remove attachment"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}

            {isUploading && (
              <div className="flex items-center gap-2 rounded-xl bg-zyrion-card border border-zyrion-primary/40 px-3 py-2 text-xs text-zyrion-accent">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Uploading reference image...</span>
              </div>
            )}

            {uploadError && (
              <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-1.5">
                {uploadError}
              </div>
            )}

            {enhanceError && (
              <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-1.5">
                {enhanceError}
              </div>
            )}
          </div>
        )}

        {/* Active Builder Summary Pills */}
        {hasCustomBuilderSettings && !builderOpen && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px]">
            {config.style && config.style !== "None" && (
              <span className="px-2 py-0.5 rounded-full bg-zyrion-primary/15 border border-zyrion-primary/35 text-zyrion-accent">
                Style: {config.style}
              </span>
            )}
            {config.imageQuality !== "high" && (
              <span className="px-2 py-0.5 rounded-full bg-zyrion-secondary/15 border border-zyrion-secondary/35 text-zyrion-accent capitalize">
                Quality: {config.imageQuality}
              </span>
            )}
            {config.negativePrompt.trim() && (
              <span className="px-2 py-0.5 rounded-full bg-zyrion-card border border-zyrion-border text-zyrion-muted truncate max-w-[220px]">
                Avoid: {config.negativePrompt}
              </span>
            )}
          </div>
        )}

        {/* Multiline Input */}
        <textarea
          ref={inputRef}
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSubmitting || isEnhancing}
          placeholder="Describe the image you imagine..."
          className="w-full min-h-[52px] max-h-40 overflow-y-auto resize-none bg-transparent px-0.5 py-1 text-sm sm:text-[15px] text-zyrion-text placeholder-zyrion-muted/70 focus:outline-none disabled:opacity-60 leading-relaxed break-words"
        />

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Composer Toolbar */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-zyrion-border/50">
          <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
            {/* Attachment Button */}
            <button
              type="button"
              disabled={isSubmitting || isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card border border-transparent hover:border-zyrion-border transition-colors disabled:opacity-40 whitespace-nowrap"
              title="Attach reference image for Image-to-Image (PNG, JPG, WEBP, GIF up to 10MB)"
            >
              <Paperclip className="h-4 w-4 text-zyrion-accent shrink-0" />
              <span className="hidden sm:inline">Attach</span>
            </button>

            {/* Prompt Builder Button */}
            <button
              type="button"
              onClick={() => setBuilderOpen((v) => !v)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                builderOpen || hasCustomBuilderSettings
                  ? "bg-zyrion-primary/15 border-zyrion-primary/45 text-zyrion-text"
                  : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card border-transparent hover:border-zyrion-border"
              }`}
              title="Open Advanced Prompt Builder (Style, Ratio, Quality, Negative Prompt)"
            >
              <Layers className="h-4 w-4 text-zyrion-accent shrink-0" />
              <span className="hidden sm:inline">Builder</span>
            </button>

            {/* Enhance Prompt Button */}
            <button
              type="button"
              disabled={!canEnhance}
              onClick={onEnhancePrompt}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-zyrion-accent hover:text-zyrion-text hover:bg-zyrion-card border border-transparent hover:border-zyrion-primary/40 transition-colors disabled:opacity-40 whitespace-nowrap"
              title="Prompt Enhancement Assistant — enrich your prompt with lighting, style, and composition details"
            >
              {isEnhancing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              ) : (
                <Wand2 className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{isEnhancing ? "Enhancing..." : "Enhance"}</span>
            </button>

            {canUndoEnhance && !isEnhancing && (
              <button
                type="button"
                onClick={onUndoEnhance}
                className="inline-flex h-8 items-center gap-1 rounded-xl px-2 text-[11px] font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card whitespace-nowrap"
                title="Revert to original prompt before enhancement"
              >
                <RotateCcw className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">Undo</span>
              </button>
            )}

            {/* Settings Button (Configuration) */}
            <button
              type="button"
              onClick={onOpenConfig}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card border border-transparent hover:border-zyrion-border transition-colors whitespace-nowrap"
              title="Open generation configuration"
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            {/* Options Popover Button (Mode, Models, Aspect Ratio, Resolution) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOptionsOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card border border-transparent hover:border-zyrion-border transition-colors whitespace-nowrap"
                title="Mode, AI model, aspect ratio, and resolution options"
              >
                <Sliders className="h-4 w-4 text-zyrion-secondary shrink-0" />
                <span className="hidden sm:inline">Options</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-zyrion-card border border-zyrion-border text-zyrion-accent">
                  {MODE_LABELS[mode]} • {config.aspectRatio} • {config.resolution}
                </span>
              </button>

              {optionsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setOptionsOpen(false)}
                  />
                  <div className="absolute bottom-11 left-0 z-40 w-72 sm:w-80 max-w-[calc(100vw-2rem)] max-h-[70vh] overflow-y-auto rounded-2xl bg-zyrion-panel border border-zyrion-border shadow-2xl p-3.5 space-y-3.5">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
                        Assistant Mode
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(Object.keys(MODE_LABELS) as CreativeMode[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onChangeMode(m)}
                            className={`rounded-xl px-2 py-1.5 text-xs font-medium transition-colors ${
                              mode === m
                                ? "bg-zyrion-primary/20 text-zyrion-text border border-zyrion-primary/50"
                                : "bg-zyrion-card text-zyrion-muted hover:text-zyrion-text border border-zyrion-border"
                            }`}
                          >
                            {MODE_LABELS[m]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Agent Model Selector */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted">
                          AI Agent Model
                        </span>
                        {modelsError && (
                          <button
                            type="button"
                            onClick={onRetryModels}
                            className="inline-flex items-center gap-1 text-[10px] text-zyrion-accent hover:underline"
                          >
                            <RefreshCw className="h-2.5 w-2.5" />
                            Retry
                          </button>
                        )}
                      </div>
                      {modelsError ? (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2 text-[11px] text-amber-200 flex items-start gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                          <span>{modelsError}</span>
                        </div>
                      ) : (
                        <select
                          value={config.agentModel}
                          onChange={(e) =>
                            onUpdateConfig({ agentModel: e.target.value })
                          }
                          disabled={modelsLoading}
                          className="w-full h-8 rounded-xl bg-zyrion-card border border-zyrion-border px-2.5 text-xs text-zyrion-text focus:border-zyrion-primary focus:outline-none"
                        >
                          <option value="">
                            {modelsLoading
                              ? "Loading models..."
                              : "Auto (SDK Default)"}
                          </option>
                          {agentModels.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label} {m.tag ? `(${m.tag})` : ""}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Preferred Image Model */}
                    {imageModels.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
                          Image Model
                        </div>
                        <select
                          value={config.imageModel}
                          onChange={(e) =>
                            onUpdateConfig({ imageModel: e.target.value })
                          }
                          className="w-full h-8 rounded-xl bg-zyrion-card border border-zyrion-border px-2.5 text-xs text-zyrion-text focus:border-zyrion-primary focus:outline-none"
                        >
                          <option value="">Auto-selected by Agent</option>
                          {imageModels.map((img) => {
                            const endpoint = img.modelId || img.id;
                            return (
                              <option key={endpoint} value={endpoint}>
                                {img.title}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}

                    {/* Aspect Ratio */}
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
                        Aspect Ratio
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {ASPECT_RATIOS.map((ratio) => (
                          <button
                            key={ratio}
                            type="button"
                            onClick={() => onUpdateConfig({ aspectRatio: ratio })}
                            className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                              config.aspectRatio === ratio
                                ? "bg-zyrion-secondary/25 text-zyrion-text border border-zyrion-secondary/60"
                                : "bg-zyrion-card text-zyrion-muted hover:text-zyrion-text border border-zyrion-border"
                            }`}
                          >
                            {ratio}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Output Resolution */}
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
                        Resolution
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {RESOLUTIONS.map((res) => (
                          <button
                            key={res}
                            type="button"
                            onClick={() => onUpdateConfig({ resolution: res })}
                            className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                              config.resolution === res
                                ? "bg-zyrion-primary/25 text-zyrion-text border border-zyrion-primary/60"
                                : "bg-zyrion-card text-zyrion-muted hover:text-zyrion-text border border-zyrion-border"
                            }`}
                          >
                            {res}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-zyrion-border/60 flex items-center justify-between text-[11px]">
                      <span className="text-zyrion-muted">
                        Need advanced rules?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOptionsOpen(false);
                          onOpenConfig();
                        }}
                        className="text-zyrion-accent hover:underline font-medium"
                      >
                        Open Settings
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
            {/* Compact Connection Status Indicator + Quick Recheck */}
            <div className="inline-flex h-7 items-center rounded-full bg-zyrion-card border border-zyrion-border overflow-hidden">
              <button
                type="button"
                onClick={onOpenApiSettings}
                className="inline-flex h-full items-center gap-1.5 px-2 text-[10px] sm:text-[11px] font-medium hover:bg-zyrion-panel transition-colors"
                title={
                  falStatus === "connected"
                    ? falStatusMessage || "Connected to fal Agent SDK"
                    : falStatus === "checking"
                    ? "Checking live fal Agent SDK connection..."
                    : "API Access Denied — click to view detailed error info in Settings"
                }
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    falStatus === "connected"
                      ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                      : falStatus === "checking"
                      ? "bg-zyrion-accent animate-pulse"
                      : "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]"
                  }`}
                />
                <span
                  className={`hidden sm:inline whitespace-nowrap ${
                    falStatus === "connected"
                      ? "text-emerald-300"
                      : falStatus === "checking"
                      ? "text-zyrion-accent"
                      : "text-amber-300"
                  }`}
                >
                  {falStatus === "connected"
                    ? "Connected"
                    : falStatus === "checking"
                    ? "Checking"
                    : "Access Denied"}
                </span>
              </button>
              <button
                type="button"
                disabled={falStatus === "checking"}
                onClick={onRecheckFal}
                className="inline-flex h-full w-6 items-center justify-center border-l border-zyrion-border text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel transition-colors disabled:opacity-50"
                title="Recheck fal Agent SDK connection"
                aria-label="Recheck fal connection"
              >
                <RefreshCw
                  className={`h-2.5 w-2.5 text-zyrion-accent ${
                    falStatus === "checking" ? "animate-spin" : ""
                  }`}
                />
              </button>
            </div>

            {/* Microphone Visual Placeholder */}
            <button
              type="button"
              onClick={() => {}}
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-xl text-zyrion-muted/70 hover:text-zyrion-muted hover:bg-zyrion-card transition-colors cursor-not-allowed"
              title="Voice input (visual placeholder — planned for Version 2)"
              aria-label="Voice input placeholder"
            >
              <Mic className="h-4 w-4" />
            </button>

            {/* Themed Send / Stop Button */}
            {isSubmitting ? (
              <button
                type="button"
                onClick={onCancelStream}
                className="flex h-9 px-3.5 items-center justify-center gap-1.5 rounded-xl bg-zyrion-card border border-zyrion-primary/60 text-xs font-medium text-zyrion-text hover:bg-zyrion-primary/20 transition-all"
                title="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current text-zyrion-accent" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSend}
                onClick={onSubmit}
                className="flex h-9 w-9 items-center justify-center rounded-xl zyrion-btn-primary hover:brightness-110 disabled:opacity-35 disabled:cursor-not-allowed disabled:shadow-none transition-all"
                title="Generate / Send prompt (Enter)"
                aria-label="Generate"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
