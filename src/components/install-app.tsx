"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "./ui";

/** Chrome's install event (Android and desktop); Safari has none. */
type InstallEvent = Event & { prompt: () => Promise<unknown> };

// The browser fires the event once, possibly before a button is on screen, so it is kept outside React.
let waiting: InstallEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    waiting = e as InstallEvent;
  });
  window.addEventListener("appinstalled", () => (waiting = null));
}

const STANDALONE = "(display-mode: standalone)";
const watchStandalone = (changed: () => void) => {
  const m = window.matchMedia(STANDALONE);
  m.addEventListener("change", changed);
  return () => m.removeEventListener("change", changed);
};

const STEPS = [
  { name: "Android (Chrome)", steps: ["Ketuk menu ⋮ di kanan atas.", "Pilih “Tambahkan ke layar utama” atau “Instal aplikasi”.", "Ketuk Instal atau Tambahkan."] },
  { name: "iPhone (Safari)", steps: ["Ketuk tombol Bagikan (kotak dengan panah ke atas).", "Pilih “Tambah ke Layar Utama”.", "Ketuk Tambah."] },
];

/** Adds the portal to the home screen: the browser's own prompt where there is one, otherwise the steps. */
export function InstallApp({ className }: { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const installed = useSyncExternalStore(watchStandalone, () => window.matchMedia(STANDALONE).matches, () => false);
  if (installed) return null;

  async function install() {
    const event = waiting;
    if (!event) return dialog.current?.showModal();
    waiting = null; // can be used only once
    try {
      await event.prompt();
    } catch {
      dialog.current?.showModal(); // the browser refused, so show the steps instead
    }
  }

  return (
    <>
      <button type="button" onClick={install} className={className}>
        <Smartphone className="size-[18px] shrink-0" aria-hidden /> Tambahkan ke HP
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white text-left text-slate-900 shadow-2xl backdrop:bg-brand-950/50"
      >
        <div className="p-6">
          <h2 id={id} className="text-lg font-bold">Tambahkan ke layar utama HP</h2>
          <p className="mt-2 text-sm text-slate-600">Portal bisa dibuka langsung dari ikon di HP, seperti aplikasi.</p>
          {STEPS.map((s) => (
            <section key={s.name} className="mt-5">
              <h3 className="font-semibold">{s.name}</h3>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-slate-700">
                {s.steps.map((t) => <li key={t}>{t}</li>)}
              </ol>
            </section>
          ))}
          <p className="mt-5 text-sm text-slate-600">Jika menunya tidak ada, buka alamat ini langsung di Chrome atau Safari, bukan dari dalam WhatsApp atau aplikasi lain.</p>
          <Button type="button" className="mt-6 w-full" onClick={() => dialog.current?.close()}>Mengerti</Button>
        </div>
      </dialog>
    </>
  );
}
