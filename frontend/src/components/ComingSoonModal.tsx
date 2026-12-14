import React from "react";
import { X } from "lucide-react";
import { LunovaLogo } from "./LunovaLogo";

interface ComingSoonModalProps {
  feature: {
    title: string;
    description: string;
    roadmapItems: string[];
  } | null;
  onClose: () => void;
  onTryImageStudio: () => void;
}

export const ComingSoonModal: React.FC<ComingSoonModalProps> = ({
  feature,
  onClose,
  onTryImageStudio,
}) => {
  if (!feature) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-zyrion-panel border border-zyrion-border shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <LunovaLogo size="lg" />
            <div>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-zyrion-primary/20 text-zyrion-accent border border-zyrion-primary/30">
                Version 2 Roadmap
              </span>
              <h3 className="mt-1 text-lg font-semibold text-zyrion-text">
                {feature.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-zyrion-muted leading-relaxed">
          {feature.description}
        </p>

        <div className="rounded-2xl bg-zyrion-card border border-zyrion-border p-4 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zyrion-text/80">
            Planned Capabilities
          </div>
          <ul className="space-y-1.5 text-xs text-zyrion-muted">
            {feature.roadmapItems.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-zyrion-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-zyrion-card border border-zyrion-border px-4 py-2 text-xs font-medium text-zyrion-muted hover:text-zyrion-text"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onTryImageStudio();
            }}
            className="rounded-xl zyrion-btn-primary px-4 py-2 text-xs font-medium hover:brightness-110"
          >
            Open Image Studio
          </button>
        </div>
      </div>
    </div>
  );
};
