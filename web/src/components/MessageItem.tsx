import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Avatar } from "./Avatar";
import { CodeBlock } from "./CodeBlock";

import type { Source } from "../api";

export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  images?: string[];
  sources?: Source[];
  at?: number;
}

function clock(at?: number) {
  if (!at) return "";
  return new Intl.DateTimeFormat("ar-EG", { hour: "2-digit", minute: "2-digit" }).format(at);
}

/** One bubble with avatar, time, and hover actions that all do something. */
export function MessageItem({
  message,
  isLast,
  busy,
  onRegenerate,
  onCopy,
}: {
  message: Message;
  isLast: boolean;
  busy: boolean;
  onRegenerate: () => void;
  onCopy: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const mine = message.role === "user";

  async function copy() {
    onCopy(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  return (
    <div className={`group flex animate-rise gap-2.5 ${mine ? "flex-row-reverse" : ""}`}>
      <Avatar role={message.role} />
      <div className={`flex max-w-[92%] flex-col sm:max-w-[82%] ${mine ? "items-end" : "items-start"}`}>
        <div
          className={`rounded-2xl px-4 py-3 shadow-soft ${
            mine
              ? "rounded-ee-md bg-brandSoft text-ink"
              : "rounded-es-md border border-line bg-layer text-ink"
          }`}
        >
          {message.images?.map((image, index) => (
            <img key={index} src={`data:image/jpeg;base64,${image}`} alt="" className="mb-2 w-full rounded-xl" />
          ))}
          {mine ? (
            <p className="whitespace-pre-wrap text-[15px] leading-7">{message.text}</p>
          ) : message.text ? (
            <div className="md">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ inline, className, children, ...props }: any) {
                    const value = String(children).replace(/\n$/, "");
                    if (inline) return <code {...props}>{children}</code>;
                    const language = /language-(\w+)/.exec(className || "")?.[1];
                    return <CodeBlock code={value} language={language} />;
                  },
                  pre({ children }: any) {
                    return <>{children}</>;
                  },
                  // Links keep their own direction so a URL never flips inside Arabic text.
                  a({ children, ...props }: any) {
                    return (
                      <a {...props} dir="ltr" rel="noreferrer noopener" target="_blank">
                        {children}
                      </a>
                    );
                  },
                  table({ children }: any) {
                    return (
                      <div className="scroll-thin overflow-x-auto">
                        <table>{children}</table>
                      </div>
                    );
                  },
                }}
              >
                {message.text}
              </ReactMarkdown>
            </div>
          ) : (
            <span className="flex gap-1 py-1">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="h-1.5 w-1.5 animate-pulseDot rounded-full bg-dim"
                  style={{ animationDelay: `${dot * 0.15}s` }}
                />
              ))}
            </span>
          )}
        </div>
        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.sources.map((source, index) =>
              source.url ? (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="max-w-[240px] truncate rounded-full border border-line bg-layer px-2.5 py-1 text-[10px] text-dim transition hover:border-brand/50 hover:text-ink"
                >
                  {source.from === "web" ? "🌐" : "📄"} {source.title}
                </a>
              ) : (
                <span
                  key={index}
                  className="max-w-[240px] truncate rounded-full border border-line bg-layer px-2.5 py-1 text-[10px] text-dim"
                >
                  📄 {source.title}
                </span>
              ),
            )}
          </div>
        )}
        <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-faint opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          <span>{clock(message.at)}</span>
          <button onClick={() => void copy()} className="hover:text-ink">
            {copied ? "تم النسخ" : "نسخ"}
          </button>
          {!mine && isLast && (
            <button onClick={onRegenerate} disabled={busy} className="hover:text-ink disabled:opacity-40">
              إعادة توليد
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
