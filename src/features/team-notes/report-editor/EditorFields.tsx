import type { ReactNode } from "react";
import type { Errors } from "./editorData";
type FieldProps = {
  path: string;
  label: string;
  value: string;
  change: (value: string) => void;
  errors: Errors;
  hint?: string;
  compact?: boolean;
};
const described = (path: string, hint?: string, error?: string) =>
  [hint && `${path}-hint`, error && `${path}-error`]
    .filter(Boolean)
    .join(" ") || undefined;
function Messages({
  path,
  hint,
  error,
}: {
  path: string;
  hint?: string;
  error?: string;
}) {
  return (
    <>
      {hint && (
        <p
          id={`${path}-hint`}
          className="text-xs leading-5 text-muted-foreground"
        >
          {hint}
        </p>
      )}
      {error && (
        <p id={`${path}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
export function EditorInput({
  path,
  label,
  value,
  change,
  errors,
  hint,
  compact = false,
  multiline,
  type = "text",
  maxLength = 2000,
}: FieldProps & {
  multiline?: boolean;
  type?: "text" | "date" | "number";
  maxLength?: number;
}) {
  const props = {
    id: path,
    value,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => change(event.target.value),
    "aria-invalid": !!errors[path],
    "aria-describedby": described(path, hint, errors[path]),
    required: label.endsWith("*"),
    className:
      "min-h-11 w-full min-w-0 rounded-lg border border-input bg-background text-base sm:text-sm",
  };
  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={path}
        className={`block text-sm font-medium ${compact ? "xl:sr-only" : ""}`}
      >
        {label}
      </label>
      {multiline ? (
        <textarea
          {...props}
          maxLength={maxLength}
          className={`${props.className} min-h-28`}
        />
      ) : (
        <input
          {...props}
          type={type}
          maxLength={type === "text" ? maxLength : undefined}
          inputMode={type === "number" ? "numeric" : undefined}
        />
      )}
      <Messages path={path} hint={hint} error={errors[path]} />
    </div>
  );
}
export function EditorSelect({
  path,
  label,
  value,
  change,
  errors,
  hint,
  compact = false,
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={path}
        className={`block text-sm font-medium ${compact ? "xl:sr-only" : ""}`}
      >
        {label}
      </label>
      <select
        id={path}
        value={value}
        onChange={(event) => change(event.target.value)}
        required={label.endsWith("*")}
        aria-invalid={!!errors[path]}
        aria-describedby={described(path, hint, errors[path])}
        className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background text-base sm:text-sm"
      >
        {children}
      </select>
      <Messages path={path} hint={hint} error={errors[path]} />
    </div>
  );
}
export function FormSection({
  title,
  children,
  path,
  errors = {},
}: {
  title: string;
  children: ReactNode;
  path?: string;
  errors?: Errors;
}) {
  return (
    <section
      id={path}
      tabIndex={-1}
      className="admin-panel min-w-0 space-y-4 p-4 sm:p-5"
    >
      <h3 className="!font-sans text-base font-semibold">{title}</h3>
      {path && errors[path] && (
        <p className="text-sm text-destructive">{errors[path]}</p>
      )}
      {children}
    </section>
  );
}
export type FormProps = {
  draft: import("./editorData").Draft;
  change: (draft: import("./editorData").Draft) => void;
  errors: Errors;
};
export type Confirm = (
  message: string,
  action: () => void,
  cancel?: () => void,
) => void;
export function AdditionalNotes({ draft, change, errors }: FormProps) {
  return (
    <EditorInput
      path="report_data.notes"
      label="Catatan tambahan"
      value={draft.notes}
      change={(notes) => change({ ...draft, notes })}
      errors={errors}
      multiline
      hint="Input manual, opsional. Maksimal 2.000 karakter."
    />
  );
}
