import { useEffect, useRef, useState } from "react";
import type { ModelInfo } from "../api";

/** The input box: grows with the text, attaches a photo, records a voice note, picks a model. */
export function Composer({
  draft,
  onDraftConsumed,
  models,
  model,
  onModel,
  busy,
  onSend,
  onAttach,
  onDocument,
  onVoice,
}: {
  draft?: string;
  onDraftConsumed?: () => void;
  models: ModelInfo[];
  model: string;
  onModel: (id: string) => void;
  busy: boolean;
  onSend: (text: string) => void;
  onAttach: (file: File) => void;
  onDocument: (file: File) => void;
  onVoice: (blob: Blob) => void;
}) {
  const [value, setValue] = useState("");
  const [recording, setRecording] = useState(false);
  const [pill, setPill] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const doc = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => {
    if (draft) {
      setValue(draft);
      onDraftConsumed?.();
      box.current?.focus();
    }
    // The draft is consumed once, so it never fights the user's typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [value]);

  function submit() {
    const text = value.trim();
    if (!text || busy) return;
    onSend(text);
    setValue("");
  }

  async function toggleVoice() {
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      chunks.current = [];
      media.ondataavailable = (event) => chunks.current.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks.current, { type: media.mimeType || "audio/webm" });
        if (blob.size > 1000) onVoice(blob);
      };
      recorder.current = media;
      media.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  }

  return (
    <div className="border-t border-line bg-base/80 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-line bg-layer shadow-soft focus-within:border-brand/60">
          <textarea
            ref={box}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder="اكتب رسالتك… (Enter يرسل، Shift+Enter سطر جديد)"
            className="max-h-40 w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-7 text-ink outline-none placeholder:text-faint"
          />
          <div className="flex items-center gap-1.5 px-2 pb-2">
            <input
              ref={file}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const chosen = event.target.files?.[0];
                if (chosen) onAttach(chosen);
                event.target.value = "";
              }}
            />
            <input
              ref={doc}
              type="file"
              accept=".pdf,.txt,.md,.csv,application/pdf,text/plain,text/markdown,text/csv"
              className="hidden"
              onChange={(event) => {
                const chosen = event.target.files?.[0];
                if (chosen) onDocument(chosen);
                event.target.value = "";
              }}
            />
            <button
              onClick={() => file.current?.click()}
              className="grid h-9 w-9 place-items-center rounded-xl text-dim transition hover:bg-layer2 hover:text-ink"
              aria-label="إرفاق صورة"
              title="إرفاق صورة"
            >
              📎
            </button>
            <button
              onClick={() => doc.current?.click()}
              className="grid h-9 w-9 place-items-center rounded-xl text-dim transition hover:bg-layer2 hover:text-ink"
              aria-label="إرفاق ملف"
              title="إرفاق PDF أو ملف نصي"
            >
              📄
            </button>
            <button
              onClick={() => void toggleVoice()}
              className={`grid h-9 w-9 place-items-center rounded-xl transition hover:bg-layer2 ${
                recording ? "bg-red-500/20 text-red-300" : "text-dim hover:text-ink"
              }`}
              aria-label="تسجيل صوتي"
              title={recording ? "إيقاف التسجيل" : "تسجيل صوتي"}
            >
              {recording ? "■" : "🎙"}
            </button>

            <div className="relative">
              <button
                onClick={() => setPill((open) => !open)}
                className="flex items-center gap-1.5 rounded-full border border-line bg-base px-3 py-1.5 text-[11px] text-dim transition hover:text-ink"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                {models.find((item) => item.id === model)?.label ?? "الموديل"}
              </button>
              {pill && (
                <div className="absolute bottom-10 start-0 z-20 w-56 overflow-hidden rounded-xl border border-line bg-layer shadow-soft">
                  {(models.length > 0 ? models : [{ id: "flash-lite", label: "Gemini Flash-Lite", detail: "" }]).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        onModel(item.id);
                        setPill(false);
                      }}
                      className={`flex w-full flex-col items-start px-3 py-2 text-start text-[12px] transition hover:bg-layer2 ${
                        model === item.id ? "text-brand" : "text-dim"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] text-faint">{item.detail}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1" />
            <button
              onClick={submit}
              disabled={busy || !value.trim()}
              className="h-9 rounded-xl bg-brand px-4 text-[13px] font-medium text-white transition hover:brightness-110 disabled:opacity-40"
            >
              {busy ? "…" : "إرسال"}
            </button>
          </div>
        </div>
        <div className="pt-2 text-center text-[10px] text-faint">
          كل الردود من موديلات حقيقية. المفاتيح على السيرفر فقط.
        </div>
      </div>
    </div>
  );
}
