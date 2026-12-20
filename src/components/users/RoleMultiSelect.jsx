import ThemeCheckbox from '../ui/ThemeCheckbox'
import FormField from '../ui/FormField'

export default function RoleMultiSelect({
  options = [],
  value = [],
  onChange,
  error,
  disabled = false,
}) {
  const selected = Array.isArray(value) ? value : []

  const toggle = (roleValue) => {
    if (disabled) return
    const next = selected.includes(roleValue)
      ? selected.filter((item) => item !== roleValue)
      : [...selected, roleValue]
    onChange(next)
  }

  return (
    <FormField id="roles" label="Roles" error={error}>
      <div className="space-y-2 border border-slate-200 dark:border-slate-700 rounded-md p-3">
        {options.length === 0 ? (
          <p className="text-sm text-slate-500">No roles available.</p>
        ) : (
          options.map((role) => (
            <ThemeCheckbox
              key={role.value}
              checked={selected.includes(role.value)}
              disabled={disabled}
              onChange={() => toggle(role.value)}
              label={role.label}
              labelClassName="text-sm text-slate-700 dark:text-slate-200"
            />
          ))
        )}
      </div>
    </FormField>
  )
}
