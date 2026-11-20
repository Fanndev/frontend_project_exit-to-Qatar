import { Button } from "../../../components/ui/button";
import {
  EditorInput,
  EditorSelect,
  type Confirm,
} from "../report-editor/EditorFields";
import type { Errors } from "../report-editor/editorData";
import { HotelRentalPicker } from "./HotelRentalPicker";
import {
  hotelRoomHasInput,
  newHotelRoom,
  newOccupant,
  type HotelRoomInput,
} from "./hotelData";

export function HotelRoomFields({
  room,
  index,
  errors,
  change,
  confirm,
  remove,
}: {
  room: HotelRoomInput;
  index: number;
  errors: Errors;
  change: (r: HotelRoomInput) => void;
  confirm: Confirm;
  remove?: () => void;
}) {
  const p = `rooms.${index}`,
    label = index + 1;
  const update = (patch: Partial<HotelRoomInput>) =>
    change({ ...room, ...patch });
  const field = (
    key: keyof HotelRoomInput,
    title: string,
    type: "text" | "date" | "number" = "text",
    path = key as string,
  ) => (
    <EditorInput
      path={`${p}.${path}`}
      label={title}
      value={String(room[key])}
      type={type}
      errors={errors}
      change={(v) => update({ [key]: v })}
    />
  );
  return (
    <fieldset
      id={p}
      tabIndex={-1}
      className="rounded-2xl border border-slate-200/80 bg-white/95 min-w-0 space-y-4 p-5 sm:p-6 shadow-xs hover:shadow-sm transition-all"
    >
      <legend className="sr-only">Kamar {label} & Periode Sewa</legend>
      <h3 className="text-base font-bold text-slate-800">Kamar {label} & Periode Sewa</h3>
      <EditorSelect
        path={`${p}.mode`}
        label={`Jenis input kamar ${label}`}
        value={room.mode}
        errors={errors}
        change={(mode) => {
          const apply = () =>
            change({
              ...newHotelRoom(),
              key: room.key,
              mode: mode as HotelRoomInput["mode"],
            });
          if (hotelRoomHasInput(room))
            confirm(
              "Mengganti jenis input akan mengosongkan isian kamar dan penghuni baru ini. Penghuni lama di server tidak berubah.",
              apply,
            );
          else apply();
        }}
      >
        <option value="new">Kamar Baru</option>
        <option value="existing">Tambah Penghuni Kamar Existing</option>
      </EditorSelect>
      {room.mode === "existing" ? (
        <div id={`${p}.rental_id`} tabIndex={-1}>
          <HotelRentalPicker
            value={room.rentalId}
            change={(rentalId) => {
              const apply = () => update({ rentalId });
              if (
                room.rentalId &&
                room.rentalId !== rentalId &&
                room.occupants.some((s) => s.name.trim())
              )
                confirm(
                  "Pindahkan isian penghuni baru ini ke periode kamar yang dipilih? Penghuni lama tidak berubah.",
                  apply,
                );
              else apply();
            }}
          />
          {errors[`${p}.rental_id`] && (
            <p className="text-sm text-destructive">
              {errors[`${p}.rental_id`]}
            </p>
          )}
        </div>
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {field("hotel", `Hotel kamar ${label} *`)}
          {field("number", `Nomor / nama kamar ${label} *`)}
          {field("beds", `Jumlah kasur kamar ${label} *`, "number")}
          {field(
            "capacity",
            `Kapasitas penghuni kamar ${label} *`,
            "number",
            "occupant_capacity",
          )}
          {field(
            "rentalStart",
            `Mulai sewa kamar ${label} *`,
            "date",
            "rental_start_date",
          )}
          {field(
            "rentalEnd",
            `Akhir sewa kamar ${label} *`,
            "date",
            "rental_end_date",
          )}
          <p className="text-xs leading-5 text-muted-foreground sm:col-span-2">
            Kapasitas orang diisi terpisah dari kasur. Periode sewa kamar tidak
            membatasi atau memperpanjang masa stay penghuni otomatis.
          </p>
        </div>
      )}
      <div className="space-y-4 border-t border-border pt-4">
        <h3 className="text-lg font-semibold">Penghuni baru</h3>
        <div className="max-w-sm">
          <EditorInput
            path={`${p}.people`}
            label={`Jumlah penghuni baru kamar ${label} *`}
            value={room.people}
            type="number"
            errors={errors}
            change={(people) => {
              const count = Number(people),
                valid = /^\d+$/.test(people) && count >= 1 && count <= 200;
              const apply = () =>
                update({
                  people,
                  occupants: valid
                    ? Array.from(
                        { length: count },
                        (_, n) => room.occupants[n] || newOccupant(),
                      )
                    : room.occupants,
                });
              if (
                valid &&
                room.occupants
                  .slice(count)
                  .some((s) => s.name.trim() || s.start || s.end)
              )
                confirm(
                  "Pengurangan penghuni akan menghapus isian orang baru yang sudah diisi. Lanjutkan?",
                  apply,
                );
              else apply();
            }}
          />
        </div>
        {room.occupants.map((s, n) => {
          const path = `${p}.occupants.${n}`,
            patch = (value: Partial<typeof s>) =>
              update({
                occupants: room.occupants.map((old, j) =>
                  j === n ? { ...old, ...value } : old,
                ),
              });
          return (
            <fieldset
              key={n}
              className="grid min-w-0 gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-2"
            >
              <legend className="px-1 text-sm font-medium">
                Penghuni {n + 1}
              </legend>
              <div className="sm:col-span-2">
                <EditorInput
                  path={`${path}.name`}
                  label={`Nama penghuni ${n + 1} kamar ${label} *`}
                  value={s.name}
                  change={(name) => patch({ name })}
                  errors={errors}
                  maxLength={150}
                />
              </div>
              <EditorInput
                path={`${path}.start_date`}
                label={`Mulai stay ${n + 1} kamar ${label} *`}
                value={s.start}
                change={(start) => patch({ start })}
                errors={errors}
                type="date"
              />
              <EditorInput
                path={`${path}.end_date`}
                label={`Akhir stay ${n + 1} kamar ${label}`}
                value={s.end}
                change={(end) => patch({ end })}
                errors={errors}
                type="date"
                hint="Kosong: 90 hari dari mulai stay, dihitung server. Isi tanggal jika durasinya berbeda."
              />
            </fieldset>
          );
        })}
        <p className="text-sm text-muted-foreground">
          Penghuni lama tetap mempertahankan tanggal dan sisa stay. Hasil final
          ditentukan backend.
        </p>
      </div>
      {remove && (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 text-destructive"
          onClick={() =>
            confirm(
              "Hapus isian kamar beserta penghuni baru ini? Data tersimpan tidak berubah.",
              remove,
            )
          }
        >
          Hapus Kamar {label}
        </Button>
      )}
    </fieldset>
  );
}
