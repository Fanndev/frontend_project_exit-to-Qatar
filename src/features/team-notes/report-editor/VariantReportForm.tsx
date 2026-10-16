import { AdditionalNotes, FormSection, type FormProps } from "./EditorFields";
export function VariantReportForm(props: FormProps) {
  return (
    <FormSection title="Rekap Lapangan 2">
      <p className="text-sm text-muted-foreground">
        Daftar dan subtotal per varian berasal dari backend, termasuk varian
        yang belum ditentukan. Rekap tidak diisi ulang manual atau dihitung dari
        satu halaman daftar jamaah.
      </p>
      <AdditionalNotes {...props} />
    </FormSection>
  );
}
