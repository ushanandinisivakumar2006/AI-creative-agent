import type {
  Conversation,
  GenerationHistoryEntry,
  LibraryItem,
  ProjectWorkspace,
  StudioConfig,
} from "../types/studio";

const CONVERSATIONS_KEY = "zyrion_conversations_v1";
const PROJECTS_KEY = "zyrion_projects_v1";
const CONFIG_KEY = "zyrion_studio_config_v1";

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  agentModel: "",
  imageModel: "",
  aspectRatio: "1:1",
  resolution: "1080p",
  imageQuality: "high",
  style: "None",
  negativePrompt: "",
  reviewBeforeGenerating: false,
};

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch (err) {
    console.warn("Failed to save conversations to LocalStorage:", err);
  }
}

export function loadProjects(): ProjectWorkspace[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: ProjectWorkspace[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (err) {
    console.warn("Failed to save projects to LocalStorage:", err);
  }
}

export function loadStudioConfig(): StudioConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_STUDIO_CONFIG;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STUDIO_CONFIG, ...parsed };
  } catch {
    return DEFAULT_STUDIO_CONFIG;
  }
}

export function saveStudioConfig(cfg: StudioConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch (err) {
    console.warn("Failed to save studio config to LocalStorage:", err);
  }
}

export function clearAllLocalData(): void {
  localStorage.removeItem(CONVERSATIONS_KEY);
  localStorage.removeItem(PROJECTS_KEY);
  localStorage.removeItem(CONFIG_KEY);
}

/**
 * Derives saved generated image entries from all locally stored conversations.
 */
export function extractLibraryItems(conversations: Conversation[]): LibraryItem[] {
  const items: LibraryItem[] = [];
  const seenUrls = new Set<string>();

  for (const conv of conversations) {
    for (const msg of conv.messages) {
      if (msg.role !== "assistant" || !msg.artifacts) continue;
      for (const artifact of msg.artifacts) {
        if (artifact.media_type !== "image" && artifact.kind !== "media") continue;
        for (const file of artifact.files ?? []) {
          if (!file.url || !file.mime_type.startsWith("image/")) continue;
          if (seenUrls.has(file.url)) continue;
          seenUrls.add(file.url);
          items.push({
            id: `${artifact.id}-${file.role}`,
            url: file.url,
            mimeType: file.mime_type,
            prompt: msg.promptUsed || conv.title || "Generated Image",
            conversationId: conv.id,
            conversationTitle: conv.title,
            messageId: msg.id,
            artifactId: artifact.id,
            provider: msg.provider,
            style: msg.style,
            aspectRatio: msg.aspectRatio,
            imageQuality: msg.imageQuality,
            createdAt: msg.createdAt,
          });
        }
      }
    }
  }

  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Extracts generation history entries (prompts, timestamps, status, provider, errors/thumbnails)
 * from all locally stored conversations.
 */
export function extractGenerationHistory(
  conversations: Conversation[]
): GenerationHistoryEntry[] {
  const entries: GenerationHistoryEntry[] = [];

  for (const conv of conversations) {
    for (const msg of conv.messages) {
      if (msg.role !== "assistant" || !msg.promptUsed) continue;

      let imageUrl: string | undefined;
      for (const artifact of msg.artifacts ?? []) {
        for (const f of artifact.files ?? []) {
          if (f.url && f.mime_type.startsWith("image/")) {
            imageUrl = f.url;
            break;
          }
        }
        if (imageUrl) break;
      }

      const hasFailedOp = (msg.operations ?? []).find((op) => op.status === "failed");
      const status =
        !imageUrl && (msg.status === "failed" || msg.error || hasFailedOp)
          ? "failed"
          : msg.status ?? (imageUrl ? "completed" : "completed");

      entries.push({
        id: msg.id,
        conversationId: conv.id,
        conversationTitle: conv.title,
        messageId: msg.id,
        prompt: msg.promptUsed,
        style: msg.style,
        aspectRatio: msg.aspectRatio,
        imageQuality: msg.imageQuality,
        negativePrompt: msg.negativePrompt,
        hasReferenceImage: msg.hasReferenceImage,
        status,
        provider: msg.provider,
        imageUrl,
        error: msg.error || hasFailedOp?.error?.message || null,
        createdAt: msg.createdAt,
      });
    }
  }

  return entries.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
