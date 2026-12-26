import { useState } from "react";

/** A code block with its own copy button, so nothing needs selecting by hand. */
export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div dir="ltr" className="my-3 overflow-hidden rounded-xl border border-line bg-[#0a0c11]">
      <div dir="ltr" className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wide text-faint">{language || "code"}</span>
        <button
          onClick={() => void copy()}
          className="rounded-md px-2 py-0.5 text-[11px] text-dim transition hover:bg-layer2 hover:text-ink"
        >
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <pre dir="ltr" className="scroll-thin overflow-x-auto p-3 text-left text-[13px] leading-6">
        <code dir="ltr" className="whitespace-pre font-mono text-[#cfd8ea]">
          {code}
        </code>
      </pre>
    </div>
  );
}
