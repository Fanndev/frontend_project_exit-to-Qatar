import {
  AdditionalNotes,
  EditorInput,
  FormSection,
  type FormProps,
} from "./EditorFields";
export function VisaReportForm({ draft, change, errors }: FormProps) {
  return (
    <FormSection title="Kegiatan Visa · input manual">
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
        label="Kendala proses Visa"
        value={draft.issues}
        change={(issues) => change({ ...draft, issues })}
        errors={errors}
        multiline
      />
      <AdditionalNotes draft={draft} change={change} errors={errors} />
    </FormSection>
  );
}
