import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api, streamAsk, type ChatSummary, type ModelInfo } from "./api";

type Message = { id: string; role: "user" | "assistant"; text: string; images?: string[] };

const SESSION_KEY = "openmind.session";

function useSession(): string {
  return useMemo(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) return saved;
    const created = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, created);
    return created;
  }, []);
}

export default function App() {
  const sessionId = useSession();
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [model, setModel] = useState("flash-lite");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebar, setSidebar] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const t = useMemo(
    () => ({
      ar: {
        newChat: "محادثة جديدة",
        chats: "المحادثات",
        empty: "اسأل أي حاجة: شرح، كود، صور، ملفات، بحث في النت. كل الردود من موديلات حقيقية على السيرفر.",
        placeholder: "اكتب رسالتك…",
        send: "إرسال",
        thinking: "بيفكر…",
        regenerate: "إعادة توليد",
        model: "الموديل",
        deleteChat: "حذف",
        error: "مش قادر أوصل للسيرفر دلوقتي.",
        noChats: "مفيش محادثات محفوظة بعد.",
      },
      en: {
        newChat: "New chat",
        chats: "Conversations",
        empty: "Ask anything: explanations, code, images, files, web search. Every answer comes from a real model on the server.",
        placeholder: "Type your message…",
        send: "Send",
        thinking: "Thinking…",
        regenerate: "Regenerate",
        model: "Model",
        deleteChat: "Delete",
        error: "I cannot reach the server right now.",
        noChats: "No saved conversations yet.",
      },
    })[lang],
    [lang],
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const refreshChats = useCallback(async () => {
    try {
      const data = await api.conversations();
      setChats(data.conversations);
    } catch {
      /* the sidebar keeps its last state */
    }
  }, []);

  useEffect(() => {
    void refreshChats();
    api.models().then((data) => setModels(data.models)).catch(() => setModels([]));
  }, [refreshChats]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function openChat(id: string) {
    setChatId(id);
    setSidebar(false);
    try {
      const data = await api.messages(id);
      setMessages(
        data.messages.map((entry) => ({ id: crypto.randomUUID(), role: entry.role, text: entry.content })),
      );
      const found = chats.find((chat) => chat.id === id);
      if (found) setModel(found.model);
    } catch {
      setError(t.error);
    }
  }

  async function newChat() {
    setChatId(null);
    setMessages([]);
    setSidebar(false);
  }

  async function ensureChat(): Promise<string | null> {
    if (chatId) return chatId;
    try {
      const data = await api.createConversation(model);
      setChatId(data.conversation.id);
      void refreshChats();
      return data.conversation.id;
    } catch {
      return null;
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setError(null);
    setInput("");
    setMessages((all) => [...all, { id: crypto.randomUUID(), role: "user", text }]);
    setBusy(true);
    const id = await ensureChat();
    const answerId = crypto.randomUUID();
    setMessages((all) => [...all, { id: answerId, role: "assistant", text: "" }]);
    try {
      await streamAsk({ message: text, lang, conversationId: id ?? undefined, model }, (delta) => {
        setMessages((all) => all.map((item) => (item.id === answerId ? { ...item, text: item.text + delta } : item)));
      });
      void refreshChats();
    } catch {
      setMessages((all) => all.filter((item) => item.id !== answerId));
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  async function regenerate() {
    if (!chatId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const reply = await api.regenerate({ conversationId: chatId, lang, model });
      setMessages((all) => {
        const trimmed = [...all];
        while (trimmed.length > 0 && trimmed[trimmed.length - 1].role === "assistant") trimmed.pop();
        return [...trimmed, { id: crypto.randomUUID(), role: "assistant", text: reply.text || "" }];
      });
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  async function changeModel(next: string) {
    setModel(next);
    if (chatId) await api.setModel(chatId, next).catch(() => undefined);
  }

  return (
    <div className="flex h-full flex-col bg-graphite-950">
      <header className="flex items-center justify-between gap-3 border-b border-graphite-700 px-3 py-3 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebar((open) => !open)}
            className="rounded-lg border border-graphite-600 px-2.5 py-1.5 text-xs text-muted hover:text-ink md:hidden"
            aria-label={t.chats}
          >
            ☰
          </button>
          <div>
            <div className="text-base font-semibold tracking-tight sm:text-lg">OPEN MIND AI</div>
            <div className="text-[11px] text-muted">From the developer MUHAMMED ESSAM</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={model}
            onChange={(event) => void changeModel(event.target.value)}
            className="rounded-lg border border-graphite-600 bg-graphite-900 px-2 py-1.5 text-xs text-ink outline-none"
            aria-label={t.model}
          >
            {(models.length > 0 ? models : [{ id: "flash-lite", label: "Gemini Flash-Lite", detail: "" }]).map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="rounded-lg border border-graphite-600 px-2.5 py-1.5 text-xs text-muted hover:text-ink"
          >
            {lang === "ar" ? "English" : "العربية"}
          </button>
          <button
            onClick={() => void newChat()}
            className="rounded-lg border border-graphite-600 px-2.5 py-1.5 text-xs text-muted hover:text-ink"
          >
            {t.newChat}
          </button>
        </div>
      </header>

      <div className="relative flex flex-1 overflow-hidden">
        <aside
          className={`${
            sidebar ? "absolute inset-y-0 z-20 flex w-64 flex-col" : "hidden"
          } border-e border-graphite-700 bg-graphite-900 md:static md:flex md:w-60`}
        >
          <div className="px-3 py-3 text-xs uppercase tracking-wide text-muted">{t.chats}</div>
          <div className="scroll-thin flex-1 overflow-y-auto px-2 pb-3">
            {chats.length === 0 && <div className="px-2 text-xs text-muted">{t.noChats}</div>}
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`group mb-1 flex items-center gap-1 rounded-lg px-2 py-2 text-sm ${
                  chatId === chat.id ? "bg-graphite-700 text-ink" : "text-muted hover:bg-graphite-800"
                }`}
              >
                <button onClick={() => void openChat(chat.id)} className="flex-1 truncate text-start">
                  {chat.title || "—"}
                </button>
                <button
                  onClick={async () => {
                    await api.remove(chat.id).catch(() => undefined);
                    if (chatId === chat.id) void newChat();
                    void refreshChats();
                  }}
                  className="opacity-0 transition group-hover:opacity-100"
                  aria-label={t.deleteChat}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </aside>

        <main ref={scroller} className="scroll-thin flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-3">
            {messages.length === 0 && (
              <div className="mt-16 text-center">
                <div className="text-2xl font-semibold">OPEN MIND AI</div>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">{t.empty}</p>
              </div>
            )}
            {messages.map((message, index) => (
              <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-[15px] leading-7 sm:max-w-[85%] ${
                    message.role === "user" ? "bg-accentSoft text-ink" : "bg-graphite-800 text-ink"
                  }`}
                >
                  {message.images?.map((image, imageIndex) => (
                    <img key={imageIndex} src={`data:image/jpeg;base64,${image}`} alt="" className="mb-2 w-full rounded-xl" />
                  ))}
                  {message.role === "assistant" ? (
                    <div className="prose prose-invert max-w-none prose-p:my-2">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown>
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap">{message.text}</span>
                  )}
                  {message.role === "assistant" && index === messages.length - 1 && chatId && (
                    <button
                      onClick={() => void regenerate()}
                      disabled={busy}
                      className="mt-2 rounded-lg border border-graphite-600 px-2 py-1 text-[11px] text-muted hover:text-ink disabled:opacity-40"
                    >
                      ↻ {t.regenerate}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && <div className="text-xs text-muted">{t.thinking}</div>}
            {error && <div className="text-xs text-red-400">{error}</div>}
          </div>
        </main>
      </div>

      <footer className="border-t border-graphite-700 px-3 py-3 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            rows={1}
            placeholder={t.placeholder}
            className="max-h-40 min-h-[44px] flex-1 resize-y rounded-xl border border-graphite-600 bg-graphite-900 px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
          <button
            onClick={() => void send()}
            disabled={busy || !input.trim()}
            className="h-11 rounded-xl bg-accent px-5 text-sm font-medium text-white disabled:opacity-40"
          >
            {t.send}
          </button>
        </div>
      </footer>
    </div>
  );
}
