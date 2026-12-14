import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  HardDrive,
  Palette,
  RefreshCw,
  Settings,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import type {
  FalConnectionCheckResponse,
  FalConnectionStatus,
  HealthResponse,
} from "../services/api";
import type { StoredTheme, ThemeColors } from "../services/theme";
import { ThemeCustomizationPanel } from "./ThemeCustomizationPanel";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  health: HealthResponse | null;
  falStatus: FalConnectionStatus;
  falStatusInfo: FalConnectionCheckResponse | null;
  modelsError: string | null;
  fallbackNotice: string | null;
  onRefreshStatus: () => void;
  onClearLocalHistory: () => void;
  theme: StoredTheme;
  onSelectPresetTheme: (presetId: string) => void;
  onChangeThemeColor: (key: keyof ThemeColors, value: string) => void;
  onResetTheme: () => void;
  defaultTab?: SettingsTab;
}

type SettingsTab = "appearance" | "system";

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  health,
  falStatus,
  falStatusInfo,
  modelsError,
  fallbackNotice,
  onRefreshStatus,
  onClearLocalHistory,
  theme,
  onSelectPresetTheme,
  onChangeThemeColor,
  onResetTheme,
  defaultTab = "appearance",
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(defaultTab);

  useEffect(() => {
    if (open) {
      setActiveTab(defaultTab);
    }
  }, [open, defaultTab]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-zyrion-panel border border-zyrion-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-zyrion-border/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-zyrion-accent" />
            <h3 className="text-base font-semibold text-zyrion-text">
              Studio Settings
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Settings Navigation Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-zyrion-border/50 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("appearance")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium border transition-colors ${
              activeTab === "appearance"
                ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                : "bg-zyrion-card border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-zyrion-accent" />
            <span>Appearance</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("system")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium border transition-colors ${
              activeTab === "system"
                ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                : "bg-zyrion-card border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
            }`}
          >
            <HardDrive className="h-3.5 w-3.5 text-zyrion-secondary" />
            <span>API & Storage</span>
          </button>
        </div>

        {/* Scrollable Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {activeTab === "appearance" ? (
            <ThemeCustomizationPanel
              theme={theme}
              onSelectPreset={onSelectPresetTheme}
              onChangeColor={onChangeThemeColor}
              onResetDefault={onResetTheme}
            />
          ) : (
            <div className="space-y-5">
              {/* Backend & API Key Status */}
              <div className="rounded-2xl bg-zyrion-card border border-zyrion-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zyrion-muted">
                    Backend & fal Agent SDK Status
                  </span>
                  <button
                    type="button"
                    onClick={onRefreshStatus}
                    className="inline-flex items-center gap-1 text-xs text-zyrion-accent hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  {falStatus === "checking" ? (
                    <>
                      <RefreshCw className="h-4 w-4 text-zyrion-accent animate-spin shrink-0" />
                      <span className="text-zyrion-accent">
                        Checking live fal Agent SDK connection...
                      </span>
                    </>
                  ) : falStatus === "connected" ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span className="text-emerald-200">
                        Connected to fal Agent SDK ({falStatusInfo?.agentModelCount ?? 0} models available).
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
                      <span className="text-amber-200">
                        Access Denied{falStatusInfo?.httpStatus ? ` (HTTP ${falStatusInfo.httpStatus})` : ""}:{" "}
                        {falStatusInfo?.rawError ||
                          falStatusInfo?.message ||
                          modelsError ||
                          fallbackNotice ||
                          (health
                            ? "FAL_KEY lacks AGENT permission preset or is missing."
                            : "Unable to reach LUNOVA backend server.")}
                      </span>
                    </>
                  )}
                </div>

                {falStatus !== "connected" && (
                  <div className="rounded-xl bg-zyrion-panel border border-zyrion-border p-3 space-y-1.5 text-[11px]">
                    <div className="font-semibold text-zyrion-text">
                      API Error Diagnostics
                    </div>
                    {falStatusInfo?.endpoint && (
                      <div className="text-zyrion-muted break-all">
                        Endpoint:{" "}
                        <code className="text-zyrion-accent">
                          {falStatusInfo.endpoint}
                        </code>
                      </div>
                    )}
                    {falStatusInfo?.httpStatus && (
                      <div className="text-zyrion-muted">
                        HTTP Status:{" "}
                        <span className="text-amber-300 font-medium">
                          {falStatusInfo.httpStatus}
                        </span>
                      </div>
                    )}
                    {falStatusInfo?.message && (
                      <div className="text-zyrion-muted leading-relaxed">
                        Details: {falStatusInfo.message}
                      </div>
                    )}
                    {fallbackNotice && (
                      <div className="text-zyrion-accent pt-0.5">
                        Free Fallback Mode active: {fallbackNotice}
                      </div>
                    )}
                    {falStatusInfo?.checkedAt && (
                      <div className="text-[10px] text-zyrion-muted/70">
                        Last checked:{" "}
                        {new Date(falStatusInfo.checkedAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-zyrion-muted leading-relaxed">
                  API keys are stored exclusively on the backend in{" "}
                  <code className="text-zyrion-accent">backend/.env</code> as{" "}
                  <code className="text-zyrion-accent">FAL_KEY</code> (requires the{" "}
                  <strong className="text-zyrion-text">AGENT</strong> permission preset) and are never exposed to the browser.
                </p>
              </div>

              {/* Local Storage Info */}
              <div className="rounded-2xl bg-zyrion-card border border-zyrion-border p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zyrion-muted">
                  <HardDrive className="h-4 w-4 text-zyrion-secondary" />
                  <span>Local Conversation Storage</span>
                </div>
                <p className="text-xs text-zyrion-muted leading-relaxed">
                  In Version 1, conversations, project folders, and library image references are stored in your browser's LocalStorage. Data is limited to this browser and device.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClearLocalHistory();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/35 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Local History
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
