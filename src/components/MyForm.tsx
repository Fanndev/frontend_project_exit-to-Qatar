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

// 1. Tipe Data Konfigurasi Field yang Lebih Lengkap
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
    | "file";
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string }[]; // Khusus untuk Select
  defaultValue?: any;
}

interface DynamicFormProps {
  fields: FormFieldConfig[];
  onSubmit: (data: Record<string, any>) => void;
  initialData?: Record<string, any> | null;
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
  const [formData, setFormData] = useState<Record<string, any>>({});

  useEffect(() => {
    const initialState: Record<string, any> = {};
    fields.forEach((field) => {
      initialState[field.name] =
        initialData?.[field.name] ?? field.defaultValue ?? "";
    });
    setFormData(initialState);
  }, [fields, initialData]);

  // Handle Input Standar (Text, Number, Email)
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? Number(value) : value,
    }));
  };

  // Handle Select
  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle File Upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.name;
    const file = e.target.files?.[0] || null;
    setFormData((prev) => ({ ...prev, [name]: file }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fields.map((field) => {
          const isFullWidth = ["textarea", "file"].includes(field.type);

          return (
            <div
              key={field.name}
              className={`space-y-2 ${isFullWidth ? "md:col-span-2" : ""}`}
            >
              <Label htmlFor={field.name}>{field.label}</Label>

              {/* Render berdasarkan tipe */}
              {field.type === "textarea" ? (
                <Textarea
                  id={field.name}
                  name={field.name}
                  placeholder={field.placeholder}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                  required={field.required}
                  className="min-h-25"
                />
              ) : field.type === "select" ? (
                <Select
                  value={formData[field.name] || ""}
                  onValueChange={(val: any) =>
                    handleSelectChange(field.name, val)
                  }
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
                      Terpilih: {formData[field.name].name}
                    </p>
                  )}
                </div>
              ) : (
                <Input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  placeholder={field.placeholder}
                  value={formData[field.name] || ""}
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
