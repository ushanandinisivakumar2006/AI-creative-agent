import React, { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  FolderKanban,
  FolderPlus,
  Image as ImageIcon,
  Images,
  MessageSquare,
  Pencil,
  Plus,
  Presentation,
  Settings,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { ActiveView, Conversation, ProjectWorkspace } from "../types/studio";
import { LunovaLogo } from "./LunovaLogo";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onArchiveConversation: (id: string, archived: boolean) => void;
  onDeleteConversation: (id: string) => void;
  projects: ProjectWorkspace[];
  selectedProjectId: string | null;
  onCreateProject: (name: string) => void;
  onSelectProject: (projectId: string | null) => void;
  onOpenPresentationSoon: () => void;
  onOpenSettings: () => void;
  onOpenUpgradeSoon: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeView,
  onSelectView,
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onArchiveConversation,
  onDeleteConversation,
  projects,
  selectedProjectId,
  onCreateProject,
  onSelectProject,
  onOpenPresentationSoon,
  onOpenSettings,
  onOpenUpgradeSoon,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);
  const [projectName, setProjectName] = useState("");

  const visibleConversations = conversations.filter((c) => {
    if (activeView === "archived") return c.archived;
    if (c.archived) return false;
    if (selectedProjectId) return c.projectId === selectedProjectId;
    return true;
  });

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
  };

  const handleCreateProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = projectName.trim();
    if (!trimmed) return;
    onCreateProject(trimmed);
    setProjectName("");
    setCreatingProject(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-zyrion-sidebar border-r border-zyrion-border/80 text-zyrion-text select-none">
      {/* Top Brand & Collapse */}
      <div className="flex h-14 items-center justify-between px-3.5 border-b border-zyrion-border/50 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectProject(null);
            onNewChat();
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left group focus:outline-none min-w-0"
          title="LUNOVA – AI Creative Studio"
        >
          <LunovaLogo size="md" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-[15px] font-bold tracking-[0.2em] uppercase text-zyrion-text">
                  LUNOVA
                </span>
                <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-zyrion-primary/20 text-zyrion-accent border border-zyrion-primary/30 leading-none">
                  V1
                </span>
              </div>
              <div className="text-[9px] font-medium tracking-[0.16em] uppercase text-zyrion-muted truncate mt-1 leading-none">
                AI Creative Studio
              </div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card border border-transparent hover:border-zyrion-border transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="flex lg:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-card"
          aria-label="Close sidebar"
          title="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className={`w-full h-10 flex items-center justify-center gap-2 rounded-xl zyrion-btn-primary px-3 text-sm font-medium hover:brightness-110 active:scale-[0.99] transition-all ${
            collapsed ? "px-0" : ""
          }`}
          title={
            collapsed
              ? "New Chat — start a fresh creative conversation"
              : "Start a new creative conversation"
          }
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && <span>New Chat</span>}
        </button>
      </div>

      {/* Scrollable Navigation & History */}
      <div className="flex-1 overflow-y-auto px-2.5 space-y-6 pb-4">
        {/* Features Section */}
        <div>
          {!collapsed && (
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted/70">
              Features
            </div>
          )}
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectProject(null);
                onSelectView("chat");
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                activeView === "chat" && !selectedProjectId
                  ? "bg-zyrion-card text-zyrion-text border border-zyrion-border shadow-glow-purple/10"
                  : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
              } ${collapsed ? "justify-center px-0" : ""}`}
              title="Chat — active creative workspace & conversations"
            >
              <MessageSquare className="h-4 w-4 shrink-0 text-zyrion-accent" />
              {!collapsed && <span>Chat</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectView("archived");
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                activeView === "archived"
                  ? "bg-zyrion-card text-zyrion-text border border-zyrion-border"
                  : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
              } ${collapsed ? "justify-center px-0" : ""}`}
              title="Archived — view and restore archived conversations"
            >
              <Archive className="h-4 w-4 shrink-0 text-zyrion-muted" />
              {!collapsed && (
                <span className="flex-1 text-left flex items-center justify-between">
                  Archived
                  {conversations.filter((c) => c.archived).length > 0 && (
                    <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-zyrion-card border border-zyrion-border text-zyrion-muted leading-none">
                      {conversations.filter((c) => c.archived).length}
                    </span>
                  )}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectView("history");
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                activeView === "history"
                  ? "bg-zyrion-card text-zyrion-text border border-zyrion-border"
                  : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
              } ${collapsed ? "justify-center px-0" : ""}`}
              title="Generation History — prompts, timestamps & status"
            >
              <Clock className="h-4 w-4 shrink-0 text-zyrion-accent" />
              {!collapsed && <span>Generation History</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectView("library");
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                activeView === "library"
                  ? "bg-zyrion-card text-zyrion-text border border-zyrion-border"
                  : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
              } ${collapsed ? "justify-center px-0" : ""}`}
              title="My Creations — gallery of generated images"
            >
              <Images className="h-4 w-4 shrink-0 text-zyrion-secondary" />
              {!collapsed && <span>My Creations</span>}
            </button>
          </nav>
        </div>

        {/* Workspaces Section */}
        <div className="pt-1 border-t border-zyrion-border/35">
          {!collapsed && (
            <div className="px-3 mb-2 mt-3 text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted/70">
              Workspaces
            </div>
          )}
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  onToggleCollapse();
                }
                setCreatingProject((v) => !v);
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel transition-colors ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="New Project — organize chats into a project workspace"
            >
              <FolderPlus className="h-4 w-4 shrink-0 text-zyrion-accent" />
              {!collapsed && <span>New Project</span>}
            </button>

            {creatingProject && !collapsed && (
              <form onSubmit={handleCreateProjectSubmit} className="px-2 py-1.5 flex items-center gap-1.5">
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Project name..."
                  autoFocus
                  className="flex-1 min-w-0 rounded-lg bg-zyrion-panel border border-zyrion-border px-2.5 py-1.5 text-xs text-zyrion-text placeholder-zyrion-muted/60 focus:border-zyrion-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-zyrion-button p-1.5 text-zyrion-buttonText hover:brightness-110"
                  title="Create project"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                onSelectView("image-studio");
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                activeView === "image-studio"
                  ? "bg-zyrion-card text-zyrion-text border border-zyrion-border"
                  : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
              } ${collapsed ? "justify-center px-0" : ""}`}
              title="Image Studio — dedicated visual generation workspace"
            >
              <ImageIcon className="h-4 w-4 shrink-0 text-zyrion-primary" />
              {!collapsed && <span>Image Studio</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenPresentationSoon();
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel transition-colors ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Presentation Studio — coming in Version 2"
            >
              <Presentation className="h-4 w-4 shrink-0 text-zyrion-secondary" />
              {!collapsed && (
                <span className="flex-1 text-left flex items-center justify-between gap-2">
                  <span className="truncate">Presentation Studio</span>
                  <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-zyrion-card text-zyrion-accent border border-zyrion-border shrink-0">
                    Soon
                  </span>
                </span>
              )}
            </button>
          </nav>

          {/* Recent Projects */}
          {!collapsed && projects.length > 0 && (
            <div className="mt-2.5 space-y-1">
              <div className="px-2.5 text-[10px] font-medium uppercase tracking-wider text-zyrion-muted/50">
                Recent Projects
              </div>
              {projects.slice(0, 5).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    onSelectProject(selectedProjectId === proj.id ? null : proj.id);
                    onSelectView("chat");
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs transition-colors ${
                    selectedProjectId === proj.id
                      ? "bg-zyrion-card text-zyrion-text border border-zyrion-primary/40"
                      : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
                  }`}
                  title={`Filter chats by project: ${proj.name}`}
                >
                  <FolderKanban className="h-3.5 w-3.5 shrink-0 text-zyrion-primary" />
                  <span className="truncate">{proj.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Conversation History List */}
        {!collapsed && (
          <div>
            <div className="px-2.5 mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zyrion-muted/70">
                {activeView === "archived"
                  ? "Archived Chats"
                  : selectedProjectId
                  ? "Project Chats"
                  : "Recent Chats"}
              </span>
              {selectedProjectId && (
                <button
                  type="button"
                  onClick={() => onSelectProject(null)}
                  className="text-[10px] text-zyrion-accent hover:underline"
                  title="Show all conversations"
                >
                  Show all
                </button>
              )}
            </div>

            {visibleConversations.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-zyrion-muted/60">
                {activeView === "archived"
                  ? "No archived conversations yet."
                  : "No saved conversations yet. Start creating!"}
              </div>
            ) : (
              <div className="space-y-1">
                {visibleConversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const isEditing = editingId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      onClick={() => {
                        if (!isEditing) {
                          onSelectConversation(conv.id);
                          onCloseMobile();
                        }
                      }}
                      className={`group flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                        isActive
                          ? "bg-zyrion-card text-zyrion-text border border-zyrion-border"
                          : "text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel"
                      }`}
                      title={conv.title || "Untitled Chat"}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => commitRename(conv.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename(conv.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          autoFocus
                          className="flex-1 min-w-0 rounded bg-zyrion-bg border border-zyrion-primary px-1.5 py-0.5 text-xs text-zyrion-text focus:outline-none"
                        />
                      ) : (
                        <>
                          <span className="flex-1 truncate">{conv.title || "Untitled Chat"}</span>
                          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => startRename(conv, e)}
                              className="p-1 rounded hover:bg-zyrion-border/60 text-zyrion-muted hover:text-zyrion-text"
                              title="Rename"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onArchiveConversation(conv.id, !conv.archived);
                              }}
                              className="p-1 rounded hover:bg-zyrion-border/60 text-zyrion-muted hover:text-zyrion-text"
                              title={conv.archived ? "Unarchive" : "Archive"}
                            >
                              {conv.archived ? (
                                <ArchiveRestore className="h-3 w-3" />
                              ) : (
                                <Archive className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteConversation(conv.id);
                              }}
                              className="p-1 rounded hover:bg-red-500/20 text-zyrion-muted hover:text-red-400"
                              title="Delete"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Upgrade card, Settings, User Profile */}
      <div className="p-3 border-t border-zyrion-border/60 space-y-2">
        {!collapsed && (
          <button
            type="button"
            onClick={() => {
              onOpenUpgradeSoon();
              onCloseMobile();
            }}
            className="w-full text-left rounded-xl p-3 bg-gradient-to-br from-zyrion-card via-zyrion-primary/10 to-zyrion-secondary/15 border border-zyrion-primary/30 hover:border-zyrion-primary/60 transition-all group"
            title="Upgrade to LUNOVA Pro Studio (Version 2 roadmap)"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-zyrion-text">
              <Crown className="h-4 w-4 text-zyrion-accent" />
              <span>Upgrade to Premium</span>
            </div>
            <p className="mt-1 text-[11px] text-zyrion-muted leading-relaxed">
              Unlock Video, Audio, 3D & Team Studios in Version 2.
            </p>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-zyrion-muted hover:text-zyrion-text hover:bg-zyrion-panel transition-colors ${
            collapsed ? "justify-center px-0" : ""
          }`}
          title="Settings — Theme Appearance, API diagnostics & storage"
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Settings</span>}
        </button>

        <div
          className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 bg-zyrion-panel/70 border border-zyrion-border/50 ${
            collapsed ? "justify-center px-0" : ""
          }`}
          title="Creative Explorer — Local Studio Session"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zyrion-primary/20 border border-zyrion-primary/40 text-zyrion-accent">
            <User className="h-3.5 w-3.5" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-zyrion-text truncate">Creative Explorer</div>
              <div className="text-[10px] text-zyrion-muted truncate">Local Studio Session</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-full transition-all duration-300 ${
          collapsed ? "w-[74px]" : "w-[272px]"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
