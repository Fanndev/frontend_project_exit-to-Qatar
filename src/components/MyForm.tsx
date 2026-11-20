import React, { useState, useEffect, useCallback, useRef } from "react";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { RichTextEditor } from "./RichText";
import {
  Upload,
  Loader2,
  Save,
  RefreshCw,
  AlertCircle,
  ChevronsUpDown,
  Check,
  Search,
  X,
} from "lucide-react";
import PackageSearchCombobox from "./PackageSearchCombobox";

type FieldValue = string | number | boolean | File | null;
type FormValues = Record<string, FieldValue>;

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
    | "boolean"
    | "currency"
    | "custom-package-search";
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  defaultValue?: FieldValue;
  keyUpdate?: string;
  validate?: (value: FieldValue, allValues: FormValues) => string | null;
  serviceType?: "full_package" | "visa_only" | "";
  preserveNumberText?: boolean;
  step?: string;
}

interface DynamicFormProps {
  fields: FormFieldConfig[];
  onSubmit: (data: FormValues) => void;
  initialData?: FormValues | null;
  isLoading?: boolean;
  submitLabel?: string;
  submitClassName?: string;
}

// ─── File Field with Preview ──────────────────────────────────────────────────
const FileField = ({
  field,
  fileValue,
  hasError,
  handleFileChange,
}: {
  field: FormFieldConfig;
  fileValue: any;
  hasError: boolean;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (fileValue instanceof File) {
      const url = URL.createObjectURL(fileValue);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    } else if (typeof fileValue === "string" && fileValue.startsWith("http")) {
      setPreview(fileValue);
    } else {
      setPreview(null);
    }
  }, [fileValue]);

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={field.name}
        className={`
          flex items-center gap-3 px-4 h-10 w-full rounded-lg border
          ${hasError ? "border-rose-400" : "border-slate-200"}
          bg-white text-sm text-slate-500 cursor-pointer shadow-sm
          hover:border-primary/40 hover:bg-primary/[0.02] transition-all duration-150
        `}
      >
        <Upload className="w-4 h-4 text-slate-400 shrink-0" />
        <span className="truncate">
          {fileValue instanceof File
            ? fileValue.name
            : field.placeholder || "Pilih gambar..."}
        </span>
        <input
          id={field.name}
          name={field.name}
          type="file"
          onChange={handleFileChange}
          accept="image/*"
          // If editing and already have a string (URL), it's not strictly required again unless it's a new entry
          required={field.required && !fileValue}
          className="sr-only"
        />
      </label>
      {preview && (
        <div className="relative h-40 rounded-lg overflow-hidden border border-slate-200 shadow-sm w-full bg-slate-50 flex items-center justify-center">
          <img src={preview} alt="Preview" className="w-full h-full object-contain" />
        </div>
      )}
    </div>
  );
};

// ─── Field wrapper ────────────────────────────────────────────────────────────

