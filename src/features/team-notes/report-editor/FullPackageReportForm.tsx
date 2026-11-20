import {
  AdditionalNotes,
  EditorInput,
  FormSection,
  type FormProps,
} from "./EditorFields";
export function FullPackageReportForm({ draft, change, errors }: FormProps) {
  return (
    <FormSection title="Exit Qatar / Full Paket · input manual">
      <EditorInput
        path="report_data.activity_summary"
        label="Ringkasan kegiatan *"
        value={draft.activity_summary}
        change={(activity_summary) => change({ ...draft, activity_summary })}
        errors={errors}
        multiline
      />
      <EditorInput
        path="report_data.issues"
        label="Kendala perjalanan"
        value={draft.issues}
        change={(issues) => change({ ...draft, issues })}
        errors={errors}
        multiline
      />
      <EditorInput
        path="report_data.follow_up"
        label="Tindak lanjut"
        value={draft.follow_up}
        change={(follow_up) => change({ ...draft, follow_up })}
        errors={errors}
        multiline
      />
      <p className="text-xs text-muted-foreground">
        Jumlah jamaah dan check-in final diambil server saat simpan, bukan
        dihitung dari daftar yang dipaginasi.
      </p>
      <AdditionalNotes draft={draft} change={change} errors={errors} />
    </FormSection>
  );
}
