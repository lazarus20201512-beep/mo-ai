import { Logo } from "./Logo";

/** A small round identity chip for either side of the conversation. */
export function Avatar({ role }: { role: "user" | "assistant" }) {
  if (role === "assistant") {
    return (
      <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-layer2">
        <Logo size={18} />
      </div>
    );
  }
  return (
    <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brandSoft text-[12px] font-semibold text-brand">
      ME
    </div>
  );
}
