import { useId } from "react";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { catalogPriceFields } from "./packageCatalog";

export function CatalogPriceInputs({ values, packageType, variant = false, onChange, errors = {}, disabled = false }: {
  values: Record<string, unknown>;
  packageType: string;
  variant?: boolean;
  onChange: (name: string, value: string) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
}) {
  const id = useId();
  return <fieldset disabled={disabled} className="space-y-3">
    <legend className="text-sm font-semibold">Tarif SAR dan IDR</legend>
    <p className="text-xs text-muted-foreground">Tarif diisi masing-masing. Gunakan titik untuk desimal, maksimal 2 angka. Kosongkan tarif yang belum tersedia.</p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {catalogPriceFields(packageType, variant).map(field => <div key={field.name} className="space-y-1.5">
        <Label htmlFor={`${id}-${field.name}`}>{field.label}</Label>
        <Input id={`${id}-${field.name}`} name={field.name} inputMode="decimal" value={String(values[field.name] ?? "")} onChange={event => onChange(field.name, event.target.value)} aria-invalid={!!errors[field.name]} aria-describedby={errors[field.name] ? `${id}-${field.name}-error` : undefined} placeholder="Contoh: 1500.25" />
        {errors[field.name] && <p id={`${id}-${field.name}-error`} role="alert" className="text-xs text-destructive">{errors[field.name]}</p>}
      </div>)}
    </div>
    {["visa_only", "reactivation_visa"].includes(packageType) && <p className="text-xs text-muted-foreground">Wajib lunas, tanpa DP.</p>}
  </fieldset>;
}
