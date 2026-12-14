import React from "react";
import { Download, Images, Lightbulb, ListChecks, Maximize2 } from "lucide-react";
import { downloadImageUrl } from "../services/api";
import type { LibraryItem } from "../types/studio";
import { Realistic3DOrb } from "./Realistic3DOrb";

interface WelcomeScreenProps {
  onBrainstorm: () => void;
  onMakePlan: () => void;
  onSelectExamplePrompt: (prompt: string) => void;
  recentCreations?: LibraryItem[];
  onPreviewImage?: (url: string, prompt: string) => void;
  onOpenLibrary?: () => void;
  isBusy: boolean;
}

const EXAMPLE_PROMPTS = [
  "Create a realistic portrait of a woman in cinematic lighting.",
  "Generate a futuristic city at sunset.",
  "Create a modern 3D logo for a technology company.",
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onBrainstorm,
  onMakePlan,
  onSelectExamplePrompt,
  recentCreations = [],
  onPreviewImage,
  onOpenLibrary,
  isBusy,
}) => {
  return (
    <div className="min-h-full flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-4 lg:py-6">
      <div className="my-auto w-full flex flex-col items-center">
        {/* Realistic Interactive 3D Glass Bubble */}
        <div className="mb-4 flex items-center justify-center">
          <Realistic3DOrb size="lg" interactive />
        </div>

        {/* Brand Eyebrow, Heading & Tagline */}
        <div className="mb-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-zyrion-accent">
          LUNOVA • AI CREATIVE STUDIO
        </div>
        <h1 className="text-center text-xl sm:text-2xl font-semibold tracking-tight leading-tight text-zyrion-text">
          Ready to Create Something New?
        </h1>
        <p className="mt-2 text-center text-xs sm:text-sm text-zyrion-muted max-w-2xl md:whitespace-nowrap leading-relaxed">
          Where Imagination Comes to Light.
        </p>

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={onBrainstorm}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-zyrion-card border border-zyrion-border hover:border-zyrion-secondary/70 hover:bg-zyrion-secondary/10 px-4 text-xs sm:text-sm font-medium text-zyrion-text transition-all disabled:opacity-50"
          >
            <Lightbulb className="h-4 w-4 text-zyrion-secondary shrink-0" />
            <span>Brainstorm</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onMakePlan}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-zyrion-card border border-zyrion-border hover:border-zyrion-accent/70 hover:bg-zyrion-primary/10 px-4 text-xs sm:text-sm font-medium text-zyrion-text transition-all disabled:opacity-50"
          >
            <ListChecks className="h-4 w-4 text-zyrion-accent shrink-0" />
            <span>Make a Plan</span>
          </button>
        </div>

        {/* Three Clean Example Prompt Chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 max-w-3xl">
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isBusy}
              onClick={() => onSelectExamplePrompt(prompt)}
              className="text-[11px] sm:text-xs text-zyrion-muted hover:text-zyrion-text bg-zyrion-panel hover:bg-zyrion-card border border-zyrion-border/80 hover:border-zyrion-primary/50 rounded-full px-3.5 py-1.5 transition-colors disabled:opacity-50 text-center"
              title="Insert prompt into editor"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Recent Creations Section */}
        {recentCreations.length > 0 && (
          <div className="mt-6 w-full max-w-3xl space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted">
                <Images className="h-3.5 w-3.5 text-zyrion-accent" />
                <span>Recent Creations</span>
              </div>
              {onOpenLibrary && (
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="text-[11px] font-medium text-zyrion-accent hover:underline"
                >
                  View all →
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {recentCreations.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="group rounded-2xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/60 overflow-hidden transition-colors flex flex-col"
                >
                  <div
                    onClick={() => onPreviewImage?.(item.url, item.prompt)}
                    className="relative aspect-[4/3] w-full bg-zyrion-bg overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={item.url}
                      alt={item.prompt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="px-2.5 py-2 flex items-center justify-between gap-1.5">
                    <span
                      className="text-[11px] text-zyrion-muted truncate flex-1"
                      title={item.prompt}
                    >
                      {item.prompt}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPreviewImage?.(item.url, item.prompt)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary/60 text-zyrion-muted hover:text-zyrion-text transition-colors"
                        title="Preview image"
                        aria-label="Preview image"
                      >
                        <Maximize2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadImageUrl(item.url, `lunova-${item.id}.png`)
                        }
                        className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-zyrion-panel border border-zyrion-border hover:border-zyrion-accent/60 text-zyrion-muted hover:text-zyrion-accent transition-colors"
                        title="Download image"
                        aria-label="Download image"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
