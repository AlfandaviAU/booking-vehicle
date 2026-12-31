"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { deleteVehicle, saveVehicle } from "@/app/actions/vehicles";
import type { FormState } from "@/app/actions/booking";
import type { Resource } from "@/db/schema";
import type { VehicleHistory } from "@/lib/data";
import { FUELS, RESOURCE_COLORS, TRANSMISSIONS, VEHICLE_KINDS } from "@/lib/constants";
import { ConfirmButton } from "./confirm-button";
import { SubmitButton } from "./forms";
import { DateField, DatePicker } from "./pickers";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "./ui";
import { VehiclePhoto } from "./vehicle-photo";

/** Phone photos are several MB; this keeps the stored copy small enough for any connection. */
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.82, 0.65, 0.45]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (blob && blob.size <= 700 * 1024) return new File([blob], "foto.jpg", { type: "image/jpeg" });
  }
  throw new Error("too large");
}

export function VehicleForm({ vehicle, today }: { vehicle?: Resource; today: string }) {
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [removed, setRemoved] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [state, action] = useActionState<FormState, FormData>(saveVehicle, {});
  // Jump to the first field that needs fixing.
  useEffect(() => {
    if (state.errors) document.querySelector<HTMLElement>("main [aria-invalid=true]")?.focus();
  }, [state.errors]);
  const e = state.errors ?? {};
  const stored: Record<string, string> = Object.fromEntries(Object.entries(vehicle ?? {}).map(([k, x]) => [k, x == null ? "" : String(x)]));
  const v = state.values ?? stored;
  const active = state.values ? state.values.active === "on" : (vehicle?.active ?? true);
  const [kmDate, setKmDate] = useState(vehicle?.odometerDate ?? "");
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      const small = await shrink(file);
      setPhoto({ file: small, url: URL.createObjectURL(small) });
      setRemoved(false);
      setPhotoError("");
    } catch {
      setPhotoError("Foto ini tidak bisa dibaca. Coba foto JPG atau PNG lain.");
    }
    if (picker.current) picker.current.value = "";
  };
  const hasPhoto = photo || (vehicle?.photoAt && !removed);
  const bad = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});
  const options = (map: Record<string, string>) => Object.entries(map).map(([k, l]) => <option key={k} value={k}>{l}</option>);

  return (
    <form
      noValidate
      className="space-y-6"
      action={(fd) => {
        if (photo) fd.set("photo", photo.file);
        action(fd);
      }}
    >
      {vehicle && <input type="hidden" name="id" value={vehicle.id} />}
      {removed && <input type="hidden" name="removePhoto" value="1" />}
      {state.message && <Alert tone="error">{state.message}</Alert>}

      <Card className="grid gap-6 sm:grid-cols-[16rem_1fr] sm:gap-8">
        <div>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.url} alt="Foto yang dipilih" className="aspect-[4/3] w-full rounded-xl object-cover" />
          ) : (
            <VehiclePhoto admin vehicle={{ id: vehicle?.id ?? 0, name: vehicle?.name ?? "", kind: v.kind || "mobil", photoAt: removed ? null : (vehicle?.photoAt ?? null) }} className="aspect-[4/3] w-full" />
          )}
          <input ref={picker} id="photo-file" type="file" accept="image/*" aria-label="Foto kendaraan" onChange={(ev) => pick(ev.target.files?.[0])} className="sr-only" tabIndex={-1} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" type="button" onClick={() => picker.current?.click()}><Camera className="size-4" /> {hasPhoto ? "Ganti foto" : "Tambah foto"}</Button>
            {hasPhoto && <Button variant="ghost" type="button" className="text-rose-700" onClick={() => { setPhoto(null); setRemoved(!!vehicle?.photoAt); }}>Hapus foto</Button>}
          </div>
          {(photoError || e.photo) && <p className="mt-1 text-sm text-rose-600" role="alert">{photoError || e.photo}</p>}
        </div>
        <div className="space-y-5">
          <Field label="Nomor polisi" name="detail" required error={e.detail}>
            <Input name="detail" defaultValue={v.detail} placeholder="DK 1234 AB" autoCapitalize="characters" autoComplete="off" className="max-w-56 text-lg font-bold uppercase placeholder:font-normal" {...bad("detail")} />
          </Field>
          <Field label="Nama kendaraan" name="name" required hint="Merek dan tipe" error={e.name}>
            <Input name="name" defaultValue={v.name} placeholder="Toyota Innova Zenix" {...bad("name")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Jenis" name="kind" required error={e.kind}><Select name="kind" defaultValue={v.kind || "mobil"}>{options(VEHICLE_KINDS)}</Select></Field>
            <Field label="Jumlah kursi" name="capacity" error={e.capacity}><Input name="capacity" inputMode="numeric" defaultValue={v.capacity} {...bad("capacity")} /></Field>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Spesifikasi</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Tahun" name="year" error={e.year}><Input name="year" inputMode="numeric" maxLength={4} defaultValue={v.year} placeholder="2022" {...bad("year")} /></Field>
          <Field label="Warna" name="paint" error={e.paint}><Input name="paint" defaultValue={v.paint} placeholder="Hitam" {...bad("paint")} /></Field>
          <Field label="Transmisi" name="transmission" error={e.transmission}><Select name="transmission" defaultValue={v.transmission ?? ""}><option value="">Belum diisi</option>{options(TRANSMISSIONS)}</Select></Field>
          <Field label="Bahan bakar" name="fuel" error={e.fuel}><Select name="fuel" defaultValue={v.fuel ?? ""}><option value="">Belum diisi</option>{options(FUELS)}</Select></Field>
          <Field label="Kilometer" name="odometer" error={e.odometer}><Input name="odometer" inputMode="numeric" defaultValue={v.odometer} placeholder="45.200" onChange={(ev) => setKmDate(ev.target.value.trim() ? today : "")} {...bad("odometer")} /></Field>
          {/* A new reading is dated today unless another day is picked. */}
          <Field label="Kilometer per tanggal" name="odometerDate" error={e.odometerDate}><DatePicker name="odometerDate" value={kmDate} onChange={setKmDate} max={today} today={today} invalid={!!e.odometerDate} /></Field>
          <Field label="Nomor BMN / NUP" name="assetNo" error={e.assetNo}><Input name="assetNo" defaultValue={v.assetNo} {...bad("assetNo")} /></Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Jatuh tempo</h2>
        <p className="mb-4 text-sm text-slate-500">Peringatan servis muncul 14 hari sebelumnya, pajak 30 hari sebelumnya.</p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Servis berikutnya" name="serviceDue" error={e.serviceDue}><DateField name="serviceDue" today={today} defaultValue={v.serviceDue} clearable /></Field>
          <Field label="Pajak / STNK" name="taxDue" error={e.taxDue}><DateField name="taxDue" today={today} defaultValue={v.taxDue} clearable /></Field>
        </div>
      </Card>

      <Card className="space-y-5">
        <Field label="Catatan" name="notes" hint="Hanya terlihat oleh admin." error={e.notes}><Textarea name="notes" defaultValue={v.notes} maxLength={500} placeholder="Kunci cadangan di lemari arsip" /></Field>
        <Field label="Warna di kalender" name="color" required error={e.color}>
          <div className="flex flex-wrap gap-1">
            {RESOURCE_COLORS.map((c, i) => (
              <label key={c} className="grid size-11 cursor-pointer place-items-center">
                <input type="radio" name="color" value={c} aria-label={`Warna ${i + 1}`} defaultChecked={(v.color || RESOURCE_COLORS[0]) === c} className="peer sr-only" />
                <span className="block size-7 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-slate-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4" style={{ background: c }} />
              </label>
            ))}
          </div>
        </Field>
        {vehicle && (
          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" name="active" defaultChecked={active} className="size-5 accent-brand" /> Aktif, bisa dipinjam pegawai
          </label>
        )}
      </Card>

      <SubmitButton className="min-h-12 w-full sm:w-auto sm:px-8">{vehicle ? "Simpan perubahan" : "Tambah kendaraan"}</SubmitButton>
    </form>
  );
}

