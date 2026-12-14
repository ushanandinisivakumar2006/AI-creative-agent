import React from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  getContrastRatio,
  THEME_PRESETS,
  type StoredTheme,
  type ThemeColors,
} from "../services/theme";
import { LunovaLogo } from "./LunovaLogo";
import { Realistic3DOrb } from "./Realistic3DOrb";

interface ThemeCustomizationPanelProps {
  theme: StoredTheme;
  onSelectPreset: (presetId: string) => void;
  onChangeColor: (key: keyof ThemeColors, value: string) => void;
  onResetDefault: () => void;
}

const COLOR_CONTROLS: Array<{
  key: keyof ThemeColors;
  label: string;
}> = [
  { key: "primary", label: "Primary colour" },
  { key: "secondary", label: "Secondary colour" },
  { key: "background", label: "Background colour" },
  { key: "sidebar", label: "Sidebar colour" },
  { key: "accent", label: "Accent colour" },
  { key: "card", label: "Card colour" },
  { key: "button", label: "Button colour" },
  { key: "text", label: "Text colour" },
];

export const ThemeCustomizationPanel: React.FC<ThemeCustomizationPanelProps> = ({
  theme,
  onSelectPreset,
  onChangeColor,
  onResetDefault,
}) => {
  const bgContrast = getContrastRatio(theme.colors.text, theme.colors.background);
  const cardContrast = getContrastRatio(theme.colors.text, theme.colors.card);
  const minContrast = Math.min(bgContrast, cardContrast);
  const lowContrast = minContrast < 4.5;

  return (
    <div className="space-y-5">
      {/* Header + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-zyrion-text flex items-center gap-2">
            <Palette className="h-4 w-4 text-zyrion-accent" />
            <span>Theme Customization</span>
          </h4>
          <p className="text-[11px] text-zyrion-muted mt-0.5">
            Changes apply immediately across the studio and save automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefault}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/60 px-3 py-1.5 text-xs font-medium text-zyrion-text transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5 text-zyrion-accent" />
          <span>Reset to Default</span>
        </button>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl border border-zyrion-border overflow-hidden bg-zyrion-bg shadow-lg">
        <div className="px-3.5 py-2 border-b border-zyrion-border/70 bg-zyrion-panel flex items-center justify-between text-[11px]">
          <span className="font-medium text-zyrion-muted">Live Theme Preview</span>
          <span className="inline-flex items-center gap-1 text-zyrion-accent">
            <Sparkles className="h-3 w-3" />
            <span>
              {THEME_PRESETS.find((p) => p.id === theme.presetId)?.name || "Custom Theme"}
            </span>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row min-h-[140px]">
          {/* Mini Sidebar */}
          <div className="sm:w-36 bg-zyrion-sidebar border-b sm:border-b-0 sm:border-r border-zyrion-border/70 p-2.5 flex sm:flex-col justify-between gap-2">
            <div className="flex items-center gap-2">
              <LunovaLogo size="xs" />
              <span className="text-xs font-bold tracking-[0.18em] uppercase text-zyrion-text">
                LUNOVA
              </span>
            </div>
            <div className="flex sm:flex-col gap-1.5">
              <div className="rounded-lg bg-zyrion-card border border-zyrion-border px-2 py-1 text-[10px] text-zyrion-text">
                Chat Studio
              </div>
              <div className="rounded-lg px-2 py-1 text-[10px] text-zyrion-muted">
                My Creations
              </div>
            </div>
          </div>

          {/* Mini Workspace */}
          <div className="flex-1 p-3 space-y-2.5 bg-zyrion-bg">
            <div className="rounded-xl bg-zyrion-card border border-zyrion-border p-2.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Realistic3DOrb size="sm" interactive={false} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zyrion-text truncate">
                    3D Orb & Card Surface
                  </div>
                  <div className="text-[10px] text-zyrion-muted truncate">
                    Live theme & bubble refraction preview
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-zyrion-primary/15 border border-zyrion-primary/40 px-2 py-0.5 text-[10px] text-zyrion-accent shrink-0">
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
                Live
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-xl bg-zyrion-panel border border-zyrion-border px-2.5 py-1.5 text-[11px] text-zyrion-muted truncate">
                Describe the image you imagine...
              </div>
              <button
                type="button"
                tabIndex={-1}
                className="rounded-xl zyrion-btn-primary px-3 py-1.5 text-[11px] font-medium shrink-0"
              >
                Generate
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Contrast Accessibility Check */}
      {lowContrast ? (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Low text contrast detected ({minContrast.toFixed(1)}:1). For accessible readability, aim for at least 4.5:1 between Text and Background/Card colours.
          </span>
        </div>
      ) : (
        <div className="text-[11px] text-zyrion-muted flex items-center justify-between px-1">
          <span>WCAG Text Contrast</span>
          <span className="text-emerald-300 font-medium">
            {minContrast.toFixed(1)}:1 (Accessible)
          </span>
        </div>
      )}

      {/* Preset Themes */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted mb-2">
          Preset Themes
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {THEME_PRESETS.map((preset) => {
            const isSelected = theme.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`text-left rounded-2xl p-3 border transition-all flex items-center justify-between gap-3 ${
                  isSelected
                    ? "bg-zyrion-primary/15 border-zyrion-primary shadow-glow-purple"
                    : "bg-zyrion-card border-zyrion-border hover:border-zyrion-primary/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zyrion-text flex items-center gap-1.5">
                    <span>{preset.name}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-zyrion-accent" />}
                  </div>
                  <div className="text-[10px] text-zyrion-muted truncate mt-0.5">
                    {preset.description}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {[
                    preset.colors.background,
                    preset.colors.primary,
                    preset.colors.secondary,
                    preset.colors.accent,
                  ].map((swatch, idx) => (
                    <span
                      key={idx}
                      className="h-4 w-4 rounded-full border border-white/20"
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Colour Controls */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted mb-2">
          Custom Colours
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {COLOR_CONTROLS.map(({ key, label }) => {
            const value = theme.colors[key];
            return (
              <label
                key={key}
                className="flex items-center justify-between gap-2 rounded-xl bg-zyrion-card border border-zyrion-border px-3 py-2 cursor-pointer hover:border-zyrion-primary/50 transition-colors"
              >
                <span className="text-xs text-zyrion-text">{label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-zyrion-muted uppercase">
                    {value}
                  </span>
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => onChangeColor(key, e.target.value)}
                    aria-label={label}
                    className="h-6 w-8 cursor-pointer rounded border border-zyrion-border bg-transparent p-0"
                  />
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
