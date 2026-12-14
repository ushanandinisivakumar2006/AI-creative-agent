import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArchiveRestore,
  Menu,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { ComingSoonModal } from "./components/ComingSoonModal";
import { ConfigModal } from "./components/ConfigModal";
import { GenerationHistoryView } from "./components/GenerationHistoryView";
import { ImageLightbox } from "./components/ImageLightbox";
import { LibraryView } from "./components/LibraryView";
import { PromptComposer } from "./components/PromptComposer";
import { Realistic3DOrb } from "./components/Realistic3DOrb";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { WelcomeScreen } from "./components/WelcomeScreen";
import {
  answerAgentPrompt,
  cancelAgentTask,
  checkFalConnection,
  deleteLocalAssetIfOwned,
  enhancePromptApi,
  fetchAvailableModels,
  fetchHealth,
  retrieveAgentTask,
  streamAgentChat,
  StudioApiError,
  uploadImageFile,
  type FalConnectionCheckResponse,
  type FalConnectionStatus,
  type HealthResponse,
} from "./services/api";
import {
  clearAllLocalData,
  extractGenerationHistory,
  extractLibraryItems,
  loadConversations,
  loadProjects,
  loadStudioConfig,
  saveConversations,
  saveProjects,
  saveStudioConfig,
} from "./services/storage";
import {
  applyThemeToDocument,
  DEFAULT_THEME,
  loadStoredTheme,
  saveStoredTheme,
  THEME_PRESETS,
  type StoredTheme,
  type ThemeColors,
} from "./services/theme";
import type {
  ActiveView,
  AgentAnswerPayload,
  AgentModelOption,
  ChatMessage,
  Conversation,
  CreativeMode,
  GenerationHistoryEntry,
  ImageModelOption,
  LibraryItem,
  ProjectWorkspace,
  SerializedAgentSnapshot,
  StudioConfig,
  UploadedAttachment,
} from "./types/studio";

type SoonFeature = {
  title: string;
  description: string;
  roadmapItems: string[];
};

const SOON_FEATURES: Record<"presentation" | "dev" | "upgrade", SoonFeature> = {
  presentation: {
    title: "Presentation Studio",
    description:
      "Turn creative briefs and generated visuals into structured multi-slide decks automatically.",
    roadmapItems: [
      "Outline-to-slide narrative generator",
      "Auto-generated hero imagery per slide",
      "Export to PPTX & PDF slide decks",
    ],
  },
  dev: {
    title: "Dev Assistant",
    description:
      "Generate clean, production-ready frontend components, creative shaders, and API integrations.",
    roadmapItems: [
      "UI component scaffolding from visual mockups",
      "Interactive code preview sandbox",
      "Exportable React & Tailwind templates",
    ],
  },
  upgrade: {
    title: "LUNOVA Pro Studio",
    description:
      "Version 1 runs locally in your browser with your own fal.ai API key. Version 2 introduces cloud workspaces and multi-modal studios.",
    roadmapItems: [
      "AI Video, Audio & 3D Generation Studios",
      "Cloud-synced conversations & asset library",
      "Team collaboration & saved creative skills",
    ],
  },
};

