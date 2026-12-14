import React from "react";
import { ImagePlus, RotateCcw, Sparkles, X } from "lucide-react";
import type { AspectRatio, ImageQuality, StudioConfig } from "../types/studio";

interface PromptBuilderPanelProps {
  open: boolean;
  onClose: () => void;
  config: StudioConfig;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onTriggerAttach: () => void;
  hasAttachments: boolean;
  isBusy: boolean;
}

const STYLES = [
  "None",
  "Cinematic",
  "Photorealistic",
  "Anime",
  "3D Render",
  "Cyberpunk",
  "Oil Painting",
  "Studio Product",
  "Minimalist",
];

const ASPECT_RATIOS: AspectRatio[] = ["1:1", "16:9", "9:16", "4:3"];
const QUALITIES: Array<{ value: ImageQuality; label: string; hint: string }> = [
  { value: "standard", label: "Standard", hint: "Fast 512px" },
  { value: "high", label: "High", hint: "Balanced 768px" },
  { value: "ultra", label: "Ultra", hint: "Crisp 1024px+" },
];

export const PromptBuilderPanel: React.FC<PromptBuilderPanelProps> = ({
  open,
  onClose,
  config,
  onUpdateConfig,
  onTriggerAttach,
  hasAttachments,
  isBusy,
}) => {
  if (!open) return null;

  return (
    <div className="mb-3 rounded-2xl bg-zyrion-card/95 border border-zyrion-border p-3.5 sm:p-4 space-y-3.5 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zyrion-text">
          <Sparkles className="h-3.5 w-3.5 text-zyrion-accent" />
          <span>Advanced Prompt Builder</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateConfig({
                style: "None",
                aspectRatio: "1:1",
                imageQuality: "high",
                negativePrompt: "",
              })
            }
            className="inline-flex items-center gap-1 text-[11px] text-zyrion-muted hover:text-zyrion-text"
            title="Reset builder options"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
            aria-label="Close prompt builder"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Style Presets */}
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
          Visual Style
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STYLES.map((style) => (
            <button
              key={style}
              type="button"
              disabled={isBusy}
              onClick={() => onUpdateConfig({ style })}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                config.style === style
                  ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                  : "bg-zyrion-panel border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* Aspect Ratio & Quality */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
            Aspect Ratio
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                disabled={isBusy}
                onClick={() => onUpdateConfig({ aspectRatio: ratio })}
                className={`rounded-lg py-1.5 text-[11px] font-medium border transition-colors ${
                  config.aspectRatio === ratio
                    ? "bg-zyrion-secondary/25 border-zyrion-secondary text-zyrion-text"
                    : "bg-zyrion-panel border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1.5">
            Image Quality
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {QUALITIES.map((q) => (
              <button
                key={q.value}
                type="button"
                disabled={isBusy}
                onClick={() =>
                  onUpdateConfig({
                    imageQuality: q.value,
                    resolution:
                      q.value === "ultra"
                        ? "2K"
                        : q.value === "standard"
                        ? "720p"
                        : "1080p",
                  })
                }
                className={`rounded-lg px-2 py-1 text-center border transition-colors ${
                  config.imageQuality === q.value
                    ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                    : "bg-zyrion-panel border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
                }`}
              >
                <div className="text-[11px] font-medium">{q.label}</div>
                <div className="text-[9px] text-zyrion-muted">{q.hint}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Negative Prompt + Reference Image (Img2Img) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zyrion-muted mb-1">
            Negative Prompt (What to avoid)
          </label>
          <input
            type="text"
            disabled={isBusy}
            value={config.negativePrompt}
            onChange={(e) => onUpdateConfig({ negativePrompt: e.target.value })}
            placeholder="e.g. blurry, watermark, low contrast, distorted hands"
            className="w-full rounded-xl bg-zyrion-panel border border-zyrion-border px-3 py-1.5 text-xs text-zyrion-text placeholder-zyrion-muted/55 focus:border-zyrion-primary focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={onTriggerAttach}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors ${
            hasAttachments
              ? "bg-zyrion-secondary/20 border-zyrion-secondary text-zyrion-text"
              : "bg-zyrion-panel border-zyrion-border hover:border-zyrion-primary/60 text-zyrion-accent"
          }`}
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>{hasAttachments ? "Add Reference" : "Img2Img Reference"}</span>
        </button>
      </div>
    </div>
  );
};
