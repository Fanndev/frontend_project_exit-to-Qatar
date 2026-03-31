import React, { useState, useEffect } from "react";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
// import { Switch } from "./ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { RichTextEditor } from "./RichText";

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

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full  ">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 ">
        {fields.map((field) => {
          const isFullWidth = ["textarea", "file", "richtext"].includes(
            field.type,
          );

          return (
            <div
              key={field.name}
              className={`space-y-2 ${isFullWidth ? "md:col-span-2" : ""}`}
            >
              <Label htmlFor={field.name}>{field.label}</Label>

              {field.type === "textarea" ? (
                <Textarea
                  id={field.name}
                  name={field.name}
                  placeholder={field.placeholder}
                  value={(formData[field.name] as string) || ""}
                  onChange={handleChange}
                  required={field.required}
                  className="min-h-25"
                />
              ) : field.type === "select" ? (
                <Select
                  value={(formData[field.name] as string) || ""}
                  onValueChange={(val) => handleSelectChange(field.name, val)}
                  required={field.required}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={field.placeholder || "Pilih..."}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options?.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.type === "file" ? (
                <div className="flex flex-col gap-2">
                  <Input
                    id={field.name}
                    name={field.name}
                    type="file"
                    onChange={handleFileChange}
                    accept="image/*"
                    required={field.required}
                    className="cursor-pointer file:text-primary"
                  />
                  {formData[field.name] instanceof File && (
                    <p className="text-xs text-muted-foreground">
                      Terpilih: {(formData[field.name] as File).name}
                    </p>
                  )}
                </div>
              ) : field.type === "boolean" ? (
                <div className="flex gap-0 border border-border rounded-md overflow-hidden w-fit">
                  {[
                    { label: "Aktif", value: true },
                    { label: "Tidak Aktif", value: false },
                  ].map((opt) => {
                    const isSelected =
                      (formData[field.name] as boolean) === opt.value;
                    return (
                      <label
                        key={String(opt.value)}
                        className={`px-5 py-1.5 text-sm cursor-pointer select-none border-r last:border-r-0 border-border transition-colors
            ${
              isSelected
                ? "bg-secondary text-primary font-medium"
                : "bg-background text-muted-foreground"
            }`}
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
              ) : field.type === "date" ? (
                <Input
                  id={field.name}
                  name={field.name}
                  type="date"
                  value={(formData[field.name] as string) || ""}
                  onChange={handleChange}
                  required={field.required}
                  className="cursor-pointer"
                />
              ) : field.type === "richtext" ? (
                <RichTextEditor
                  name={field.name}
                  value={(formData[field.name] as string) || ""}
                  onChange={(name, val) =>
                    setFormData((prev) => ({ ...prev, [name]: val }))
                  }
                  placeholder={field.placeholder}
                />
              ) : (
                <Input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  placeholder={field.placeholder}
                  value={(formData[field.name] as string | number) || ""}
                  onChange={handleChange}
                  required={field.required}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-4 border-t">
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full md:w-auto min-w-45 bg-green-500"
        >
          {isLoading
            ? "Memproses..."
            : submitLabel || (initialData ? "Update Data" : "Simpan Data")}
        </Button>
      </div>
    </form>
  );
};
