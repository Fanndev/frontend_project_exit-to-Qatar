import React, { useState, useEffect } from "react";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { RichTextEditor } from "./RichText";
import { Upload, Loader2, Save, RefreshCw } from "lucide-react";

export interface FormFieldConfig {
  name: string;
  label: string;
  type:
    | "text"
    | "email"
    | "number"
    | "password"
    | "textarea"
    | "select"
    | "file"
    | "date"
    | "richtext"
    | "boolean";
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  defaultValue?: string | number | boolean | File | null;
}

interface DynamicFormProps {
  fields: FormFieldConfig[];
  onSubmit: (
    data: Record<string, string | number | boolean | File | null>,
  ) => void;
  initialData?: Record<string, string | number | boolean | File | null> | null;
  isLoading?: boolean;
  submitLabel?: string;
}

// ─── Shared field wrapper ─────────────────────────────────────────────────────

const FieldWrapper = ({
  label,
  required,
  children,
  name,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  name: string;
}) => (
  <div className="space-y-1.5">
    <Label
      htmlFor={name}
      className="text-sm font-medium text-slate-700 flex items-center gap-1"
    >
      {label}
      {required && <span className="text-rose-500 text-xs">*</span>}
    </Label>
    {children}
  </div>
);

// ─── Shared input className ───────────────────────────────────────────────────

const inputClass =
  "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10 shadow-sm rounded-lg transition-all duration-150 h-10";

// ─── Component ────────────────────────────────────────────────────────────────

export const MyForm: React.FC<DynamicFormProps> = ({
  fields,
  onSubmit,
  initialData,
  isLoading,
  submitLabel,
}) => {
  const [formData, setFormData] = useState<
    Record<string, string | number | boolean | File | null>
  >({});

  useEffect(() => {
    const initialState: Record<
      string,
      string | number | boolean | File | null
    > = {};
    fields.forEach((field) => {
      initialState[field.name] =
        initialData?.[field.name] ??
        field.defaultValue ??
        (field.type === "boolean" ? false : "");
    });
    setFormData(initialState);
  }, [fields, initialData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? Number(value) : value,
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;
    const file = e.target.files?.[0] ?? null;
    setFormData((prev) => ({ ...prev, [name]: file }));
  };

  const handleBooleanChange = (name: string, checked: boolean) => {
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const isEdit = Boolean(initialData);

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
        {fields.map((field) => {
          const isFullWidth = ["textarea", "file", "richtext"].includes(
            field.type,
          );

          return (
            <div
              key={field.name}
              className={isFullWidth ? "md:col-span-2" : ""}
            >
              <FieldWrapper
                label={field.label}
                required={field.required}
                name={field.name}
              >
                {/* ── Textarea ── */}
                {field.type === "textarea" ? (
                  <Textarea
                    id={field.name}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={(formData[field.name] as string) || ""}
                    onChange={handleChange}
                    required={field.required}
                    className={`${inputClass} min-h-28 h-auto resize-none py-2.5`}
                  />
                ) : /* ── Select ── */
                field.type === "select" ? (
                  <Select
                    value={(formData[field.name] as string) || ""}
                    onValueChange={(val) => handleSelectChange(field.name, val)}
                    required={field.required}
                  >
                    <SelectTrigger className={`${inputClass} w-full`}>
                      <SelectValue
                        placeholder={field.placeholder || "Pilih opsi..."}
                      />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-slate-200 shadow-lg rounded-xl">
                      {field.options?.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="rounded-lg cursor-pointer focus:bg-primary/5 focus:text-primary"
                        >
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : /* ── File ── */
                field.type === "file" ? (
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor={field.name}
                      className={`
                        flex items-center gap-3 px-4 h-10 w-full rounded-lg border border-slate-200 bg-white
                        text-sm text-slate-500 cursor-pointer shadow-sm
                        hover:border-primary/40 hover:bg-primary/[0.02] transition-all duration-150
                        focus-within:ring-2 focus-within:ring-primary/10 focus-within:border-primary
                      `}
                    >
                      <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {formData[field.name] instanceof File
                          ? (formData[field.name] as File).name
                          : field.placeholder || "Pilih gambar..."}
                      </span>
                      <input
                        id={field.name}
                        name={field.name}
                        type="file"
                        onChange={handleFileChange}
                        accept="image/*"
                        required={field.required}
                        className="sr-only"
                      />
                    </label>
                    {formData[field.name] instanceof File && (
                      <p className="text-xs text-emerald-600 font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block" />
                        File terpilih: {(formData[field.name] as File).name}
                      </p>
                    )}
                  </div>
                ) : /* ── Boolean toggle ── */
                field.type === "boolean" ? (
                  <div className="flex gap-0 border border-slate-200 rounded-lg overflow-hidden w-fit bg-white shadow-sm h-10">
                    {[
                      { label: "Aktif", value: true },
                      { label: "Tidak Aktif", value: false },
                    ].map((opt, i) => {
                      const isSelected =
                        (formData[field.name] as boolean) === opt.value;
                      return (
                        <label
                          key={String(opt.value)}
                          className={`
                            px-5 h-full flex items-center text-sm cursor-pointer select-none transition-all duration-150
                            ${i === 0 ? "" : "border-l border-slate-200"}
                            ${
                              isSelected
                                ? opt.value
                                  ? "bg-emerald-50 text-emerald-700 font-semibold"
                                  : "bg-rose-50 text-rose-600 font-semibold"
                                : "bg-white text-slate-500 hover:bg-slate-50"
                            }
                          `}
                        >
                          <input
                            type="radio"
                            name={field.name}
                            value={String(opt.value)}
                            checked={isSelected}
                            onChange={() =>
                              handleBooleanChange(field.name, opt.value)
                            }
                            className="sr-only"
                          />
                          {opt.label}
                        </label>
                      );
                    })}
                  </div>
                ) : /* ── Date ── */
                field.type === "date" ? (
                  <Input
                    id={field.name}
                    name={field.name}
                    type="date"
                    value={(formData[field.name] as string) || ""}
                    onChange={handleChange}
                    required={field.required}
                    className={`${inputClass} cursor-pointer`}
                  />
                ) : /* ── RichText ── */
                field.type === "richtext" ? (
                  <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-primary/10 focus-within:border-primary transition-all">
                    <RichTextEditor
                      name={field.name}
                      value={(formData[field.name] as string) || ""}
                      onChange={(name, val) =>
                        setFormData((prev) => ({ ...prev, [name]: val }))
                      }
                      placeholder={field.placeholder}
                    />
                  </div>
                ) : (
                  /* ── Default Input ── */
                  <Input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    placeholder={field.placeholder}
                    value={(formData[field.name] as string | number) || ""}
                    onChange={handleChange}
                    required={field.required}
                    className={inputClass}
                  />
                )}
              </FieldWrapper>
            </div>
          );
        })}
      </div>

      {/* ── Submit ── */}
      <div className="flex justify-end pt-5 border-t border-slate-100">
        <Button
          type="submit"
          disabled={isLoading}
          className={`
            w-full md:w-auto min-w-44 h-10 gap-2 text-sm font-semibold rounded-lg
            shadow-sm transition-all duration-150
            ${
              isEdit
                ? "bg-primary hover:bg-primary/90"
                : "bg-emerald-500 hover:bg-emerald-600"
            }
            disabled:opacity-60 disabled:cursor-not-allowed
          `}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Memproses...
            </>
          ) : isEdit ? (
            <>
              <RefreshCw className="w-4 h-4" />
              {submitLabel || "Update Data"}
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              {submitLabel || "Simpan Data"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
};