/** Deletes a vehicle and all its history, after a confirmation that says how much goes with it. */
export function DeleteVehicleButton({ id, name, plate, history: h }: { id: number; name: string; plate: string | null; history?: VehicleHistory }) {
  const [state, action] = useActionState<FormState, FormData>(deleteVehicle, {});
  return (
    <form action={action} className={state.message ? "w-full space-y-3 px-4 pb-4 sm:px-6" : "ml-auto pr-4 pb-3 sm:pr-6 sm:pb-0"}>
      <input type="hidden" name="id" value={id} />
      {state.message && <Alert tone="warning">{state.message}</Alert>}
      <ConfirmButton
        variant="ghost"
        className="text-rose-700"
        danger
        title={`Hapus ${name}${plate ? ` (${plate})` : ""}?`}
        body={
          <>
            {h ? (
              <div>
                <p>Yang ikut terhapus permanen:</p>
                <ul className="mt-1 list-disc pl-5 text-slate-900">
                  <li>{h.trips} peminjaman, beserta laporan pengembalian dan kendalanya</li>
                  <li>{h.maintenance} catatan perawatan</li>
                </ul>
              </div>
            ) : (
              <p>Kendaraan ini belum punya riwayat.</p>
            )}
            {!!h?.upcoming && <Alert tone="warning"><b>{h.upcoming} peminjaman</b> masih menunggu, berjalan, atau akan datang. Pegawainya tidak diberi tahu otomatis.</Alert>}
            <p>Tindakan ini tidak bisa dibatalkan.</p>
          </>
        }
        confirmLabel="Hapus permanen"
      >
        <Trash2 className="size-4" /> Hapus
      </ConfirmButton>
    </form>
  );
}
