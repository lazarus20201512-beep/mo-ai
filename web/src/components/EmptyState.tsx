import { Logo } from "./Logo";

const TEMPLATES = [
  { id: "researcher", label: "باحث", prompt: "أنت باحث دقيق. ابحث في المصادر، اذكر الروابط، وفرّق بين المعلومة المؤكدة والاستنتاج.\n\nسؤالي: " },
  { id: "coder", label: "مبرمج", prompt: "أنت مهندس برمجيات. اكتب كود كامل قابل للتشغيل، مع شرح قصير للأخطاء الشائعة.\n\nطلبي: " },
  { id: "teacher", label: "مدرّس", prompt: "أنت مدرّس صبور. اشرح من الأساس بمثال بسيط ثم تمرين قصير.\n\nالموضوع: " },
  { id: "writer", label: "كاتب", prompt: "أنت كاتب محترف بالعربية الفصحى. اكتب نصًا منظمًا بنبرة واضحة بدون حشو.\n\nالمطلوب: " },
  { id: "analyst", label: "محلل بيانات", prompt: "أنت محلل بيانات. رتّب الأرقام في جدول، اذكر ما تقوله وما لا تقوله البيانات.\n\nالبيانات/السؤال: " },
];

const SUGGESTIONS = [
  { title: "اشرحلي فكرة", body: "اشرح لي كيف يعمل HTTPS ببساطة" },
  { title: "اكتب كود", body: "اكتب لي دالة بايثون تحسب أرقام فيبوناتشي" },
  { title: "دوّر في النت", body: "إيه آخر أخبار الذكاء الاصطناعي النهاردة؟" },
  { title: "صمم صورة", body: "اصنع لي صورة جبل عند الغروب" },
];

/** First screen: the mark, one line of orientation, and four things that actually run. */
export function EmptyState({ onPick, onTemplate }: { onPick: (text: string) => void; onTemplate: (prompt: string) => void }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 pt-10 text-center sm:pt-16">
      <div className="grid h-16 w-16 place-items-center rounded-2xl border border-line bg-layer shadow-glow">
        <Logo size={34} />
      </div>
      <h1 className="mt-5 font-latin text-2xl font-semibold tracking-tight text-ink sm:text-3xl">MO.AI</h1>
      <p className="mt-2 max-w-md text-[13px] leading-6 text-dim">
        اسأل أي حاجة: شرح، كود، صور، ملفات، بحث في النت. كل الردود من موديلات حقيقية على السيرفر.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-1.5">
        {TEMPLATES.map((template) => (
          <button
            key={template.id}
            onClick={() => onTemplate(template.prompt)}
            className="rounded-full border border-line bg-layer px-3 py-1.5 text-[11px] text-dim transition hover:border-brand/50 hover:text-ink"
          >
            {template.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((item) => (
          <button
            key={item.title}
            onClick={() => onPick(item.body)}
            className="rounded-xl border border-line bg-layer p-3 text-start transition hover:border-brand/50 hover:bg-layer2"
          >
            <div className="text-[11px] uppercase tracking-wide text-faint">{item.title}</div>
            <div className="mt-1 text-[13px] leading-6 text-ink">{item.body}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