const FieldWrapper = ({
  label,
  required,
  children,
  name,
  error,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  name: string;
  error?: string | null;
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
    {error && (
      <p className="flex items-center gap-1.5 text-xs text-rose-500 font-medium">
        <AlertCircle className="w-3 h-3 shrink-0" />
        {error}
      </p>
    )}
  </div>
);

// ─── Shared input className ───────────────────────────────────────────────────

const inputClass =
  "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10 shadow-sm rounded-lg transition-all duration-150 h-10";

const inputErrorClass =
  "border-rose-400 focus:border-rose-400 focus:ring-rose-100";

// ─── Searchable Select (Combobox) ─────────────────────────────────────────────

interface SearchableSelectProps {
  name: string;
  value: string;
  options: { label: string; value: string }[];
  placeholder?: string;
  hasError?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  name,
  value,
  options,
  placeholder = "Pilih opsi...",
  hasError,
  onChange,
  onBlur,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  const filtered = search.trim()
    ? options.filter((o) =>
        o.label.toLowerCase().includes(search.toLowerCase()),
      )
    : options;

  // Tutup dropdown jika klik di luar
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setSearch("");
        onBlur?.();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onBlur]);

  // Fokus ke search input saat dropdown terbuka
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
  }, [open]);

  const handleSelect = (optValue: string) => {
    onChange(optValue === value ? "" : optValue);
    setOpen(false);
    setSearch("");
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setSearch("");
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* ── Trigger button ── */}
      <button
        id={name}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`
          w-full h-10 px-3 flex items-center justify-between gap-2
          rounded-lg border bg-white text-sm shadow-sm
          transition-all duration-150 outline-none
          ${hasError ? "border-rose-400 focus:ring-2 focus:ring-rose-100" : "border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/10"}
          ${open ? (hasError ? "border-rose-400 ring-2 ring-rose-100" : "border-primary ring-2 ring-primary/10") : ""}
        `}
      >
        <span
          className={`truncate ${selectedOption ? "text-slate-800" : "text-slate-400"}`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {/* Tombol clear jika ada nilai terpilih */}
          {value && (
            <span
              role="button"
              onClick={handleClear}
              className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronsUpDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          />
        </div>
      </button>

      {/* ── Dropdown ── */}
      {open && (
        <div
          className="
            absolute z-50 top-[calc(100%+4px)] left-0 w-full
            bg-white border border-slate-200 rounded-xl shadow-lg
            overflow-hidden
          "
        >
          {/* Search input */}
          <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari opsi..."
              className="
                flex-1 text-sm !bg-transparent !border-0 !outline-none
                text-slate-800 placeholder:text-slate-400 !p-0 !min-h-0 !shadow-none focus:!ring-0
              "
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Options list */}
          <ul className="max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-400">
                Tidak ada opsi yang cocok
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                    <li
                      key={opt.value}
                      onClick={() => handleSelect(opt.value)}
                      className={`
                        flex items-center justify-between gap-2
                        px-3 py-2 text-sm cursor-pointer
                        transition-colors duration-100 mx-1 rounded-lg
                        ${isSelected ? "bg-emerald-50 text-emerald-700 font-medium" : "text-slate-700 hover:bg-slate-50"}
                      `}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      )}
                    </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

export const MyForm: React.FC<DynamicFormProps> = ({
  fields,
  onSubmit,
  initialData,
  isLoading,
  submitLabel,
  submitClassName,
}) => {
  const [formData, setFormData] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const lastInitialData = useRef<FormValues | null | undefined>(undefined);
  const lastFieldKeys = useRef<string>("");

  useEffect(() => {
    const initialDataChanged = lastInitialData.current !== initialData;
    lastInitialData.current = initialData;

    const fieldKeysStr = fields.map((f) => f.name).join(",");
    const fieldsChanged = lastFieldKeys.current !== fieldKeysStr;
    lastFieldKeys.current = fieldKeysStr;

    const isInitialized = Object.keys(formData).length > 0;

    if (!isInitialized || initialDataChanged || fieldsChanged) {
      const initialState: FormValues = {};
      fields.forEach((field) => {
        initialState[field.name] =
          initialData?.[field.name] ??
          field.defaultValue ??
          (field.type === "boolean" ? false : "");
      });
      setFormData(initialState);
      setErrors({});
      setTouched({});
    }
  }, [fields, initialData]);

  const validateField = useCallback(
    (
      fieldName: string,
      value: FieldValue,
      allValues: FormValues,
    ): string | null => {
      const fieldConfig = fields.find((f) => f.name === fieldName);
      if (!fieldConfig?.validate) return null;
      return fieldConfig.validate(value, allValues);
    },
    [fields],
  );

  const validateAll = useCallback(
    (values: FormValues): boolean => {
      const newErrors: Record<string, string | null> = {};
      let isValid = true;
      fields.forEach((field) => {
        const error = validateField(field.name, values[field.name], values);
        newErrors[field.name] = error;
        if (error) isValid = false;
      });
      setErrors(newErrors);
      return isValid;
    },
    [fields, validateField],
  );

  const updateField = useCallback(
    (name: string, value: FieldValue) => {
      setFormData((prev) => {
        const next = { ...prev, [name]: value };
        if (touched[name]) {
          const error = validateField(name, value, next);
          setErrors((prevErr) => ({ ...prevErr, [name]: error }));
        }
        fields.forEach((f) => {
          if (f.name !== name && touched[f.name] && f.validate) {
            const error = f.validate(next[f.name], next);
            setErrors((prevErr) => ({ ...prevErr, [f.name]: error }));
          }
        });
        return next;
      });
    },
    [fields, touched, validateField],
  );

  const markTouched = useCallback((name: string) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    const field = fields.find((item) => item.name === name);
    updateField(name, type === "number" && !field?.preserveNumberText ? Number(value) : value);
  };

  const handleBlur = (name: string) => {
    markTouched(name);
    const error = validateField(name, formData[name], formData);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSelectChange = (name: string, value: string) => {
    markTouched(name);
    updateField(name, value);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;
    const file = e.target.files?.[0] ?? null;
    markTouched(name);
    updateField(name, file);
  };

  const handleBooleanChange = (name: string, checked: boolean) => {
    markTouched(name);
    updateField(name, checked);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allTouched: Record<string, boolean> = {};
    fields.forEach((f) => (allTouched[f.name] = true));
    setTouched(allTouched);
    const isValid = validateAll(formData);
    if (!isValid) return;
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
          const error = errors[field.name];
          const hasError = Boolean(error);
          const errClass = hasError ? inputErrorClass : "";

          return (
            <div
              key={field.name}
              className={isFullWidth ? "md:col-span-2" : ""}
            >
              <FieldWrapper
                label={field.label}
                required={field.required}
                name={field.name}
                error={error}
              >
                {/* ── Textarea ── */}
                {field.type === "textarea" ? (
                  <Textarea
                    id={field.name}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={(formData[field.name] as string) || ""}
                    onChange={handleChange}
                    onBlur={() => handleBlur(field.name)}
                    required={field.required}
                    className={`${inputClass} ${errClass} min-h-28 h-auto resize-none py-2.5`}
                  />
                ) : field.type === "custom-package-search" ? (
                  <PackageSearchCombobox
                    value={formData[field.name] != null ? String(formData[field.name]) : ""}
                    onChange={(id) => {
                      markTouched(field.name);
                      updateField(field.name, id);
                    }}
                    serviceType={field.serviceType ?? ""}
                    placeholder={field.placeholder || "Cari nama paket atau gelombang..."}
                  />
                ) : /* ── Searchable Select ── */
                field.type === "select" ? (
                  <SearchableSelect
                    name={field.name}
                    value={formData[field.name] != null ? String(formData[field.name]) : ""}
                    options={field.options ?? []}
                    placeholder={field.placeholder}
                    hasError={hasError}
                    onChange={(val) => handleSelectChange(field.name, val)}
                    onBlur={() => handleBlur(field.name)}
                  />
                ) : /* ── File ── */
                field.type === "file" ? (
                  <FileField
                    field={field}
                    fileValue={formData[field.name]}
                    hasError={hasError}
                    handleFileChange={handleFileChange}
                  />
                ) : /* ── Boolean toggle ── */
                field.type === "boolean" ? (
                  <div
                    className={`flex gap-0 border rounded-lg overflow-hidden w-fit bg-white shadow-sm h-10 ${hasError ? "border-rose-400" : "border-slate-200"}`}
                  >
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
                    onBlur={() => handleBlur(field.name)}
                    required={field.required}
                    className={`${inputClass} ${errClass} cursor-pointer`}
                  />
                ) : /* ── RichText ── */
                field.type === "richtext" ? (
                  <div
                    className={`rounded-lg border bg-white shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-primary/10 transition-all ${hasError ? "border-rose-400" : "border-slate-200 focus-within:border-primary"}`}
                  >
                    <RichTextEditor
                      name={field.name}
                      value={formData[field.name] as string}
                      onChange={(name, val) => updateField(name, val)}
                      placeholder={field.placeholder}
                    />
                  </div>
                ) : field.type === "currency" ? (
                  <div className="relative">
                    <Input
                      id={field.name}
                      name={field.name}
                      type="text"
                      placeholder={field.placeholder}
                      value={
                        formData[field.name] != null && formData[field.name] !== ""
                          ? `Rp ${Number(formData[field.name]).toLocaleString("id-ID")}`
                          : ""
                      }
                      onChange={(e) => {
                        const rawValue = e.target.value.replace(/\D/g, "");
                        updateField(field.name, rawValue ? Number(rawValue) : "");
                      }}
                      onBlur={() => handleBlur(field.name)}
                      required={field.required}
                      className={`${inputClass} ${errClass}`}
                    />
                  </div>
                ) : (
                  /* ── Default Input ── */
                  <Input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    step={field.step}
                    placeholder={field.placeholder}
                    value={(formData[field.name] as string | number) || ""}
                    onChange={handleChange}
                    onBlur={() => handleBlur(field.name)}
                    required={field.required}
                    className={`${inputClass} ${errClass}`}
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
            ${isEdit ? "bg-slate-800 hover:bg-slate-900" : "bg-emerald-500 hover:bg-emerald-600"}
            ${submitClassName ?? ""}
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
