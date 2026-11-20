import { useId } from "react";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { catalogPriceFields } from "./packageCatalog";
import { Coins, CircleAlert } from "lucide-react";

export function CatalogPriceInputs({
  values,
  packageType,
  variant = false,
  onChange,
  errors = {},
  disabled = false,
}: {
  values: Record<string, unknown>;
  packageType: string;
  variant?: boolean;
  onChange: (name: string, value: string) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
}) {
  const id = useId();
  const fields = catalogPriceFields(packageType, variant);

  return (
    <fieldset
      disabled={disabled}
      className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Coins className="size-3.5" />
          </div>
          <div>
            <legend className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Tarif SAR dan IDR
            </legend>
            <p className="text-[11px] text-slate-500">
              Isi tarif sesuai mata uang. Gunakan titik (.) untuk desimal, maks 2 angka.
            </p>
          </div>
        </div>
        {["visa_only", "reactivation_visa"].includes(packageType) && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200/60">
            Wajib Lunas (Tanpa DP)
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-0.5">
        {fields.map((field) => {
          const isSAR = field.name.endsWith("_sar");

          return (
            <div
              key={field.name}
              className={`rounded-lg border p-2.5 transition-all ${
                errors[field.name]
                  ? "border-red-300 bg-red-50/30"
                  : isSAR
                  ? "border-emerald-100/90 bg-emerald-50/20 hover:border-emerald-200"
                  : "border-sky-100/90 bg-sky-50/20 hover:border-sky-200"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Label
                  htmlFor={`${id}-${field.name}`}
                  className="text-xs font-bold text-slate-700 cursor-pointer"
                >
                  {field.label}
                </Label>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                    isSAR
                      ? "bg-emerald-100/80 text-emerald-800"
                      : "bg-sky-100/80 text-sky-800"
                  }`}
                >
                  {isSAR ? "SAR" : "IDR"}
                </span>
              </div>

              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  {isSAR ? "SAR" : "Rp"}
                </span>
                <Input
                  id={`${id}-${field.name}`}
                  name={field.name}
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={String(values[field.name] ?? "")}
                  onChange={(event) => onChange(field.name, event.target.value)}
                  aria-invalid={!!errors[field.name]}
                  aria-describedby={
                    errors[field.name] ? `${id}-${field.name}-error` : undefined
                  }
                  placeholder={isSAR ? "1800.50" : "28500000"}
                  className={`pl-10 h-8.5 text-xs font-semibold bg-white rounded-md shadow-2xs ${
                    errors[field.name]
                      ? "border-red-400 focus-visible:ring-red-400"
                      : isSAR
                      ? "border-emerald-200 focus-visible:ring-emerald-500"
                      : "border-sky-200 focus-visible:ring-sky-500"
                  }`}
                />
              </div>

              {errors[field.name] && (
                <p
                  id={`${id}-${field.name}-error`}
                  role="alert"
                  className="mt-1 flex items-center gap-1 text-[11px] font-medium text-destructive"
                >
                  <CircleAlert className="size-3 shrink-0" />
                  {errors[field.name]}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
