import { useMemo, useState } from "react";
import type { ChatSummary } from "../api";
import { Logo } from "./Logo";

function groupOf(updated: number): "today" | "yesterday" | "older" {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (updated >= startToday) return "today";
  if (updated >= startToday - 86400000) return "yesterday";
  return "older";
}

/** Saved conversations, grouped by day, with a search that filters them live. */
export function Sidebar({
  chats,
  activeId,
  open,
  onClose,
  onOpen,
  onNew,
  onDelete,
}: {
  chats: ChatSummary[];
  activeId: string | null;
  open: boolean;
  onClose: () => void;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const filtered = chats.filter((chat) => chat.title.toLowerCase().includes(query.trim().toLowerCase()));
    return {
      today: filtered.filter((chat) => groupOf(chat.updated) === "today"),
      yesterday: filtered.filter((chat) => groupOf(chat.updated) === "yesterday"),
      older: filtered.filter((chat) => groupOf(chat.updated) === "older"),
    };
  }, [chats, query]);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`${
          open ? "translate-x-0" : "translate-x-full md:translate-x-0"
        } fixed inset-y-0 end-0 z-40 flex w-[78%] max-w-xs flex-col border-s border-line bg-layer/95 backdrop-blur transition-transform duration-200 md:static md:w-64 md:bg-layer`}
      >
        <div className="flex items-center justify-between px-3 py-3">
          <button
            onClick={onNew}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2 text-[13px] font-medium text-white transition hover:brightness-110"
          >
            <span className="text-base leading-none">+</span> محادثة جديدة
          </button>
          <button onClick={onClose} className="ms-2 rounded-lg p-2 text-dim md:hidden" aria-label="إغلاق">
            ✕
          </button>
        </div>
        <div className="px-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث في المحادثات…"
            className="w-full rounded-xl border border-line bg-base px-3 py-2 text-[13px] text-ink outline-none placeholder:text-faint focus:border-brand/60"
          />
        </div>
        <div className="scroll-thin mt-2 flex-1 overflow-y-auto px-2 pb-4">
          {(["today", "yesterday", "older"] as const).map((key) => {
            const items = groups[key];
            if (items.length === 0) return null;
            return (
              <div key={key} className="mb-3">
                <div className="px-2 pb-1 text-[10px] uppercase tracking-wider text-faint">
                  {key === "today" ? "اليوم" : key === "yesterday" ? "أمس" : "أقدم"}
                </div>
                {items.map((chat) => (
                  <div
                    key={chat.id}
                    className={`group mb-0.5 flex items-center gap-1 rounded-lg px-2 py-2 text-[13px] transition ${
                      activeId === chat.id ? "bg-layer2 text-ink" : "text-dim hover:bg-layer2/70 hover:text-ink"
                    }`}
                  >
                    <button onClick={() => onOpen(chat.id)} className="flex-1 truncate text-start">
                      {chat.title || "محادثة بدون عنوان"}
                    </button>
                    <button
                      onClick={() => onDelete(chat.id)}
                      className="opacity-0 transition group-hover:opacity-100"
                      aria-label="حذف"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
          {chats.length === 0 && (
            <div className="px-2 py-6 text-center text-[12px] text-faint">مفيش محادثات محفوظة بعد.</div>
          )}
        </div>
        <div className="border-t border-line px-3 py-3">
          <div className="flex items-center gap-2 text-[11px] text-faint">
            <Logo size={16} /> OPEN MIND AI
          </div>
        </div>
      </aside>
    </>
  );
}
