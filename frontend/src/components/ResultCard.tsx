import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  ImagePlus,
  Loader2,
  Maximize2,
  RefreshCw,
  Share2,
  Wand2,
} from "lucide-react";
import { downloadImageUrl } from "../services/api";
import { Realistic3DOrb } from "./Realistic3DOrb";

interface ResultCardProps {
  imageUrl?: string;
  mimeType?: string;
  promptUsed: string;
  provider?: "fal-agent-sdk" | "free-fallback";
  status: "generating" | "completed" | "failed";
  errorMessage?: string | null;
  onPreview?: (url: string, prompt: string) => void;
  onRegenerate?: (prompt: string) => void;
  onCreateVariation?: (prompt: string, imageUrl?: string) => void;
  onUseAsReference?: (imageUrl: string, prompt: string) => void;
  onExportConversation?: () => void;
  onRetry?: () => void;
  fullWidth?: boolean;
  isBusy: boolean;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  imageUrl,
  mimeType,
  promptUsed,
  provider,
  status,
  errorMessage,
  onPreview,
  onRegenerate,
  onCreateVariation,
  onUseAsReference,
  onExportConversation,
  onRetry,
  fullWidth = false,
  isBusy,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleExportMetadata = () => {
    if (!imageUrl) return;
    const payload = {
      prompt: promptUsed,
      provider: provider || "fal-agent-sdk",
      mimeType: mimeType || "image/png",
      imageUrl,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lunova-image-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const handleCopyUrl = async () => {
    if (!imageUrl) return;
    try {
      await navigator.clipboard.writeText(imageUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard errors
    }
    setExportOpen(false);
  };
  if (status === "generating") {
    return (
      <div className="mt-3 rounded-2xl bg-zyrion-card border border-zyrion-primary/40 p-5 shadow-glow-purple max-w-lg">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zyrion-primary/15 border border-zyrion-primary/40">
            <Loader2 className="h-5 w-5 text-zyrion-accent animate-spin" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-zyrion-text">
              Your imagination is becoming reality...
            </div>
            <div className="text-xs text-zyrion-muted truncate mt-0.5">
              {promptUsed}
            </div>
          </div>
        </div>
        <div className="mt-4 h-44 w-full rounded-xl bg-gradient-to-br from-zyrion-panel via-zyrion-primary/10 to-zyrion-panel border border-zyrion-border/70 flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-zyrion-primary/15 to-transparent animate-pulse" />
          <div className="flex flex-col items-center gap-2.5 text-zyrion-muted z-10">
            <Realistic3DOrb size="sm" interactive={false} />
            <span className="text-xs">
              {provider === "free-fallback"
                ? "Rendering via Free Fallback"
                : "Rendering via fal Agent SDK"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="mt-3 rounded-2xl bg-zyrion-card border border-red-500/40 p-4 max-w-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-red-200">Generation Failed</div>
            <p className="mt-1 text-xs text-red-300/90 leading-relaxed">
              {errorMessage || "The generation task could not be completed."}
            </p>
            {promptUsed && (
              <p className="mt-1.5 text-[11px] text-zyrion-muted truncate">
                Prompt: {promptUsed}
              </p>
            )}
            {onRetry && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-200 transition-colors disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`mt-3 rounded-2xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/50 transition-colors overflow-visible shadow-lg ${
        fullWidth ? "w-full mt-0" : "max-w-lg"
      }`}
    >
      {imageUrl && (
        <div className="relative group bg-zyrion-bg rounded-t-2xl overflow-hidden aspect-[4/3] w-full flex items-center justify-center">
          <img
            src={imageUrl}
            alt={promptUsed}
            onClick={() => onPreview?.(imageUrl, promptUsed)}
            className="h-full w-full object-contain cursor-zoom-in transition-transform duration-200 group-hover:scale-[1.01]"
          />
          <button
            type="button"
            onClick={() => onPreview?.(imageUrl, promptUsed)}
            className="absolute top-3 right-3 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex h-8 w-8 items-center justify-center rounded-xl bg-zyrion-bg/85 border border-zyrion-border text-zyrion-text hover:border-zyrion-primary"
            title="Preview full image"
            aria-label="Preview full image"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-2.5 py-0.5">
            <CheckCircle2 className="h-3 w-3" />
            Generated
          </span>
          {provider && (
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                provider === "free-fallback"
                  ? "bg-zyrion-secondary/15 text-zyrion-accent border-zyrion-secondary/40"
                  : "bg-zyrion-primary/15 text-zyrion-accent border-zyrion-primary/40"
              }`}
            >
              {provider === "free-fallback" ? "Free Fallback" : "fal Agent SDK"}
            </span>
          )}
        </div>

        <p className="text-xs text-zyrion-muted line-clamp-2 leading-relaxed">
          <span className="text-zyrion-text/80 font-medium">Prompt: </span>
          {promptUsed}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zyrion-border/60">
          {imageUrl && onPreview && (
            <button
              type="button"
              onClick={() => onPreview(imageUrl, promptUsed)}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary/60 px-3 text-xs font-medium text-zyrion-text transition-colors"
              title="Preview full-size image"
            >
              <Maximize2 className="h-3.5 w-3.5 text-zyrion-accent" />
              Preview
            </button>
          )}

          {imageUrl && (
            <button
              type="button"
              onClick={() =>
                downloadImageUrl(imageUrl, `lunova-${Date.now()}.png`)
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-xl zyrion-btn-primary px-3 text-xs font-medium hover:brightness-110 transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          )}

          {onRegenerate && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRegenerate(promptUsed)}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary/60 px-3 text-xs font-medium text-zyrion-text transition-colors disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5 text-zyrion-accent" />
              Regenerate
            </button>
          )}

          {onCreateVariation && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onCreateVariation(promptUsed, imageUrl)}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-secondary/60 px-3 text-xs font-medium text-zyrion-text transition-colors disabled:opacity-40"
            >
              <Wand2 className="h-3.5 w-3.5 text-zyrion-secondary" />
              Create Variation
            </button>
          )}

          {imageUrl && onUseAsReference && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onUseAsReference(imageUrl, promptUsed)}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-accent/60 px-3 text-xs font-medium text-zyrion-text transition-colors disabled:opacity-40"
              title="Load into Prompt Composer as Img2Img reference"
            >
              <ImagePlus className="h-3.5 w-3.5 text-zyrion-accent" />
              Use as Reference
            </button>
          )}

          {imageUrl && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-secondary/60 px-3 text-xs font-medium text-zyrion-text transition-colors"
                title="Export generated image or metadata"
              >
                {copiedUrl ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="h-3.5 w-3.5 text-zyrion-secondary" />
                )}
                <span>{copiedUrl ? "Copied" : "Export"}</span>
              </button>

              {exportOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setExportOpen(false)}
                  />
                  <div className="absolute right-0 bottom-10 z-40 w-52 rounded-2xl bg-zyrion-panel border border-zyrion-border shadow-2xl p-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        downloadImageUrl(imageUrl, `lunova-${Date.now()}.png`);
                        setExportOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zyrion-text hover:bg-zyrion-card transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-zyrion-accent" />
                      <span>Download Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportMetadata}
                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zyrion-text hover:bg-zyrion-card transition-colors"
                    >
                      <FileJson className="h-3.5 w-3.5 text-zyrion-secondary" />
                      <span>Export Metadata (.json)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zyrion-text hover:bg-zyrion-card transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5 text-zyrion-muted" />
                      <span>Copy Image URL</span>
                    </button>
                    <a
                      href={imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setExportOpen(false)}
                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zyrion-text hover:bg-zyrion-card transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-zyrion-muted" />
                      <span>Open Full Image</span>
                    </a>
                    {onExportConversation && (
                      <button
                        type="button"
                        onClick={() => {
                          onExportConversation();
                          setExportOpen(false);
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zyrion-text hover:bg-zyrion-card border-t border-zyrion-border/60 pt-2 transition-colors"
                      >
                        <FileJson className="h-3.5 w-3.5 text-zyrion-primary" />
                        <span>Export Session (.json)</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
