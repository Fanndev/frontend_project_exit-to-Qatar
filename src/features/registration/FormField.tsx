import React, { type ReactNode } from "react";
import { AlertCircle } from "lucide-react";

export interface FormFieldProps {
  name: string;
  label?: string;
  labelsMap?: Record<string, string>;
  required?: boolean;
  errors?: Record<string, string>;
  icon?: ReactNode;
  children: ReactNode;
  helperText?: string;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  name,
  label,
  labelsMap,
  required = false,
  errors = {},
  icon,
  children,
  helperText,
  className = "",
}) => {
  const displayLabel = label || (labelsMap && labelsMap[name]) || name;
  const hasError = !!errors[name];

  return (
    <div className={`space-y-1.5 ${className}`} id={`field-${name}`}>
      <label
        id={`${name}-label`}
        htmlFor={name}
        className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5"
      >
        {icon && <span className="text-gray-400">{icon}</span>}
        <span>{displayLabel}</span>
        {required && <span className="text-brand-primary">*</span>}
      </label>
      {React.isValidElement<Record<string, unknown>>(children) &&
      typeof children.type === "string"
        ? React.cloneElement(children, {
            id: children.type === "div" ? `${name}-group` : name,
            "aria-invalid": hasError || undefined,
            "aria-describedby": hasError ? `${name}-error` : undefined,
            "aria-labelledby": `${name}-label`,
            ...(children.type === "div" ? { role: "group", tabIndex: -1 } : {}),
          })
        : children}
      {hasError ? (
        <p
          id={`${name}-error`}
          role="alert"
          className="text-xs text-rose-600 font-semibold flex items-center gap-1 pt-0.5"
        >
          <AlertCircle size={13} className="shrink-0" />
          <span>{errors[name]}</span>
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-gray-400 font-medium">{helperText}</p>
      ) : null}
    </div>
  );
};

export default FormField;
