"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveLanding, type LandingState } from "@/app/actions/landing";
import { FAQ_MAX, LINE_MAX, TEXT_MAX, type Landing } from "@/lib/landing";
import { SubmitButton } from "./forms";
import { Alert, Button, Card, Field, Input, SectionTitle, Textarea } from "./ui";

type TextKey = { [K in keyof Landing]: Landing[K] extends string ? K : never }[keyof Landing];
type ListKey = Exclude<keyof Landing, TextKey>;

/** The whole text lives in state and is sent as one JSON value, so a rejected save never loses what was typed. */
export function LandingForm({ initial }: { initial: Landing }) {
  const [content, setContent] = useState(initial);
  const [state, action] = useActionState<LandingState, FormData>(saveLanding, {});
  const form = useRef<HTMLFormElement>(null);

  // The form is long: bring the first marked field into view.
  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  const input = (path: string, label: string, value: string, onChange: (v: string) => void, long?: boolean, hint?: string) => {
    const error = state.errors?.[path];
    const props = {
      name: path,
      value,
      required: true,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${path}-error` : undefined,
    };
    return (
      <Field key={path} label={label} name={path} hint={hint} error={error} required>
        {long
          ? <Textarea {...props} maxLength={TEXT_MAX} className="field-sizing-content min-h-20" onChange={(e) => onChange(e.target.value)} />
          : <Input {...props} maxLength={LINE_MAX} onChange={(e) => onChange(e.target.value)} />}
      </Field>
    );
  };
  const text = (key: TextKey, label: string, long?: boolean, hint?: string) =>
    input(key, label, content[key], (v) => setContent((c) => ({ ...c, [key]: v })), long, hint);
  const item = (list: ListKey, i: number, key: string, label: string, long?: boolean) =>
    input(`${list}.${i}.${key}`, label, (content[list][i] as Record<string, string>)[key], (v) =>
      setContent((c) => ({ ...c, [list]: c[list].map((x, n) => (n === i ? { ...x, [key]: v } : x)) })), long);

  const setFaqs = (change: (f: Landing["faqs"]) => Landing["faqs"]) => setContent((c) => ({ ...c, faqs: change(c.faqs) }));
  const swap = (i: number, j: number) => setFaqs((f) => f.map((x, n) => (n === i ? f[j] : n === j ? f[i] : x)));

  return (
    <form ref={form} action={action} className="space-y-5">
      <input type="hidden" name="content" value={JSON.stringify(content)} />

      <Card className="space-y-4">
        <SectionTitle title="Bagian atas" description="Yang pertama kali dilihat pengunjung." />
        {text("heroTitle", "Judul utama")}
        {text("heroTagline", "Slogan")}
        {text("heroText", "Kalimat di bawah slogan", true)}
        <div className="grid gap-4 sm:grid-cols-2">
          {text("cardEyebrow", "Kotak emas: tulisan kecil")}
          {text("cardTitle", "Kotak emas: judul")}
        </div>
        {text("heroNote", "Kalimat penutup bagian atas", true)}
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Tentang portal" description="Di sebelah foto gedung." />
        {text("aboutEyebrow", "Tulisan kecil")}
        {text("aboutTitle", "Judul")}
        {text("aboutText", "Isi", true, "Tekan Enter untuk memulai paragraf baru.")}
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Fitur" description="Jumlahnya tetap karena setiap fitur memiliki gambar sendiri." />
        {text("featuresEyebrow", "Tulisan kecil")}
        {text("featuresTitle", "Judul")}
        {content.features.map((_, i) => (
          <fieldset key={i} className={group}>
            <legend className={legend}>Fitur {i + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {item("features", i, "name", "Nama")}
              {item("features", i, "brief", "Keterangan singkat (kotak emas)")}
            </div>
            {item("features", i, "text", "Penjelasan", true)}
          </fieldset>
        ))}
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Layanan" />
        {text("servicesEyebrow", "Tulisan kecil")}
        {text("servicesTitle", "Judul")}
        {content.services.map((_, i) => (
          <fieldset key={i} className={group}>
            <legend className={legend}>Layanan {i + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {item("services", i, "name", "Nama")}
              {item("services", i, "tag", "Keterangan singkat")}
            </div>
            {item("services", i, "text", "Penjelasan", true)}
            {item("services", i, "cta", "Tulisan tombol")}
          </fieldset>
        ))}
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Alur peminjaman" />
        {text("stepsTitle", "Judul")}
        {content.steps.map((_, i) => (
          <fieldset key={i} className={group}>
            <legend className={legend}>Langkah {i + 1}</legend>
            {item("steps", i, "name", "Nama")}
            {item("steps", i, "text", "Penjelasan", true)}
          </fieldset>
        ))}
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Pusat bantuan" description="Pertanyaan dapat ditambah, dihapus, dan diurutkan." />
        {text("helpEyebrow", "Tulisan kecil")}
        {text("helpTitle", "Judul")}
        {text("helpText", "Pengantar", true)}
        {content.faqs.map((_, i) => (
          <fieldset key={i} className={group}>
            <legend className={legend}>Pertanyaan {i + 1}</legend>
            {item("faqs", i, "q", "Pertanyaan")}
            {item("faqs", i, "a", "Jawaban", true)}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Naikkan pertanyaan ${i + 1}`}><ArrowUp className="size-4" /></Button>
              <Button type="button" variant="secondary" disabled={i === content.faqs.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Turunkan pertanyaan ${i + 1}`}><ArrowDown className="size-4" /></Button>
              <Button type="button" variant="ghost" className="text-rose-700" disabled={content.faqs.length === 1} onClick={() => setFaqs((f) => f.filter((_, n) => n !== i))} aria-label={`Hapus pertanyaan ${i + 1}`}><Trash2 className="size-4" /> Hapus</Button>
            </div>
          </fieldset>
        ))}
        {content.faqs.length < FAQ_MAX && (
          <Button type="button" variant="secondary" onClick={() => setFaqs((f) => [...f, { q: "", a: "" }])}><Plus className="size-4" /> Tambah pertanyaan</Button>
        )}
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Bagian bawah" />
        {text("footerText", "Keterangan", true)}
        {text("address", "Alamat kantor", true)}
      </Card>

      {state.message && <Alert tone="error">{state.message}</Alert>}
      <SubmitButton className="w-full sm:w-auto">Simpan halaman depan</SubmitButton>
    </form>
  );
}

const group = "space-y-4 rounded-2xl p-4 ring-1 ring-slate-200";
const legend = "float-left mb-4 w-full text-sm font-bold [&+*]:clear-both";
