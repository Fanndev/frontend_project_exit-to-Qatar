import { AdditionalNotes, EditorInput, FormSection, type FormProps } from "./EditorFields";

export function VisaReportForm(props: FormProps) {
  const { draft, change, errors } = props;
  return (
    <FormSection title="Jumlah setor paspor">
      <div className="grid gap-4 sm:grid-cols-2">
        <EditorInput
          path="report_data.passport_al_hatim"
          label="Setor paspor ke Al Hatim (jamaah) *"
          type="number"
          value={draft.passport_al_hatim}
          change={(passport_al_hatim) => change({ ...draft, passport_al_hatim })}
          errors={errors}
        />
        <EditorInput
          path="report_data.passport_al_mudhef"
          label="Setor paspor ke Al Mudhef (jamaah) *"
          type="number"
          value={draft.passport_al_mudhef}
          change={(passport_al_mudhef) => change({ ...draft, passport_al_mudhef })}
          errors={errors}
        />
      </div>
      <p className="text-xs text-muted-foreground">Isi jumlah setoran sebenarnya; isi 0 jika tidak ada setoran.</p>
      <AdditionalNotes {...props} />
    </FormSection>
  );
}
