export interface Source {
  title: string;
  url?: string;
  from: "file" | "web";
}

export interface Reply {
  text: string;
  images: { base64: string; caption?: string }[];
  audio: string[];
  conversationId?: string | null;
  sources?: Source[];
}

export interface ChatSummary {
  id: string;
  title: string;
  model: string;
  updated: number;
}

export interface StoredMessage {
  role: "user" | "assistant";
  content: string;
  at: number;
}

export interface ModelInfo {
  id: string;
  label: string;
  detail: string;
}

/** The browser never holds a provider key: the Worker proxies every model call. */
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

export const api = {
  models: () => call<{ models: ModelInfo[] }>("/api/models"),
  conversations: () => call<{ conversations: ChatSummary[] }>("/api/conversations"),
  createConversation: (model: string) =>
    call<{ conversation: ChatSummary }>("/api/conversations", {
      method: "POST",
      body: JSON.stringify({ title: "", model }),
    }),
  messages: (id: string) => call<{ messages: StoredMessage[] }>(`/api/conversations/${id}`),
  remove: (id: string) => call<{ ok: boolean }>(`/api/conversations/${id}`, { method: "DELETE" }),
  setModel: (id: string, model: string) =>
    call<{ ok: boolean }>(`/api/conversations/${id}/model`, { method: "POST", body: JSON.stringify({ model }) }),
  ask: (input: {
    message: string;
    sessionId: string;
    lang: "ar" | "en";
    conversationId?: string;
    model?: string;
    imageBase64?: string;
    voiceBase64?: string;
    documentBase64?: string;
    documentName?: string;
  }) => call<Reply>("/api/chat", { method: "POST", body: JSON.stringify(input) }),
  addDocument: (input: { conversationId: string; name: string; text: string }) =>
    call<{ chunks: number }>("/api/documents", { method: "POST", body: JSON.stringify(input) }),
  status: () =>
    call<{
      models: { id: string; label: string; state: string }[];
      conversations: number;
      tools: number;
      errors: { at: number; message: string }[];
      video: boolean;
    }>("/api/status"),
  regenerate: (input: { conversationId: string; lang: "ar" | "en"; model?: string }) =>
    call<Reply>("/api/regenerate", { method: "POST", body: JSON.stringify(input) }),
};

/** Streams an answer, calling onDelta for every piece of text. */
export async function streamAsk(
  input: { message: string; lang: "ar" | "en"; conversationId?: string; model?: string },
  onDelta: (text: string) => void,
  onSources?: (sources: Source[]) => void,
): Promise<void> {
  const response = await fetch("/api/stream", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      try {
        const event = JSON.parse(line.slice(6)) as { delta?: string; done?: boolean; sources?: Source[] };
        if (event.delta) onDelta(event.delta);
        if (event.sources && onSources) onSources(event.sources);
      } catch {
        /* a partial line is completed by the next chunk */
      }
    }
  }
}

/** Reads a picked file or a recording into base64, which is what the API takes. */
export function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(blob);
  });
}
