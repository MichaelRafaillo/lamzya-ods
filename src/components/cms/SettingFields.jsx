import FormField, { fieldControlClass } from '../ui/FormField'
import ThemeCheckbox from '../ui/ThemeCheckbox'
import ImageSettingField from './ImageSettingField'

export default function SettingFields({ fields, values, onChange }) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const value = values?.[field.key]

        if (field.type === 'image') {
          return (
            <ImageSettingField
              key={field.key}
              label={field.label}
              value={value || ''}
              required={field.required}
              onChange={(next) => onChange(field.key, next)}
            />
          )
        }

        if (field.type === 'checkbox') {
          return (
            <ThemeCheckbox
              key={field.key}
              checked={Boolean(value)}
              label={field.label}
              onChange={(event) => onChange(field.key, event.target.checked)}
            />
          )
        }

        if (field.type === 'range') {
          const min = field.min ?? 0
          const max = field.max ?? 100
          const step = field.step ?? 1
          const current = value ?? field.default ?? min
          return (
            <FormField key={field.key} label={`${field.label}${field.unit ? ` (${field.unit})` : ''}`}>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={current}
                  className="w-full"
                  onChange={(event) => onChange(field.key, Number(event.target.value))}
                />
                <span className="w-12 text-right text-sm text-slate-500">{current}</span>
              </div>
            </FormField>
          )
        }

        if (field.type === 'select') {
          return (
            <FormField key={field.key} label={field.label} required={field.required}>
              <select
                className={fieldControlClass()}
                value={value ?? ''}
                onChange={(event) => onChange(field.key, event.target.value)}
              >
                {(field.options || []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </FormField>
          )
        }

        if (field.type === 'color') {
          return (
            <FormField key={field.key} label={field.label}>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={value || field.default || '#1c1f24'}
                  onChange={(event) => onChange(field.key, event.target.value)}
                />
                <input
                  type="text"
                  className={fieldControlClass()}
                  value={value || ''}
                  onChange={(event) => onChange(field.key, event.target.value)}
                />
              </div>
            </FormField>
          )
        }

        if (field.type === 'textarea') {
          return (
            <FormField key={field.key} label={field.label} required={field.required}>
              <textarea
                className={fieldControlClass()}
                rows={4}
                value={value ?? ''}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            </FormField>
          )
        }

        return (
          <FormField key={field.key} label={field.label} required={field.required}>
            <input
              type={field.type === 'url' ? 'url' : 'text'}
              className={fieldControlClass()}
              value={value ?? ''}
              onChange={(event) => onChange(field.key, event.target.value)}
            />
          </FormField>
        )
      })}
    </div>
  )
}