export function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>("chat");

  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectWorkspace[]>(() => loadProjects());
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [config, setConfig] = useState<StudioConfig>(() => loadStudioConfig());
  const [theme, setTheme] = useState<StoredTheme>(() => loadStoredTheme());

  const [mode, setMode] = useState<CreativeMode>("general");
  const [promptInput, setPromptInput] = useState("");
  const [previousPromptBeforeEnhance, setPreviousPromptBeforeEnhance] = useState<string | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeResponseId, setActiveResponseId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const submittingLockRef = useRef(false);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [falStatus, setFalStatus] = useState<FalConnectionStatus>("checking");
  const [falStatusInfo, setFalStatusInfo] = useState<FalConnectionCheckResponse | null>(null);
  const [agentModels, setAgentModels] = useState<AgentModelOption[]>([]);
  const [imageModels, setImageModels] = useState<ImageModelOption[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsDefaultTab, setSettingsDefaultTab] = useState<"appearance" | "system">("appearance");
  const [soonFeature, setSoonFeature] = useState<SoonFeature | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; prompt: string } | null>(null);

  // Persist LocalStorage state
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveStudioConfig(config);
  }, [config]);

  useEffect(() => {
    applyThemeToDocument(theme);
    saveStoredTheme(theme);
  }, [theme]);

  const handleSelectPresetTheme = useCallback((presetId: string) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTheme({
      presetId: preset.id,
      colors: { ...preset.colors },
    });
  }, []);

  const handleChangeThemeColor = useCallback(
    (key: keyof ThemeColors, value: string) => {
      setTheme((prev) => ({
        presetId: "custom",
        colors: {
          ...prev.colors,
          [key]: value,
        },
      }));
    },
    []
  );

  const handleResetTheme = useCallback(() => {
    setTheme({
      presetId: DEFAULT_THEME.presetId,
      colors: { ...DEFAULT_THEME.colors },
    });
  }, []);

  const loadBackendStatusAndModels = useCallback(async () => {
    setFalStatus("checking");
    setModelsLoading(true);
    setModelsError(null);
    setFallbackNotice(null);
    try {
      const [h, falCheck] = await Promise.all([
        fetchHealth(),
        checkFalConnection(),
      ]);
      setHealth(h);
      setFalStatusInfo(falCheck);
      setFalStatus(falCheck.status);

      const models = await fetchAvailableModels();
      setAgentModels(models.agentModels);
      setImageModels(models.imageModels);
      if (models.source === "free-fallback" && models.fallbackReason) {
        setFallbackNotice(models.fallbackReason);
      }
    } catch (err) {
      const msg =
        err instanceof StudioApiError || err instanceof Error
          ? err.message
          : "Unable to connect to LUNOVA backend.";
      setFalStatus("access_denied");
      setFalStatusInfo({
        status: "access_denied",
        endpoint: "https://fal.ai/api/agent-v2/sdk/models",
        httpStatus: err instanceof StudioApiError ? err.status : 503,
        message: msg,
        checkedAt: new Date().toISOString(),
      });
      setModelsError(msg);
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBackendStatusAndModels();
  }, [loadBackendStatusAndModels]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const libraryItems = useMemo(
    () => extractLibraryItems(conversations),
    [conversations]
  );

  const historyEntries = useMemo(
    () => extractGenerationHistory(conversations),
    [conversations]
  );

  // Recover incomplete agent response when opening a conversation
  useEffect(() => {
    if (!activeConversation) return;
    const lastMsg = activeConversation.messages[activeConversation.messages.length - 1];
    if (
      lastMsg?.role === "assistant" &&
      lastMsg.responseId &&
      (lastMsg.status === "queued" || lastMsg.status === "in_progress") &&
      !isSubmitting
    ) {
      retrieveAgentTask(lastMsg.responseId)
        .then((snap) => {
          setConversations((prev) =>
            prev.map((c) =>
              c.id !== activeConversation.id
                ? c
                : {
                    ...c,
                    falConversationId: snap.conversationId || c.falConversationId,
                    messages: c.messages.map((m) =>
                      m.id !== lastMsg.id
                        ? m
                        : {
                            ...m,
                            content: snap.outputText || m.content,
                            status: snap.status,
                            phase: snap.phase,
                            operations: snap.operations,
                            artifacts: snap.artifacts,
                            pendingInputs: snap.pendingInputs,
                            activities: snap.activities,
                            error: snap.error?.message ?? null,
                          }
                    ),
                  }
            )
          );
        })
        .catch(() => {
          // Non-fatal recovery failure
        });
    }
  }, [activeConversation, isSubmitting]);

  const updateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveConversationId(null);
    setActiveView("chat");
    setMode("general");
    setAttachments([]);
    setUploadError(null);
    setTimeout(() => composerRef.current?.focus(), 50);
  }, []);

  const handleCreateProject = useCallback((name: string) => {
    const newProject: ProjectWorkspace = {
      id: crypto.randomUUID(),
      name,
      createdAt: new Date().toISOString(),
    };
    setProjects((prev) => [newProject, ...prev]);
    setSelectedProjectId(newProject.id);
    setActiveConversationId(null);
    setActiveView("chat");
  }, []);

  const handleUploadFile = useCallback(async (file: File) => {
    setUploadError(null);
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!allowed.includes(file.type.toLowerCase())) {
      setUploadError("Unsupported file format. Please upload PNG, JPG, WEBP, or GIF.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File exceeds 10 MB limit.");
      return;
    }

    setIsUploading(true);
    const localPreviewUrl = URL.createObjectURL(file);
    try {
      const uploaded = await uploadImageFile(file);
      setAttachments((prev) => [
        ...prev,
        { ...uploaded, previewUrl: localPreviewUrl },
      ]);
    } catch (err) {
      URL.revokeObjectURL(localPreviewUrl);
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload reference image."
      );
    } finally {
      setIsUploading(false);
    }
  }, []);

  const handleRemoveAttachment = useCallback((id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const applySnapshotToMessage = useCallback(
    (localConvId: string, assistantMsgId: string, snap: SerializedAgentSnapshot) => {
      setActiveResponseId(snap.responseId);
      const failedOp = (snap.operations ?? []).find((op) => op.status === "failed");
      const effectiveError = snap.error?.message ?? failedOp?.error?.message ?? null;
      const hasImages = (snap.artifacts ?? []).some((art) =>
        (art.files ?? []).some((f) => Boolean(f.url))
      );
      const effectiveStatus =
        snap.status === "failed" || (!hasImages && failedOp && snap.phase === "finished")
          ? "failed"
          : snap.status;

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== localConvId) return c;
          return {
            ...c,
            falConversationId: snap.conversationId || c.falConversationId,
            updatedAt: new Date().toISOString(),
            messages: c.messages.map((m) =>
              m.id !== assistantMsgId
                ? m
                : {
                    ...m,
                    responseId: snap.responseId,
                    provider: snap.provider,
                    fallbackReason: snap.fallbackReason,
                    content: snap.outputText,
                    status: effectiveStatus,
                    phase: snap.phase,
                    operations: snap.operations,
                    artifacts: snap.artifacts,
                    pendingInputs: snap.pendingInputs,
                    activities: snap.activities,
                    error: effectiveError,
                  }
            ),
          };
        })
      );
    },
    []
  );

  const sendPrompt = useCallback(
    async (
      rawPrompt: string,
      options?: {
        overrideAttachments?: UploadedAttachment[];
        overrideMode?: CreativeMode;
        forceNewConversation?: boolean;
        retryTarget?: {
          conversationId: string;
          assistantMsgId: string;
          overrideConfig?: Partial<StudioConfig>;
        };
      }
    ) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed || submittingLockRef.current || isSubmitting || isUploading) return;

      // Synchronous lock prevents duplicate submissions from rapid double-clicks / double Enter
      submittingLockRef.current = true;
      setIsSubmitting(true);

      const usedAttachments = options?.overrideAttachments ?? attachments;
      const usedMode = options?.overrideMode ?? mode;
      const effectiveConfig = options?.retryTarget?.overrideConfig
        ? { ...config, ...options.retryTarget.overrideConfig }
        : config;

      if (!health) {
        void loadBackendStatusAndModels();
      }

      let targetConvId = options?.retryTarget
        ? options.retryTarget.conversationId
        : options?.forceNewConversation
        ? null
        : activeConversationId;
      let existingFalConvId =
        targetConvId
          ? conversations.find((c) => c.id === targetConvId)?.falConversationId
          : undefined;

      const nowIso = new Date().toISOString();
      let assistantMsgId = options?.retryTarget?.assistantMsgId ?? crypto.randomUUID();

      if (options?.retryTarget) {
        const retryConvId = options.retryTarget.conversationId;
        const retryMsgId = options.retryTarget.assistantMsgId;
        setConversations((prev) =>
          prev.map((c) =>
            c.id !== retryConvId
              ? c
              : {
                  ...c,
                  archived: false,
                  updatedAt: nowIso,
                  messages: c.messages.map((m) =>
                    m.id !== retryMsgId
                      ? m
                      : {
                          ...m,
                          content: "",
                          createdAt: nowIso,
                          status: "in_progress",
                          phase: "running",
                          promptUsed: trimmed,
                          operations: [],
                          artifacts: [],
                          pendingInputs: [],
                          activities: [],
                          error: null,
                        }
                  ),
                }
          )
        );
      } else if (!targetConvId) {
        const userMsgId = crypto.randomUUID();
        const userMsg: ChatMessage = {
          id: userMsgId,
          role: "user",
          content: trimmed,
          createdAt: nowIso,
          attachments: usedAttachments.length > 0 ? [...usedAttachments] : undefined,
        };

        const assistantPlaceholder: ChatMessage = {
          id: assistantMsgId,
          role: "assistant",
          content: "",
          createdAt: nowIso,
          status: "in_progress",
          phase: "running",
          promptUsed: trimmed,
          style: effectiveConfig.style,
          aspectRatio: effectiveConfig.aspectRatio,
          imageQuality: effectiveConfig.imageQuality,
          negativePrompt: effectiveConfig.negativePrompt,
          hasReferenceImage: usedAttachments.length > 0,
        };

        const newConvId = crypto.randomUUID();
        const title =
          trimmed.length > 48 ? `${trimmed.slice(0, 48).trim()}...` : trimmed;
        const newConv: Conversation = {
          id: newConvId,
          title,
          projectId: selectedProjectId ?? undefined,
          mode: usedMode,
          archived: false,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [userMsg, assistantPlaceholder],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newConvId);
        targetConvId = newConvId;
      } else {
        const userMsgId = crypto.randomUUID();
        const userMsg: ChatMessage = {
          id: userMsgId,
          role: "user",
          content: trimmed,
          createdAt: nowIso,
          attachments: usedAttachments.length > 0 ? [...usedAttachments] : undefined,
        };

        const assistantPlaceholder: ChatMessage = {
          id: assistantMsgId,
          role: "assistant",
          content: "",
          createdAt: nowIso,
          status: "in_progress",
          phase: "running",
          promptUsed: trimmed,
          style: effectiveConfig.style,
          aspectRatio: effectiveConfig.aspectRatio,
          imageQuality: effectiveConfig.imageQuality,
          negativePrompt: effectiveConfig.negativePrompt,
          hasReferenceImage: usedAttachments.length > 0,
        };

        setConversations((prev) =>
          prev.map((c) =>
            c.id !== targetConvId
              ? c
              : {
                  ...c,
                  archived: false,
                  updatedAt: nowIso,
                  messages: [...c.messages, userMsg, assistantPlaceholder],
                }
          )
        );
      }

      if (activeView !== "chat" && activeView !== "image-studio") {
        setActiveView("chat");
      }

      // Clear input & attachments immediately after submission begins
      if (!options?.overrideAttachments && !options?.retryTarget) {
        setPromptInput("");
        setPreviousPromptBeforeEnhance(null);
        setEnhanceError(null);
        setAttachments([]);
      }
      setActiveResponseId(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        await streamAgentChat({
          message: trimmed,
          conversationId: existingFalConvId,
          agentModel: effectiveConfig.agentModel || undefined,
          imageModel: effectiveConfig.imageModel || undefined,
          mode: usedMode,
          aspectRatio: effectiveConfig.aspectRatio,
          resolution: effectiveConfig.resolution,
          imageQuality: effectiveConfig.imageQuality,
          style: effectiveConfig.style,
          negativePrompt: effectiveConfig.negativePrompt,
          reviewBeforeGenerating: effectiveConfig.reviewBeforeGenerating,
          attachments: usedAttachments,
          signal: controller.signal,
          onSnapshot: (snap) => {
            applySnapshotToMessage(targetConvId!, assistantMsgId, snap);
          },
        });
      } catch (err) {
        if (controller.signal.aborted) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id !== targetConvId
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id !== assistantMsgId
                        ? m
                        : { ...m, status: "cancelled", phase: "finished" }
                    ),
                  }
            )
          );
        } else {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to communicate with LUNOVA backend.";
          setConversations((prev) =>
            prev.map((c) =>
              c.id !== targetConvId
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id !== assistantMsgId
                        ? m
                        : {
                            ...m,
                            status: "failed",
                            phase: "finished",
                            error: message,
                          }
                    ),
                  }
            )
          );
        }
      } finally {
        submittingLockRef.current = false;
        setIsSubmitting(false);
        setActiveResponseId(null);
        abortControllerRef.current = null;
      }
    },
    [
      activeConversationId,
      activeView,
      applySnapshotToMessage,
      attachments,
      config,
      conversations,
      health,
      isSubmitting,
      isUploading,
      loadBackendStatusAndModels,
      mode,
      selectedProjectId,
    ]
  );

  const handleCancelStream = useCallback(async () => {
    abortControllerRef.current?.abort();
    if (activeResponseId) {
      try {
        await cancelAgentTask(activeResponseId);
      } catch {
        // ignore cancel errors
      }
    }
  }, [activeResponseId]);

  const handleSubmitPendingAnswer = useCallback(
    async (
      responseId: string,
      inputRequestId: string,
      answer: AgentAnswerPayload
    ) => {
      if (!activeConversationId || submittingLockRef.current || isSubmitting) return;
      const targetMsg = activeConversation?.messages.find(
        (m) => m.responseId === responseId
      );
      if (!targetMsg) return;

      submittingLockRef.current = true;
      setIsSubmitting(true);
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        await answerAgentPrompt({
          responseId,
          inputRequestId,
          answer,
          signal: controller.signal,
          onSnapshot: (snap) => {
            applySnapshotToMessage(activeConversationId, targetMsg.id, snap);
          },
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to submit answer.";
        setConversations((prev) =>
          prev.map((c) =>
            c.id !== activeConversationId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id !== targetMsg.id
                      ? m
                      : { ...m, status: "failed", error: message }
                  ),
                }
          )
        );
      } finally {
        submittingLockRef.current = false;
        setIsSubmitting(false);
        abortControllerRef.current = null;
      }
    },
    [activeConversation, activeConversationId, applySnapshotToMessage, isSubmitting]
  );

  const handleRegenerate = useCallback(
    (prompt: string) => {
      sendPrompt(`Regenerate this image with fresh visual composition: ${prompt}`, {
        overrideAttachments: [],
      });
    },
    [sendPrompt]
  );

  const handleCreateVariation = useCallback(
    (prompt: string, imageUrl?: string) => {
      const refAttachments: UploadedAttachment[] = imageUrl
        ? [
            {
              id: crypto.randomUUID(),
              url: imageUrl,
              mimeType: "image/png",
              fileName: "source-variation.png",
              size: 0,
              previewUrl: imageUrl,
            },
          ]
        : [];
      sendPrompt(
        `Create an artistic variation based on this result while keeping its core concept: ${prompt}`,
        { overrideAttachments: refAttachments }
      );
    },
    [sendPrompt]
  );

  const handleRetryMessage = useCallback(
    (failedMsg: ChatMessage, explicitConvId?: string) => {
      const targetConvId = explicitConvId || activeConversationId;
      const targetConv = conversations.find((c) => c.id === targetConvId);
      if (!targetConv || !targetConvId) {
        if (failedMsg.promptUsed) {
          sendPrompt(failedMsg.promptUsed, { overrideAttachments: [] });
        }
        return;
      }

      const msgIndex = targetConv.messages.findIndex((m) => m.id === failedMsg.id);
      const precedingUserMsg =
        msgIndex > 0
          ? [...targetConv.messages.slice(0, msgIndex)]
              .reverse()
              .find((m) => m.role === "user")
          : undefined;

      const promptToRetry = (failedMsg.promptUsed || precedingUserMsg?.content || "").trim();
      if (!promptToRetry) return;

      sendPrompt(promptToRetry, {
        overrideAttachments: precedingUserMsg?.attachments ?? [],
        overrideMode: targetConv.mode,
        retryTarget: {
          conversationId: targetConvId,
          assistantMsgId: failedMsg.id,
          overrideConfig: {
            ...(failedMsg.style ? { style: failedMsg.style } : {}),
            ...(failedMsg.aspectRatio ? { aspectRatio: failedMsg.aspectRatio } : {}),
            ...(failedMsg.imageQuality ? { imageQuality: failedMsg.imageQuality } : {}),
            ...(failedMsg.negativePrompt !== undefined
              ? { negativePrompt: failedMsg.negativePrompt }
              : {}),
          },
        },
      });
    },
    [activeConversationId, conversations, sendPrompt]
  );

  const handleExportConversation = useCallback(() => {
    if (!activeConversation) return;
    const payload = {
      title: activeConversation.title,
      exportedAt: new Date().toISOString(),
      mode: activeConversation.mode,
      messages: activeConversation.messages.map((m) => ({
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
        images: (m.artifacts ?? []).flatMap((a) =>
          (a.files ?? []).map((f) => f.url)
        ),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lunova-${activeConversation.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 30)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [activeConversation]);

  const handleRenameConversation = useCallback((id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c))
    );
  }, []);

  const handleArchiveConversation = useCallback(
    (id: string, archived: boolean) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, archived } : c))
      );
      if (archived && activeConversationId === id) {
        setActiveConversationId(null);
      }
    },
    [activeConversationId]
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
      }
    },
    [activeConversationId]
  );

  const handleClearLocalHistory = useCallback(() => {
    clearAllLocalData();
    setConversations([]);
    setProjects([]);
    setActiveConversationId(null);
    setSelectedProjectId(null);
  }, []);

  const handleEnhancePrompt = useCallback(async () => {
    const trimmed = promptInput.trim();
    if (!trimmed || isEnhancing || isSubmitting) return;
    setEnhanceError(null);
    setIsEnhancing(true);
    setPreviousPromptBeforeEnhance(promptInput);
    try {
      const result = await enhancePromptApi({
        prompt: trimmed,
        style: config.style,
        aspectRatio: config.aspectRatio,
        negativePrompt: config.negativePrompt,
      });
      setPromptInput(result.enhancedPrompt);
      if (result.suggestedNegativePrompt && !config.negativePrompt.trim()) {
        updateConfig({ negativePrompt: result.suggestedNegativePrompt });
      }
    } catch (err) {
      setEnhanceError(
        err instanceof Error ? err.message : "Failed to enhance prompt."
      );
      setPreviousPromptBeforeEnhance(null);
    } finally {
      setIsEnhancing(false);
    }
  }, [
    config.aspectRatio,
    config.negativePrompt,
    config.style,
    isEnhancing,
    isSubmitting,
    promptInput,
    updateConfig,
  ]);

  const handleUndoEnhance = useCallback(() => {
    if (previousPromptBeforeEnhance !== null) {
      setPromptInput(previousPromptBeforeEnhance);
      setPreviousPromptBeforeEnhance(null);
    }
  }, [previousPromptBeforeEnhance]);

  const handleUseAsReference = useCallback(
    (imageUrl: string, label = "reference.png") => {
      const ref: UploadedAttachment = {
        id: crypto.randomUUID(),
        url: imageUrl,
        mimeType: "image/png",
        fileName: label.slice(0, 32) || "reference.png",
        size: 0,
        previewUrl: imageUrl,
      };
      setAttachments([ref]);
      setMode("image");
      if (activeView === "library" || activeView === "history") {
        setActiveView("chat");
      }
      setTimeout(() => composerRef.current?.focus(), 60);
    },
    [activeView]
  );

  const handleDeleteCreation = useCallback(
    async (item: LibraryItem) => {
      await deleteLocalAssetIfOwned(item.url);
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== item.conversationId) return c;
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id !== item.messageId) return m;
              return {
                ...m,
                artifacts: (m.artifacts ?? [])
                  .map((art) =>
                    art.id !== item.artifactId
                      ? art
                      : {
                          ...art,
                          files: (art.files ?? []).filter(
                            (f) => f.url !== item.url
                          ),
                        }
                  )
                  .filter((art) => (art.files ?? []).length > 0),
              };
            }),
          };
        })
      );
    },
    []
  );

  const handleDeleteHistoryEntry = useCallback(
    async (entry: GenerationHistoryEntry) => {
      if (entry.imageUrl) {
        await deleteLocalAssetIfOwned(entry.imageUrl);
      }
      setConversations((prev) =>
        prev
          .map((c) => {
            if (c.id !== entry.conversationId) return c;
            return {
              ...c,
              messages: c.messages.filter((m) => m.id !== entry.messageId),
            };
          })
          .filter((c) => c.messages.length > 0)
      );
    },
    []
  );

  const archivedConversations = useMemo(
    () => conversations.filter((c) => c.archived),
    [conversations]
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zyrion-bg text-zyrion-text relative">
      {/* Subtle Ambient Background Gradient */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-zyrion-primary/10 blur-[140px]" />
      </div>

      {/* Left Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === "image-studio") {
            setMode("image");
            setActiveConversationId(null);
          }
        }}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => {
          setActiveConversationId(id);
          setActiveView("chat");
        }}
        onRenameConversation={handleRenameConversation}
        onArchiveConversation={handleArchiveConversation}
        onDeleteConversation={handleDeleteConversation}
        projects={projects}
        selectedProjectId={selectedProjectId}
        onCreateProject={handleCreateProject}
        onSelectProject={setSelectedProjectId}
        onOpenPresentationSoon={() => setSoonFeature(SOON_FEATURES.presentation)}
        onOpenSettings={() => {
          setSettingsDefaultTab("appearance");
          setSettingsModalOpen(true);
        }}
        onOpenUpgradeSoon={() => setSoonFeature(SOON_FEATURES.upgrade)}
      />

      {/* Main Content Area (starts directly at top without top navigation bar) */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0 h-full overflow-x-hidden">
        {/* Mobile-only Sidebar Drawer Trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex lg:hidden fixed top-3 left-3 z-30 h-9 w-9 items-center justify-center rounded-xl bg-zyrion-card/95 backdrop-blur-md border border-zyrion-border text-zyrion-text shadow-lg"
          aria-label="Open menu"
          title="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Scrollable Workspace */}
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          {activeView === "library" ? (
            <LibraryView
              items={libraryItems}
              onPreviewImage={(url, prompt) => setLightboxImage({ url, prompt })}
              onOpenConversation={(convId) => {
                setActiveConversationId(convId);
                setActiveView("chat");
              }}
              onUseAsReference={(item) =>
                handleUseAsReference(item.url, item.prompt)
              }
              onDeleteItem={handleDeleteCreation}
              onStartNewImage={() => {
                setActiveConversationId(null);
                setActiveView("image-studio");
                setMode("image");
              }}
            />
          ) : activeView === "history" ? (
            <GenerationHistoryView
              entries={historyEntries}
              isBusy={isSubmitting}
              onPreviewImage={(url, prompt) => setLightboxImage({ url, prompt })}
              onOpenConversation={(convId) => {
                setActiveConversationId(convId);
                setActiveView("chat");
              }}
              onReusePrompt={(entry) => {
                setPromptInput(entry.prompt);
                if (entry.style || entry.aspectRatio || entry.imageQuality || entry.negativePrompt !== undefined) {
                  updateConfig({
                    ...(entry.style ? { style: entry.style } : {}),
                    ...(entry.aspectRatio ? { aspectRatio: entry.aspectRatio } : {}),
                    ...(entry.imageQuality ? { imageQuality: entry.imageQuality } : {}),
                    ...(entry.negativePrompt !== undefined
                      ? { negativePrompt: entry.negativePrompt }
                      : {}),
                  });
                }
                setActiveView("chat");
                setTimeout(() => composerRef.current?.focus(), 60);
              }}
              onRetryEntry={(entry) => {
                setActiveConversationId(entry.conversationId);
                setActiveView("chat");
                const targetConv = conversations.find(
                  (c) => c.id === entry.conversationId
                );
                const failedMsg = targetConv?.messages.find(
                  (m) => m.id === entry.messageId
                );
                if (failedMsg) {
                  handleRetryMessage(failedMsg, entry.conversationId);
                } else {
                  sendPrompt(entry.prompt, { overrideAttachments: [] });
                }
              }}
              onDeleteEntry={handleDeleteHistoryEntry}
            />
          ) : activeView === "archived" && !activeConversation ? (
            <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
              <h2 className="text-xl font-semibold text-zyrion-text pl-11 lg:pl-0">
                Archived Conversations
              </h2>
              {archivedConversations.length === 0 ? (
                <div className="rounded-3xl bg-zyrion-panel border border-zyrion-border p-10 text-center text-sm text-zyrion-muted">
                  No archived conversations yet. Hover over any chat in the sidebar to archive it.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {archivedConversations.map((conv) => (
                    <div
                      key={conv.id}
                      className="rounded-2xl bg-zyrion-card border border-zyrion-border p-4 flex items-center justify-between gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveConversationId(conv.id);
                          setActiveView("chat");
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-sm font-medium text-zyrion-text truncate">
                          {conv.title}
                        </div>
                        <div className="text-xs text-zyrion-muted mt-0.5">
                          {conv.messages.length} messages • Updated{" "}
                          {new Date(conv.updatedAt).toLocaleString()}
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleArchiveConversation(conv.id, false)}
                          className="inline-flex items-center gap-1 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-zyrion-primary px-3 py-1.5 text-xs text-zyrion-text"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5 text-zyrion-accent" />
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteConversation(conv.id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-red-500/60 px-3 py-1.5 text-xs text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeConversation ? (
            <ChatWorkspace
              messages={activeConversation.messages}
              isSubmitting={isSubmitting}
              onPreviewImage={(url, prompt) => setLightboxImage({ url, prompt })}
              onRegenerate={handleRegenerate}
              onCreateVariation={handleCreateVariation}
              onUseAsReference={(url, prompt) => handleUseAsReference(url, prompt)}
              onExportConversation={handleExportConversation}
              onRetryMessage={handleRetryMessage}
              onSubmitPendingAnswer={handleSubmitPendingAnswer}
            />
          ) : activeView === "image-studio" ? (
            <div className="min-h-full flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 py-6 text-center">
              <div className="my-auto space-y-5 w-full">
                <div className="flex justify-center">
                  <Realistic3DOrb size="md" interactive />
                </div>
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-zyrion-accent">
                    LUNOVA • AI CREATIVE STUDIO
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-semibold text-zyrion-text">
                    LUNOVA Image Studio
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-zyrion-muted max-w-lg mx-auto">
                    Where Imagination Comes to Light. Describe the visual you want to create, or attach a reference image to edit or restyle it.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                  {[
                    "Create a realistic portrait of a woman in cinematic lighting.",
                    "Generate a futuristic city at sunset.",
                    "Create a modern 3D logo for a technology company.",
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => {
                        setMode("image");
                        setPromptInput(sample);
                        setTimeout(() => composerRef.current?.focus(), 40);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-zyrion-card border border-zyrion-border hover:border-zyrion-primary px-3.5 py-1.5 text-xs text-zyrion-muted hover:text-zyrion-text transition-colors"
                      title="Insert prompt into editor"
                    >
                      <Sparkles className="h-3 w-3 text-zyrion-accent shrink-0" />
                      <span>{sample}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <WelcomeScreen
              isBusy={isSubmitting}
              onBrainstorm={() => {
                setMode("brainstorm");
                sendPrompt(
                  "Let's brainstorm creative visual ideas! Ask me a couple of quick questions or propose 3 distinctive creative directions I could explore with imagery.",
                  { overrideMode: "brainstorm" }
                );
              }}
              onMakePlan={() => {
                setMode("plan");
                sendPrompt(
                  "Help me make a structured creative production plan for a visual project before generating final assets. Ask me what I'm building and outline the key steps.",
                  { overrideMode: "plan" }
                );
              }}
              onSelectExamplePrompt={(sample) => {
                setMode("image");
                setPromptInput(sample);
                setTimeout(() => composerRef.current?.focus(), 40);
              }}
              recentCreations={libraryItems.slice(0, 4)}
              onPreviewImage={(url, prompt) => setLightboxImage({ url, prompt })}
              onOpenLibrary={() => setActiveView("library")}
            />
          )}
        </main>

        {/* Persistent Prompt Composer (hidden on Library & History views) */}
        {activeView !== "library" && activeView !== "history" && (
          <PromptComposer
            value={promptInput}
            onChange={(val) => {
              setPromptInput(val);
              if (enhanceError) setEnhanceError(null);
            }}
            onSubmit={() => sendPrompt(promptInput)}
            onCancelStream={handleCancelStream}
            onEnhancePrompt={handleEnhancePrompt}
            onUndoEnhance={handleUndoEnhance}
            canUndoEnhance={previousPromptBeforeEnhance !== null}
            isEnhancing={isEnhancing}
            enhanceError={enhanceError}
            isSubmitting={isSubmitting}
            attachments={attachments}
            isUploading={isUploading}
            uploadError={uploadError}
            onUploadFile={handleUploadFile}
            onRemoveAttachment={handleRemoveAttachment}
            onOpenConfig={() => setConfigModalOpen(true)}
            config={config}
            onUpdateConfig={updateConfig}
            mode={mode}
            onChangeMode={setMode}
            agentModels={agentModels}
            imageModels={imageModels}
            modelsLoading={modelsLoading}
            modelsError={modelsError}
            onRetryModels={loadBackendStatusAndModels}
            falStatus={falStatus}
            falStatusMessage={falStatusInfo?.message ?? null}
            onRecheckFal={loadBackendStatusAndModels}
            onOpenApiSettings={() => {
              setSettingsDefaultTab("system");
              setSettingsModalOpen(true);
            }}
            inputRef={composerRef}
          />
        )}
      </div>

      {/* Modals */}
      <ConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        config={config}
        onUpdateConfig={updateConfig}
        agentModels={agentModels}
        imageModels={imageModels}
        modelsError={modelsError}
      />

      <SettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        defaultTab={settingsDefaultTab}
        health={health}
        falStatus={falStatus}
        falStatusInfo={falStatusInfo}
        modelsError={modelsError}
        fallbackNotice={fallbackNotice}
        onRefreshStatus={loadBackendStatusAndModels}
        onClearLocalHistory={handleClearLocalHistory}
        theme={theme}
        onSelectPresetTheme={handleSelectPresetTheme}
        onChangeThemeColor={handleChangeThemeColor}
        onResetTheme={handleResetTheme}
      />

      <ComingSoonModal
        feature={soonFeature}
        onClose={() => setSoonFeature(null)}
        onTryImageStudio={() => {
          setActiveView("image-studio");
          setMode("image");
          setActiveConversationId(null);
        }}
      />

      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}

export default App;
