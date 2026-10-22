import { Button } from "../../../components/ui/button";
import { hotels, newRoom } from "./editorData";
import {
  AdditionalNotes,
  EditorInput,
  EditorSelect,
  FormSection,
  type Confirm,
  type FormProps,
} from "./EditorFields";
export function HotelReportForm({
  draft,
  change,
  errors,
  confirm,
}: FormProps & { confirm: Confirm }) {
  const roomChange = (
    index: number,
    patch: Partial<(typeof draft.rooms)[number]>,
  ) =>
    change({
      ...draft,
      rooms: draft.rooms.map((room, i) =>
        i === index ? { ...room, ...patch } : room,
      ),
    });
  return (
    <FormSection
      title="Penempatan Hotel · input manual"
      path="report_data.rooms"
      errors={errors}
    >
      <EditorSelect
        path="report_data.hotel"
        label="Hotel *"
        value={draft.hotel}
        change={(hotel) => change({ ...draft, hotel })}
        errors={errors}
      >
        <option value="">Pilih hotel</option>
        {hotels.map((hotel) => (
          <option key={hotel}>{hotel}</option>
        ))}
      </EditorSelect>
      <p className="text-sm text-muted-foreground">
        Kasur dan orang diisi terpisah. Nama manual mengikuti jumlah orang; nama
        yang sama tidak dihapus otomatis.
      </p>
      {draft.rooms.map((room, index) => {
        const path = `report_data.rooms.${index}`,
          label = index + 1;
        return (
          <fieldset
            key={index}
            id={path}
            tabIndex={-1}
            className="min-w-0 space-y-4 rounded-xl border border-border p-4"
          >
            <legend className="px-1 text-sm font-semibold">
              Kamar {label}
            </legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <EditorInput
                path={`${path}.number`}
                label={`Nomor kamar ${label} *`}
                value={room.number}
                change={(number) => roomChange(index, { number })}
                errors={errors}
                maxLength={50}
              />
              <EditorInput
                path={`${path}.beds`}
                label={`Kasur kamar ${label} *`}
                value={room.beds}
                change={(beds) => roomChange(index, { beds })}
                errors={errors}
                type="number"
              />
              <EditorInput
                path={`${path}.people`}
                label={`Orang kamar ${label} *`}
                value={room.people}
                errors={errors}
                type="number"
                change={(people) => {
                  const count = Number(people),
                    valid = /^\d+$/.test(people) && count >= 1 && count <= 200;
                  const apply = () =>
                    roomChange(index, {
                      people,
                      names: valid
                        ? Array.from(
                            { length: count },
                            (_, n) => room.names[n] || "",
                          )
                        : room.names,
                    });
                  if (
                    valid &&
                    room.names.slice(count).some((name) => name.trim())
                  )
                    confirm(
                      "Pengurangan penghuni akan menghapus nama yang sudah diisi. Lanjutkan?",
                      apply,
                      () =>
                        roomChange(index, {
                          people: String(room.names.length),
                        }),
                    );
                  else apply();
                }}
              />
            </div>
            <div id={`${path}.names`} tabIndex={-1} className="space-y-3">
              {errors[`${path}.names`] && (
                <p className="text-sm text-destructive">
                  {errors[`${path}.names`]}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {room.names.map((name, n) => (
                  <EditorInput
                    key={n}
                    path={`${path}.names.${n}`}
                    label={`Nama ${n + 1} kamar ${label} *`}
                    value={name}
                    change={(value) =>
                      roomChange(index, {
                        names: room.names.map((v, i) => (i === n ? value : v)),
                      })
                    }
                    errors={errors}
                    maxLength={150}
                  />
                ))}
              </div>
            </div>
            <EditorInput
              path={`${path}.notes`}
              label={`Catatan kamar ${label}`}
              value={room.notes}
              change={(notes) => roomChange(index, { notes })}
              errors={errors}
              multiline
            />
            {draft.rooms.length > 1 && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 text-destructive"
                onClick={() => {
                  const apply = () =>
                    change({
                      ...draft,
                      rooms: draft.rooms.filter((_, i) => i !== index),
                    });
                  if (JSON.stringify(room) !== JSON.stringify(newRoom()))
                    confirm("Hapus kamar beserta isian namanya?", apply);
                  else apply();
                }}
              >
                Hapus Kamar {label}
              </Button>
            )}
          </fieldset>
        );
      })}
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        disabled={draft.rooms.length >= 100}
        onClick={() => change({ ...draft, rooms: [...draft.rooms, newRoom()] })}
      >
        Tambah Kamar
      </Button>
      <AdditionalNotes draft={draft} change={change} errors={errors} />
    </FormSection>
  );
}
