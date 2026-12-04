export default function FormField({
  id,
  label,
  error,
  hint,
  children,
  className = "",
}) {
  return (
    <div className={`fromGroup input-area ${className}`.trim()}>
      {label ? (
        <label className="block capitalize form-label" htmlFor={id}>
          {label}
        </label>
      ) : null}

      {children}

      {error ? (
        <span className="font-Inter text-sm text-danger-500 pt-1 block">
          {error}
        </span>
      ) : null}

      {!error && hint ? (
        <p className="text-slate-500 text-xs mt-1">{hint}</p>
      ) : null}
    </div>
  );
}

export function fieldControlClass(error, extra = "") {
  return `form-control py-2 ${error ? "is-invalid border-danger-500" : ""} ${extra}`.trim();
}
