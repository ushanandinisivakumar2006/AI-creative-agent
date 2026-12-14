import React from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type {
  AgentModelOption,
  AspectRatio,
  ImageModelOption,
  ResolutionOption,
  StudioConfig,
} from "../types/studio";

interface ConfigModalProps {
  open: boolean;
  onClose: () => void;
  config: StudioConfig;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  agentModels: AgentModelOption[];
  imageModels: ImageModelOption[];
  modelsError: string | null;
}

const ASPECT_RATIOS: AspectRatio[] = ["1:1", "16:9", "9:16", "4:3"];
const RESOLUTIONS: ResolutionOption[] = ["720p", "1080p", "2K", "4K"];

export const ConfigModal: React.FC<ConfigModalProps> = ({
  open,
  onClose,
  config,
  onUpdateConfig,
  agentModels,
  imageModels,
  modelsError,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-3xl bg-zyrion-panel border border-zyrion-border shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zyrion-border/70">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-zyrion-accent" />
            <h3 className="text-base font-semibold text-zyrion-text">
              Generation Configuration
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Aspect Ratio */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zyrion-muted mb-2">
              Image Aspect Ratio
            </label>
            <div className="grid grid-cols-4 gap-2">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => onUpdateConfig({ aspectRatio: ratio })}
                  className={`rounded-xl py-2.5 text-xs font-medium border transition-all ${
                    config.aspectRatio === ratio
                      ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text shadow-glow-purple"
                      : "bg-zyrion-card border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          {/* Output Resolution */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zyrion-muted mb-2">
              Output Preference
            </label>
            <div className="grid grid-cols-4 gap-2">
              {RESOLUTIONS.map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => onUpdateConfig({ resolution: res })}
                  className={`rounded-xl py-2.5 text-xs font-medium border transition-all ${
                    config.resolution === res
                      ? "bg-zyrion-secondary/20 border-zyrion-secondary text-zyrion-text"
                      : "bg-zyrion-card border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
          </div>

          {/* Agent Model */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zyrion-muted mb-2">
              Agent Reasoning Model
            </label>
            <select
              value={config.agentModel}
              onChange={(e) => onUpdateConfig({ agentModel: e.target.value })}
              className="w-full rounded-xl bg-zyrion-card border border-zyrion-border px-3 py-2.5 text-xs text-zyrion-text focus:border-zyrion-primary focus:outline-none"
            >
              <option value="">Auto (SDK Default)</option>
              {agentModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} {m.tag ? `(${m.tag})` : ""}
                </option>
              ))}
            </select>
            {modelsError && (
              <p className="mt-1.5 text-[11px] text-amber-300">{modelsError}</p>
            )}
          </div>

          {/* Preferred Image Model */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zyrion-muted mb-2">
              Preferred Image Model
            </label>
            <select
              value={config.imageModel}
              onChange={(e) => onUpdateConfig({ imageModel: e.target.value })}
              className="w-full rounded-xl bg-zyrion-card border border-zyrion-border px-3 py-2.5 text-xs text-zyrion-text focus:border-zyrion-primary focus:outline-none"
            >
              <option value="">Auto-selected by fal Agent</option>
              {imageModels.map((m) => {
                const endpoint = m.modelId || m.id;
                return (
                  <option key={endpoint} value={endpoint}>
                    {m.title} ({endpoint})
                  </option>
                );
              })}
            </select>
            <p className="mt-1.5 text-[11px] text-zyrion-muted">
              Options are sent using the SDK's <code className="text-zyrion-accent">generation_settings_overrides</code>.
            </p>
          </div>

          {/* Review Before Generating */}
          <label className="flex items-start justify-between gap-4 rounded-2xl bg-zyrion-card border border-zyrion-border p-4 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-zyrion-text">
                Review Plan Before Generating
              </div>
              <div className="mt-1 text-[11px] text-zyrion-muted">
                Ask for confirmation or clarification before executing media generation steps.
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.reviewBeforeGenerating}
              onChange={(e) =>
                onUpdateConfig({ reviewBeforeGenerating: e.target.checked })
              }
              className="mt-1 h-4 w-4 accent-zyrion-primary"
            />
          </label>
        </div>

        <div className="px-6 py-4 border-t border-zyrion-border/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl zyrion-btn-primary px-5 py-2 text-xs font-medium hover:brightness-110"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
