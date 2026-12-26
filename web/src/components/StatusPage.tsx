import { useEffect, useState } from "react";
import { api } from "../api";

interface Status {
  models: { id: string; label: string; state: string }[];
  conversations: number;
  tools: number;
  errors: { at: number; message: string }[];
  video: boolean;
}

/** A plain read of what is actually running right now. */
export function StatusPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.status().then(setStatus).catch(() => setError(true));
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <a href="/" className="text-[12px] text-dim hover:text-ink">
        ← رجوع للشات
      </a>
      <h1 className="mt-4 font-latin text-xl font-semibold">MO.AI — الحالة</h1>
      {error && <p className="mt-4 text-[13px] text-red-300">مش قادر أقرا الحالة دلوقتي.</p>}
      {!status && !error && <p className="mt-4 text-[13px] text-dim">بيحمّل…</p>}
      {status && (
        <div className="mt-5 space-y-4">
          <section className="rounded-2xl border border-line bg-layer p-4">
            <h2 className="text-[12px] uppercase tracking-wide text-faint">الموديلات</h2>
            <ul className="mt-2 space-y-1.5">
              {status.models.map((model) => (
                <li key={model.id} className="flex items-center justify-between text-[13px]">
                  <span className="text-ink">{model.label}</span>
                  <span className="rounded-full border border-line px-2 py-0.5 text-[10px] text-dim">{model.state}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-layer p-4">
              <div className="text-[11px] text-faint">المحادثات</div>
              <div className="mt-1 font-latin text-2xl font-semibold">{status.conversations}</div>
            </div>
            <div className="rounded-2xl border border-line bg-layer p-4">
              <div className="text-[11px] text-faint">الأدوات المسجّلة</div>
              <div className="mt-1 font-latin text-2xl font-semibold">{status.tools}</div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-layer p-4">
            <h2 className="text-[12px] uppercase tracking-wide text-faint">آخر ٥ أخطاء</h2>
            {status.errors.length === 0 ? (
              <p className="mt-2 text-[13px] text-dim">مفيش أخطاء مسجّلة.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {status.errors.map((entry, index) => (
                  <li key={index} className="text-[12px] text-dim">
                    <span className="font-mono text-[10px] text-faint">
                      {new Intl.DateTimeFormat("ar-EG", { hour: "2-digit", minute: "2-digit" }).format(entry.at)}
                    </span>{" "}
                    {entry.message}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-layer p-4 text-[12px] text-dim">
            خدمة الفيديو: {status.video ? "متصلة" : "غير مهيّأة"}
          </section>
        </div>
      )}
    </div>
  );
}
