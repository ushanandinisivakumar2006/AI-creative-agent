import React, { useMemo, useState } from "react";
import {
  Download,
  ExternalLink,
  ImagePlus,
  Images,
  Info,
  Maximize2,
  MessageSquare,
  Search,
  Trash2,
} from "lucide-react";
import { downloadImageUrl } from "../services/api";
import type { LibraryItem } from "../types/studio";

interface LibraryViewProps {
  items: LibraryItem[];
  onPreviewImage: (url: string, prompt: string) => void;
  onOpenConversation: (conversationId: string) => void;
  onUseAsReference: (item: LibraryItem) => void;
  onDeleteItem: (item: LibraryItem) => void;
  onStartNewImage: () => void;
}

type ProviderFilter = "all" | "fal-agent-sdk" | "free-fallback";

export const LibraryView: React.FC<LibraryViewProps> = ({
  items,
  onPreviewImage,
  onOpenConversation,
  onUseAsReference,
  onDeleteItem,
  onStartNewImage,
}) => {
  const [filter, setFilter] = useState<ProviderFilter>("all");
  const [query, setQuery] = useState("");

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "fal-agent-sdk" && item.provider !== "fal-agent-sdk") return false;
      if (filter === "free-fallback" && item.provider !== "free-fallback") return false;
      if (q && !item.prompt.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, filter, query]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pl-11 lg:pl-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-zyrion-text flex items-center gap-2.5">
            <Images className="h-6 w-6 text-zyrion-accent" />
            <span>My Creations Gallery</span>
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zyrion-muted">
            Preview, download, reuse for Image-to-Image, or delete your saved creations.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewImage}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl zyrion-btn-primary px-4 text-xs sm:text-sm font-medium hover:brightness-110 transition-all shrink-0"
        >
          Create New Image
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All (${items.length})` },
              {
                id: "fal-agent-sdk",
                label: `fal Agent SDK (${
                  items.filter((i) => i.provider === "fal-agent-sdk").length
                })`,
              },
              {
                id: "free-fallback",
                label: `Free Fallback (${
                  items.filter((i) => i.provider === "free-fallback").length
                })`,
              },
            ] as Array<{ id: ProviderFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                filter === tab.id
                  ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                  : "bg-zyrion-panel border-zyrion-border text-zyrion-muted hover:text-zyrion-text"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zyrion-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter creations by prompt..."
            className="w-full rounded-xl bg-zyrion-card border border-zyrion-border pl-8 pr-3 py-2 text-xs text-zyrion-text placeholder-zyrion-muted/60 focus:border-zyrion-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Local Storage Limitation Notice */}
      <div className="rounded-2xl bg-zyrion-panel border border-zyrion-border px-4 py-3 flex items-start gap-2.5 text-xs text-zyrion-muted">
        <Info className="h-4 w-4 text-zyrion-secondary shrink-0 mt-0.5" />
        <span>
          Creations and conversation history are persisted locally in this browser (LocalStorage) for Version 1 and clearly labeled by source engine.
        </span>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-3xl bg-zyrion-panel border border-zyrion-border p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zyrion-card border border-zyrion-border text-zyrion-accent mb-4">
            <Images className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-zyrion-text">
            {items.length === 0 ? "No creations yet" : "No matching creations"}
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-zyrion-muted max-w-md mx-auto">
            {items.length === 0
              ? "Generate an image in Chat or Image Studio and your creations will automatically appear in this gallery."
              : "Try clearing the search query or selecting a different source filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="group rounded-2xl bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary/60 overflow-hidden flex flex-col transition-all duration-200 hover:shadow-card-hover"
            >
              <div className="relative aspect-square w-full bg-zyrion-bg overflow-hidden">
                <img
                  src={item.url}
                  alt={item.prompt}
                  onClick={() => onPreviewImage(item.url, item.prompt)}
                  className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300 cursor-zoom-in"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                {item.provider && (
                  <span
                    className={`absolute top-2.5 left-2.5 text-[10px] font-medium px-2 py-0.5 rounded-full border backdrop-blur-md ${
                      item.provider === "free-fallback"
                        ? "bg-zyrion-panel/85 text-zyrion-accent border-zyrion-secondary/50"
                        : "bg-zyrion-panel/85 text-emerald-300 border-emerald-500/40"
                    }`}
                  >
                    {item.provider === "free-fallback" ? "Free Fallback" : "fal Agent SDK"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onPreviewImage(item.url, item.prompt)}
                  className="absolute top-2.5 right-2.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex h-8 w-8 items-center justify-center rounded-xl bg-zyrion-bg/80 border border-zyrion-border text-zyrion-text"
                  title="Preview image"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs text-zyrion-text/90 line-clamp-2 leading-relaxed">
                    {item.prompt}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zyrion-muted">
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    {item.style && item.style !== "None" && (
                      <span className="px-1.5 py-0.5 rounded bg-zyrion-panel border border-zyrion-border">
                        {item.style}
                      </span>
                    )}
                    {item.aspectRatio && (
                      <span className="px-1.5 py-0.5 rounded bg-zyrion-panel border border-zyrion-border">
                        {item.aspectRatio}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-zyrion-border/60">
                  <button
                    type="button"
                    onClick={() =>
                      downloadImageUrl(item.url, `lunova-${item.id}.png`)
                    }
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary px-2.5 text-xs font-medium text-zyrion-text whitespace-nowrap transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 text-zyrion-accent shrink-0" />
                    Download
                  </button>

                  <button
                    type="button"
                    onClick={() => onUseAsReference(item)}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-secondary px-2.5 text-xs font-medium text-zyrion-text whitespace-nowrap transition-colors"
                    title="Use this image as reference for Image-to-Image"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-zyrion-secondary shrink-0" />
                    Img2Img
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenConversation(item.conversationId)}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary/50 px-2.5 text-xs font-medium text-zyrion-muted hover:text-zyrion-text whitespace-nowrap transition-colors"
                    title={`Open conversation: ${item.conversationTitle}`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    Open Chat
                  </button>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex h-8 items-center justify-center rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary/50 text-zyrion-muted hover:text-zyrion-text"
                      title="Open image URL"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      className="flex-1 inline-flex h-8 items-center justify-center rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-red-500/50 text-zyrion-muted hover:text-red-300 transition-colors"
                      title="Delete from My Creations"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
