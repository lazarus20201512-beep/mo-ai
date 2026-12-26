import { useEffect, useState } from "react";

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Shows only when the browser says the app can actually be installed. */
export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || !prompt) return null;

  return (
    <button
      onClick={async () => {
        await prompt.prompt();
        const choice = await prompt.userChoice.catch(() => ({ outcome: "dismissed" as const }));
        if (choice.outcome === "accepted") setPrompt(null);
      }}
      className="rounded-xl border border-brand/40 bg-brand/10 px-2.5 py-1.5 text-[11px] text-brand transition hover:bg-brand/20"
      title="ثبّت MO.AI على جهازك"
    >
      ⤓ ثبّت التطبيق
    </button>
  );
}
