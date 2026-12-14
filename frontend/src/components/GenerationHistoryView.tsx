import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import type { GenerationHistoryEntry } from "../types/studio";

interface GenerationHistoryViewProps {
  entries: GenerationHistoryEntry[];
  onPreviewImage: (url: string, prompt: string) => void;
  onOpenConversation: (conversationId: string) => void;
  onReusePrompt: (entry: GenerationHistoryEntry) => void;
  onRetryEntry: (entry: GenerationHistoryEntry) => void;
  onDeleteEntry: (entry: GenerationHistoryEntry) => void;
  isBusy: boolean;
}

type StatusFilter = "all" | "completed" | "failed" | "in_progress";

export const GenerationHistoryView: React.FC<GenerationHistoryViewProps> = ({
  entries,
  onPreviewImage,
  onOpenConversation,
  onReusePrompt,
  onRetryEntry,
  onDeleteEntry,
  isBusy,
}) => {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter === "completed" && entry.status !== "completed") return false;
      if (filter === "failed" && entry.status !== "failed") return false;
      if (
        filter === "in_progress" &&
        entry.status !== "in_progress" &&
        entry.status !== "queued"
      ) {
        return false;
      }
      if (q && !entry.prompt.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, filter, query]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pl-11 lg:pl-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-zyrion-text flex items-center gap-2.5">
            <Clock className="h-6 w-6 text-zyrion-accent" />
            <span>Generation History</span>
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zyrion-muted">
            Track every prompt, timestamp, status, and provider across your studio sessions.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zyrion-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prompts..."
            className="w-full h-9 rounded-xl bg-zyrion-card border border-zyrion-border pl-9 pr-3 text-xs text-zyrion-text placeholder-zyrion-muted/60 focus:border-zyrion-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: `All (${entries.length})` },
            {
              id: "completed",
              label: `Completed (${entries.filter((e) => e.status === "completed").length})`,
            },
            {
              id: "failed",
              label: `Failed (${entries.filter((e) => e.status === "failed").length})`,
            },
            {
              id: "in_progress",
              label: `Running (${
                entries.filter((e) => e.status === "in_progress" || e.status === "queued")
                  .length
              })`,
            },
          ] as Array<{ id: StatusFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-medium border whitespace-nowrap transition-colors ${
              filter === tab.id
                ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                : "bg-zyrion-panel border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-zyrion-panel border border-zyrion-border p-12 text-center">
          <Clock className="h-8 w-8 text-zyrion-accent mx-auto mb-3" />
          <h3 className="text-base font-semibold text-zyrion-text">
            {entries.length === 0 ? "No generation history yet" : "No matching history entries"}
          </h3>
          <p className="mt-1 text-xs text-zyrion-muted">
            {entries.length === 0
              ? "Your prompts, timestamps, and outcomes will automatically appear here as you create."
              : "Try clearing your search or switching status filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const isCompleted = entry.status === "completed";
            const isFailed = entry.status === "failed";
            const isRunning =
              entry.status === "in_progress" || entry.status === "queued";

            return (
              <div
                key={entry.id}
                className="rounded-2xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/50 p-4 flex flex-col sm:flex-row gap-4 transition-colors"
              >
                {/* Thumbnail or Status Icon */}
                {entry.imageUrl ? (
                  <button
                    type="button"
                    onClick={() => onPreviewImage(entry.imageUrl!, entry.prompt)}
                    className="h-24 w-full sm:w-24 shrink-0 rounded-xl overflow-hidden bg-zyrion-bg border border-zyrion-border cursor-zoom-in"
                  >
                    <img
                      src={entry.imageUrl}
                      alt={entry.prompt}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="h-20 sm:h-24 w-full sm:w-24 shrink-0 rounded-xl bg-zyrion-panel border border-zyrion-border flex items-center justify-center">
                    {isRunning ? (
                      <Loader2 className="h-6 w-6 text-zyrion-accent animate-spin" />
                    ) : isFailed ? (
                      <AlertCircle className="h-6 w-6 text-red-400" />
                    ) : (
                      <Sparkles className="h-6 w-6 text-zyrion-secondary" />
                    )}
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium rounded-full px-2.5 py-0.5 border ${
                        isCompleted
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : isFailed
                          ? "bg-red-500/10 border-red-500/30 text-red-300"
                          : isRunning
                          ? "bg-zyrion-primary/15 border-zyrion-primary/40 text-zyrion-accent"
                          : "bg-zyrion-panel border-zyrion-border text-zyrion-muted"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : isFailed ? (
                        <XCircle className="h-3 w-3" />
                      ) : isRunning ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : null}
                      <span className="capitalize">{entry.status.replace("_", " ")}</span>
                    </span>

                    {entry.provider && (
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          entry.provider === "free-fallback"
                            ? "bg-zyrion-secondary/15 text-zyrion-accent border-zyrion-secondary/40"
                            : "bg-zyrion-primary/15 text-zyrion-accent border-zyrion-primary/40"
                        }`}
                      >
                        {entry.provider === "free-fallback" ? "Free Fallback" : "fal Agent SDK"}
                      </span>
                    )}

                    {entry.hasReferenceImage && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-zyrion-panel border border-zyrion-border text-zyrion-accent">
                        Img2Img
                      </span>
                    )}

                    <span className="text-[11px] text-zyrion-muted sm:ml-auto whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-zyrion-text/95 line-clamp-2 leading-relaxed">
                    {entry.prompt}
                  </p>

                  {/* Metadata tags */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zyrion-muted">
                    {entry.style && entry.style !== "None" && (
                      <span className="px-2 py-0.5 rounded-md bg-zyrion-panel border border-zyrion-border">
                        Style: {entry.style}
                      </span>
                    )}
                    {entry.aspectRatio && (
                      <span className="px-2 py-0.5 rounded-md bg-zyrion-panel border border-zyrion-border">
                        Ratio: {entry.aspectRatio}
                      </span>
                    )}
                    {entry.imageQuality && (
                      <span className="px-2 py-0.5 rounded-md bg-zyrion-panel border border-zyrion-border capitalize">
                        Quality: {entry.imageQuality}
                      </span>
                    )}
                    {entry.negativePrompt && (
                      <span className="px-2 py-0.5 rounded-md bg-zyrion-panel border border-zyrion-border truncate max-w-[240px]">
                        Avoid: {entry.negativePrompt}
                      </span>
                    )}
                  </div>

                  {entry.error && (
                    <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-1.5">
                      {entry.error}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenConversation(entry.conversationId)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-secondary px-2.5 text-xs font-medium text-zyrion-text whitespace-nowrap transition-colors"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-zyrion-secondary shrink-0" />
                      Open Chat
                    </button>

                    <button
                      type="button"
                      onClick={() => onReusePrompt(entry)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary px-2.5 text-xs font-medium text-zyrion-text whitespace-nowrap transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-zyrion-accent shrink-0" />
                      Load in Composer
                    </button>

                    {isFailed && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onRetryEntry(entry)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-red-500/15 border border-red-500/35 hover:bg-red-500/25 px-2.5 text-xs font-medium text-red-200 whitespace-nowrap disabled:opacity-40"
                      >
                        <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                        Retry
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry)}
                      className="inline-flex h-8 items-center gap-1 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-red-500/50 px-2.5 text-xs font-medium text-zyrion-muted hover:text-red-300 sm:ml-auto whitespace-nowrap transition-colors"
                      title="Remove from history"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
