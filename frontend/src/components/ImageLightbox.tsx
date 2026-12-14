import React from "react";
import { Download, ExternalLink, X } from "lucide-react";
import { downloadImageUrl } from "../services/api";

interface ImageLightboxProps {
  image: { url: string; prompt: string } | null;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ image, onClose }) => {
  if (!image) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 max-w-4xl w-full rounded-3xl bg-zyrion-panel border border-zyrion-border overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zyrion-border/70">
          <p className="text-xs text-zyrion-muted truncate pr-4">{image.prompt}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadImageUrl(image.url, `lunova-preview-${Date.now()}.png`)
              }
              className="inline-flex items-center gap-1.5 rounded-xl zyrion-btn-primary px-3 py-1.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <a
              href={image.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-zyrion-card border border-zyrion-border p-1.5 text-zyrion-muted hover:text-zyrion-text"
              title="Open in new tab"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-zyrion-card border border-zyrion-border p-1.5 text-zyrion-muted hover:text-zyrion-text"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="bg-zyrion-bg flex items-center justify-center p-4 max-h-[80vh]">
          <img
            src={image.url}
            alt={image.prompt}
            className="max-h-[72vh] max-w-full object-contain rounded-xl"
          />
        </div>
      </div>
    </div>
  );
};
