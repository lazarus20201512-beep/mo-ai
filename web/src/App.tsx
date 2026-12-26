import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, streamAsk, toBase64, type ChatSummary, type ModelInfo } from "./api";
import { Wordmark } from "./components/Logo";
import { MessageItem, type Message } from "./components/MessageItem";
import { Sidebar } from "./components/Sidebar";
import { Composer } from "./components/Composer";
import { EmptyState } from "./components/EmptyState";
import { StatusPage } from "./components/StatusPage";
import { InstallButton } from "./components/InstallButton";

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
  if (window.location.pathname === "/status") return <StatusPage />;
  return <ChatApp />;
}

function ChatApp() {
  const sessionId = useSession();
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [model, setModel] = useState("flash-lite");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebar, setSidebar] = useState(false);
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const refreshChats = useCallback(async () => {
    try {
      setChats((await api.conversations()).conversations);
    } catch {
      /* the list keeps its last state */
    }
  }, []);

  useEffect(() => {
    void refreshChats();
    api.models().then((data) => setModels(data.models)).catch(() => setModels([]));
  }, [refreshChats]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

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

  async function stream(text: string) {
    if (busy) return;
    setError(null);
    setMessages((all) => [...all, { id: crypto.randomUUID(), role: "user", text, at: Date.now() }]);
    setBusy(true);
    const id = await ensureChat();
    const answerId = crypto.randomUUID();
    setMessages((all) => [...all, { id: answerId, role: "assistant", text: "", at: Date.now() }]);
    try {
      await streamAsk(
        { message: text, lang, conversationId: id ?? undefined, model },
        (delta) => {
          setMessages((all) => all.map((item) => (item.id === answerId ? { ...item, text: item.text + delta } : item)));
        },
        (sources) => {
          setMessages((all) => all.map((item) => (item.id === answerId ? { ...item, sources } : item)));
        },
      );
      void refreshChats();
    } catch {
      setMessages((all) => all.filter((item) => item.id !== answerId));
      setError(lang === "ar" ? "مش قادر أوصل للسيرفر دلوقتي." : "I cannot reach the server right now.");
    } finally {
      setBusy(false);
    }
  }

  /** Photos and voice go through the plain endpoint, which handles attachments. */
  async function sendAttachment(kind: "image" | "voice", blob: Blob, note: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const id = await ensureChat();
    const base64 = await toBase64(blob);
    setMessages((all) => [...all, { id: crypto.randomUUID(), role: "user", text: note, at: Date.now() }]);
    try {
      const reply = await api.ask({
        message: note,
        sessionId,
        lang,
        conversationId: id ?? undefined,
        model,
        ...(kind === "image" ? { imageBase64: base64 } : { voiceBase64: base64 }),
      });
      setMessages((all) => [
        ...all,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: reply.text || "",
          images: reply.images?.map((image) => image.base64),
          sources: reply.sources,
          at: Date.now(),
        },
      ]);
      void refreshChats();
    } catch {
      setError(lang === "ar" ? "مش قادر أقرا الملف ده." : "I could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  /** Text files are chunked for retrieval; a PDF is handed to the model whole. */
  async function handleDocument(file: File) {
    const id = await ensureChat();
    if (!id) return;
    const isText = /\.(txt|md|csv)$/i.test(file.name) || file.type.startsWith("text/");
    if (isText) {
      const text = await file.text();
      try {
        const data = await api.addDocument({ conversationId: id, name: file.name, text });
        setMessages((all) => [
          ...all,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: `تمت إضافة الملف «${file.name}» — ${data.chunks} مقطع محفوظ للبحث. اسألني عنه.`,
            at: Date.now(),
          },
        ]);
      } catch {
        setError(lang === "ar" ? "مش قادر أضيف الملف ده." : "I could not add that file.");
      }
      return;
    }
    const base64 = await toBase64(file);
    setBusy(true);
    setMessages((all) => [...all, { id: crypto.randomUUID(), role: "user", text: `📄 ${file.name}`, at: Date.now() }]);
    try {
      const reply = await api.ask({
        message: `اقرا الملف ده (${file.name}) وقولي أهم اللي فيه`,
        sessionId,
        lang,
        conversationId: id,
        model,
        documentBase64: base64,
        documentName: file.name,
      });
      setMessages((all) => [
        ...all,
        { id: crypto.randomUUID(), role: "assistant", text: reply.text || "", sources: reply.sources, at: Date.now() },
      ]);
    } catch {
      setError(lang === "ar" ? "مش قادر أقرا الملف ده." : "I could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  async function regenerate() {
    if (!chatId || busy) return;
    setBusy(true);
    try {
      const reply = await api.regenerate({ conversationId: chatId, lang, model });
      setMessages((all) => {
        const trimmed = [...all];
        while (trimmed.length > 0 && trimmed[trimmed.length - 1].role === "assistant") trimmed.pop();
        return [...trimmed, { id: crypto.randomUUID(), role: "assistant", text: reply.text || "", at: Date.now() }];
      });
    } catch {
      setError(lang === "ar" ? "مش قادر أعيد التوليد دلوقتي." : "I cannot regenerate right now.");
    } finally {
      setBusy(false);
    }
  }

  async function openChat(id: string) {
    setChatId(id);
    setSidebar(false);
    try {
      const data = await api.messages(id);
      setMessages(data.messages.map((entry) => ({ id: crypto.randomUUID(), role: entry.role, text: entry.content, at: entry.at })));
      const found = chats.find((chat) => chat.id === id);
      if (found) setModel(found.model);
    } catch {
      setError(lang === "ar" ? "مش قادر أفتح المحادثة." : "I cannot open that conversation.");
    }
  }

  function newChat() {
    setChatId(null);
    setMessages([]);
    setSidebar(false);
  }

  return (
    <div className="flex h-full flex-col bg-transparent">
      <header className="flex items-center justify-between gap-2 border-b border-line bg-base/70 px-3 py-2.5 backdrop-blur sm:px-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebar(true)}
            className="grid h-9 w-9 place-items-center rounded-xl border border-line text-dim transition hover:text-ink md:hidden"
            aria-label="المحادثات"
          >
            ☰
          </button>
          <Wordmark />
        </div>
        <div className="flex items-center gap-1.5">
          <InstallButton />
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="rounded-xl border border-line px-2.5 py-1.5 text-[11px] text-dim transition hover:text-ink"
          >
            {lang === "ar" ? "EN" : "ع"}
          </button>
          <button
            onClick={newChat}
            className="rounded-xl border border-line px-2.5 py-1.5 text-[11px] text-dim transition hover:text-ink md:hidden"
          >
            جديد
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          chats={chats}
          activeId={chatId}
          open={sidebar}
          onClose={() => setSidebar(false)}
          onOpen={(id) => void openChat(id)}
          onNew={newChat}
          onDelete={async (id) => {
            await api.remove(id).catch(() => undefined);
            if (chatId === id) newChat();
            void refreshChats();
          }}
        />

        <main ref={scroller} className="scroll-thin flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <EmptyState onPick={(text) => void stream(text)} onTemplate={(prompt) => setDraft(prompt)} />
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-4 px-3 py-5 sm:px-6">
              {messages.map((message, index) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  isLast={index === messages.length - 1}
                  busy={busy}
                  onRegenerate={() => void regenerate()}
                  onCopy={(text) => void navigator.clipboard.writeText(text).catch(() => undefined)}
                />
              ))}
              {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">{error}</div>}
            </div>
          )}
        </main>
      </div>

      <Composer
        draft={draft}
        onDraftConsumed={() => setDraft("")}
        models={models}
        model={model}
        onModel={(id) => {
          setModel(id);
          if (chatId) void api.setModel(chatId, id).catch(() => undefined);
        }}
        busy={busy}
        onSend={(text) => void stream(text)}
        onAttach={(file) => void sendAttachment("image", file, "وصف الصورة دي")}
        onDocument={(file) => void handleDocument(file)}
        onVoice={(blob) => void sendAttachment("voice", blob, "اسمع الرسالة دي ورد")}
      />
    </div>
  );
}
