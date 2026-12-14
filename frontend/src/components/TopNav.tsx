import React, { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Cpu,
  Download,
  Menu,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { FalConnectionStatus } from "../services/api";
import type {
  AgentModelOption,
  Conversation,
  ImageModelOption,
  StudioConfig,
} from "../types/studio";

interface TopNavProps {
  onOpenMobileMenu: () => void;
  agentModels: AgentModelOption[];
  imageModels: ImageModelOption[];
  modelsLoading: boolean;
  modelsError: string | null;
  falStatus: FalConnectionStatus;
  falStatusMessage: string | null;
  onRecheckFal: () => void;
  onRetryModels: () => void;
  config: StudioConfig;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onOpenConfigModal: () => void;
  activeConversation: Conversation | null;
  onExportConversation: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  onOpenMobileMenu,
  agentModels,
  imageModels,
  modelsLoading,
  modelsError,
  falStatus,
  falStatusMessage,
  onRecheckFal,
  onRetryModels,
  config,
  onUpdateConfig,
  onOpenConfigModal,
  activeConversation,
  onExportConversation,
}) => {
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const selectedAgentLabel =
    agentModels.find((m) => m.id === config.agentModel)?.label ||
    (agentModels.length > 0 ? `${agentModels[0].label} (Default)` : "Agent Auto");

  const selectedImageLabel =
    imageModels.find((m) => (m.modelId || m.id) === config.imageModel)?.title ||
    "Auto-selected by Agent";

  const hasExportableContent = Boolean(
    activeConversation && activeConversation.messages.length > 0
  );

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 border-b border-zyrion-border/70 zyrion-glass shrink-0">
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zyrion-card border border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* AI Model Selector */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setModelMenuOpen((v) => !v)}
            className="h-9 flex items-center gap-2 rounded-xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/60 px-2.5 sm:px-3 text-xs sm:text-[13px] text-zyrion-text transition-colors max-w-full"
          >
            <Cpu className="h-4 w-4 text-zyrion-accent shrink-0" />
            <span className="truncate max-w-[130px] sm:max-w-[230px] lg:max-w-[280px] font-medium">
              {modelsLoading ? "Loading..." : selectedAgentLabel}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-zyrion-muted shrink-0" />
          </button>

          {modelMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setModelMenuOpen(false)}
              />
              <div className="absolute left-0 mt-2 w-80 max-w-[90vw] z-50 rounded-2xl bg-zyrion-panel border border-zyrion-border shadow-2xl p-3 space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted">
                      Agent Model
                    </span>
                    {modelsError && (
                      <button
                        type="button"
                        onClick={onRetryModels}
                        className="inline-flex items-center gap-1 text-[11px] text-zyrion-accent hover:underline"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Retry
                      </button>
                    )}
                  </div>

                  {modelsError ? (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                      <span>{modelsError}</span>
                    </div>
                  ) : agentModels.length === 0 ? (
                    <div className="text-xs text-zyrion-muted py-1">
                      {modelsLoading
                        ? "Fetching configured agent models from fal SDK..."
                        : "Using default fal Agent model."}
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateConfig({ agentModel: "" });
                          setModelMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors ${
                          !config.agentModel
                            ? "bg-zyrion-primary/20 text-zyrion-text border border-zyrion-primary/40"
                            : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
                        }`}
                      >
                        <span>Auto (SDK Default)</span>
                      </button>
                      {agentModels.map((model) => (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => {
                            onUpdateConfig({ agentModel: model.id });
                            setModelMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors ${
                            config.agentModel === model.id
                              ? "bg-zyrion-primary/20 text-zyrion-text border border-zyrion-primary/40"
                              : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
                          }`}
                        >
                          <span className="truncate">{model.label}</span>
                          {model.tag && (
                            <span className="ml-2 shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-zyrion-card text-zyrion-accent border border-zyrion-border">
                              {model.tag}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {imageModels.length > 0 && (
                  <div className="pt-2 border-t border-zyrion-border/70">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
                      Preferred Image Model
                    </div>
                    <div className="space-y-1 max-h-44 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateConfig({ imageModel: "" });
                          setModelMenuOpen(false);
                        }}
                        className={`w-full text-left rounded-xl px-2.5 py-2 text-xs transition-colors ${
                          !config.imageModel
                            ? "bg-zyrion-secondary/20 text-zyrion-text border border-zyrion-secondary/40"
                            : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
                        }`}
                      >
                        Auto-selected by Agent
                      </button>
                      {imageModels.map((img) => {
                        const endpoint = img.modelId || img.id;
                        return (
                          <button
                            key={endpoint}
                            type="button"
                            onClick={() => {
                              onUpdateConfig({ imageModel: endpoint });
                              setModelMenuOpen(false);
                            }}
                            className={`w-full text-left rounded-xl px-2.5 py-2 text-xs transition-colors ${
                              config.imageModel === endpoint
                                ? "bg-zyrion-secondary/20 text-zyrion-text border border-zyrion-secondary/40"
                                : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
                            }`}
                          >
                            <div className="font-medium truncate">{img.title}</div>
                            <div className="text-[10px] text-zyrion-muted truncate">{endpoint}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-zyrion-border/70 flex items-center justify-between text-[11px] text-zyrion-muted">
                  <span className="truncate">Image: {selectedImageLabel}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setModelMenuOpen(false);
                      onOpenConfigModal();
                    }}
                    className="text-zyrion-accent hover:underline shrink-0 ml-2"
                  >
                    More settings
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Active Aspect Ratio Pill */}
        <button
          type="button"
          onClick={onOpenConfigModal}
          className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-xl bg-zyrion-card/80 border border-zyrion-border px-3 text-xs font-medium text-zyrion-muted hover:text-zyrion-text hover:border-zyrion-primary/50 transition-colors whitespace-nowrap shrink-0"
          title="Current generation settings"
        >
          <Sparkles className="h-3.5 w-3.5 text-zyrion-primary shrink-0" />
          <span>{config.aspectRatio}</span>
          <span className="text-zyrion-border">•</span>
          <span>{config.resolution}</span>
        </button>
      </div>

      {/* Right actions: fal Status, Configuration & Export */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Persistent fal.ai Connection Status Indicator + Recheck Button */}
        <div
          className="h-9 flex items-center gap-1.5 rounded-xl bg-zyrion-card border border-zyrion-border px-2 sm:px-2.5 text-xs whitespace-nowrap"
          title={falStatusMessage || "fal Agent SDK connection status"}
        >
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              falStatus === "connected"
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                : falStatus === "checking"
                ? "bg-zyrion-accent animate-pulse"
                : "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
            }`}
          />
          <span
            className={`hidden lg:inline font-medium ${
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
          <button
            type="button"
            disabled={falStatus === "checking"}
            onClick={onRecheckFal}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-zyrion-panel hover:bg-zyrion-primary/15 border border-zyrion-border px-2 text-[11px] font-medium text-zyrion-text transition-colors disabled:opacity-50"
            title="Test live fal Agent SDK connection"
          >
            <RefreshCw
              className={`h-3 w-3 text-zyrion-accent ${
                falStatus === "checking" ? "animate-spin" : ""
              }`}
            />
            <span className="hidden sm:inline">Recheck fal</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenConfigModal}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/60 px-2.5 sm:px-3 text-xs sm:text-[13px] font-medium text-zyrion-text transition-colors whitespace-nowrap"
          title="Configuration"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-zyrion-accent shrink-0" />
          <span className="hidden sm:inline">Configuration</span>
        </button>

        <button
          type="button"
          onClick={onExportConversation}
          disabled={!hasExportableContent}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-secondary/60 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 sm:px-3 text-xs sm:text-[13px] font-medium text-zyrion-text transition-colors whitespace-nowrap"
          title={
            hasExportableContent
              ? "Export conversation & generated asset links"
              : "Start a conversation to export results"
          }
        >
          <Download className="h-3.5 w-3.5 text-zyrion-secondary shrink-0" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>
    </header>
  );
};
