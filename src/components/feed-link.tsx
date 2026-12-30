"use client";

import { useState } from "react";
import { Check, Copy, Rss } from "lucide-react";

/** Copyable private .ics URL for Google Calendar → "From URL" subscriptions. */
export function FeedLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
      <Rss className="size-4" />
      Tampilkan jadwal ini di Google Calendar: salin tautan, lalu di Google Calendar pilih “Kalender lain → Dari URL”.
      <button type="button" onClick={copy} className="inline-flex min-h-10 items-center gap-1 rounded-md px-3 font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50">
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        {copied ? "Tersalin" : "Salin tautan"}
      </button>
    </div>
  );
}
