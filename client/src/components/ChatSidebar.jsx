import { useState } from "react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { clearUserProfile, loadUserProfile } from "../utils/auth";

function formatShortDate(timestamp) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function ChatSidebar({
  sessions,
  activeSessionId,
  isOpen,
  onCloseMobile,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onTogglePinSession,
  disabled = false,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [user, setUser] = useState(() => loadUserProfile());

  const query = searchQuery.trim().toLowerCase();
  const filteredSessions = query
    ? sessions.filter((s) => {
        if ((s.title || "").toLowerCase().includes(query)) return true;
        return (s.messages || []).some((m) =>
          (m.message || "").toLowerCase().includes(query)
        );
      })
    : sessions;

  function startRename(session) {
    setEditingId(session.id);
    setDraftTitle(session.title || "New Chat");
  }

  function commitRename(sessionId) {
    if (draftTitle.trim()) {
      onRenameSession?.(sessionId, draftTitle.trim());
    }
    setEditingId(null);
  }

  function handleSignOut() {
    clearUserProfile();
    setUser(null);
  }

  return (
    <>
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 h-full flex flex-col border-r border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/85 backdrop-blur-2xl transition-all duration-200 overflow-hidden shrink-0 ${
          isOpen
            ? "w-72 translate-x-0"
            : "w-72 -translate-x-full md:w-0 md:translate-x-0 md:border-r-0"
        }`}
        aria-label="Chat history sidebar"
      >
        <div className="p-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
          <Link to="/" className="hover:opacity-85 transition">
            <BrandLogo size={26} />
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <div className="p-3 space-y-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 hover:opacity-95 text-black font-semibold text-sm disabled:opacity-50 transition shadow-md shadow-cyan-500/20"
          >
            <span aria-hidden="true">+</span>
            <span>New Chat</span>
          </button>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search chats"
            className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none focus:border-cyan-400 transition"
          />
        </div>

        <div className="px-3 pb-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 px-2">
            Recent Chats ({filteredSessions.length})
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
          {filteredSessions.length === 0 ? (
            <p className="text-xs text-zinc-500 px-2 py-4">
              {query ? "No matching chats." : "No saved chats yet."}
            </p>
          ) : (
            filteredSessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const isEditing = editingId === session.id;

              return (
                <div
                  key={session.id}
                  className={`group flex items-center justify-between gap-1.5 rounded-xl px-3 py-2.5 text-sm transition ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-500/15 to-purple-500/10 border border-cyan-500/35 text-zinc-900 dark:text-white font-medium shadow-xs"
                      : "border border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {isEditing ? (
                    <input
                      type="text"
                      autoFocus
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => commitRename(session.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename(session.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-cyan-400 outline-none text-zinc-900 dark:text-white"
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={disabled && !isActive}
                      onClick={() => {
                        onSelectSession(session.id);
                        onCloseMobile();
                      }}
                      className="flex-1 min-w-0 text-left disabled:opacity-50"
                    >
                      <p className="truncate flex items-center gap-1">
                        {session.pinned && (
                          <span className="text-xs" title="Pinned">
                            📌
                          </span>
                        )}
                        <span className="truncate">
                          {session.title || "New Chat"}
                        </span>
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {session.messages.length}{" "}
                        {session.messages.length === 1 ? "msg" : "msgs"} •{" "}
                        {formatShortDate(session.updatedAt)}
                      </p>
                    </button>
                  )}

                  {!isEditing && (
                    <div className="flex items-center gap-0.5 opacity-80 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinSession?.(session.id);
                        }}
                        title={session.pinned ? "Unpin chat" : "Pin chat"}
                        aria-label={session.pinned ? "Unpin chat" : "Pin chat"}
                        className="p-1 rounded-lg text-xs text-zinc-500 hover:text-cyan-500 hover:bg-cyan-500/10 transition"
                      >
                        📌
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(session);
                        }}
                        title="Rename chat"
                        aria-label={`Rename ${session.title || "chat"}`}
                        className="p-1 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 transition"
                      >
                        ✏️
                      </button>

                      <button
                        type="button"
                        disabled={disabled && isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(session.id);
                        }}
                        title="Delete chat"
                        aria-label={`Delete ${session.title || "chat"}`}
                        className="p-1 rounded-lg text-xs text-zinc-500 hover:text-red-500 hover:bg-red-500/10 disabled:opacity-30 transition"
                      >
                        🗑
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>

        {/* Bottom Workspace Profile */}
        <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80">
          {user ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user.name[0]?.toUpperCase() || "A"}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate text-zinc-900 dark:text-white">
                    {user.name}
                  </p>
                  <p className="text-[10px] text-zinc-500 truncate">
                    {user.email || "Local workspace"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-[11px] text-zinc-500 hover:text-red-500 px-1.5 py-1"
                title="Sign out"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/70 hover:border-cyan-400/50 border border-zinc-200/80 dark:border-zinc-800 transition"
            >
              <div>
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Guest Mode
                </p>
                <p className="text-[10px] text-zinc-500">
                  Optional Sign In →
                </p>
              </div>
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 text-cyan-500 text-xs flex items-center justify-center">
                ✦
              </span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}

export default ChatSidebar;
