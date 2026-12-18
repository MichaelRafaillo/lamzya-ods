import FormField, { fieldControlClass } from '../ui/FormField'
import SettingFields from './SettingFields'
import { sectionDisplayLabel } from '../../constants/cmsSections'

export default function SettingsInspector({
  selection,
  form,
  fieldErrors = {},
  selectedSection,
  selectedBlock,
  sectionDefinition,
  blockDefinition,
  onSelect,
  onUpdatePageField,
  onUpdateSectionSetting,
  onUpdateSectionName,
  onUpdateBlockSetting,
  onAddBlock,
  onRemoveBlock,
}) {
  if (!selection || selection.kind === 'page') {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Page</p>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Page settings</h3>
          <p className="text-sm text-slate-500">Title, slug, SEO, and publish status.</p>
        </div>

        <FormField label="Title" error={fieldErrors.title} required>
          <input
            className={fieldControlClass(fieldErrors.title)}
            value={form.title}
            onChange={(event) => onUpdatePageField('title', event.target.value)}
          />
        </FormField>
        <FormField label="Slug" hint='Use "home" for the storefront homepage.' error={fieldErrors.slug}>
          <input
            className={fieldControlClass(fieldErrors.slug)}
            value={form.slug}
            onChange={(event) => onUpdatePageField('slug', event.target.value)}
            placeholder="home"
          />
        </FormField>
        <FormField label="Meta title" error={fieldErrors.meta_title}>
          <input
            className={fieldControlClass(fieldErrors.meta_title)}
            value={form.meta_title}
            onChange={(event) => onUpdatePageField('meta_title', event.target.value)}
          />
        </FormField>
        <FormField label="Meta description" error={fieldErrors.meta_description}>
          <textarea
            className={fieldControlClass(fieldErrors.meta_description)}
            rows={3}
            value={form.meta_description}
            onChange={(event) => onUpdatePageField('meta_description', event.target.value)}
          />
        </FormField>
      </div>
    )
  }

  if (!selectedSection || !sectionDefinition) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-sm text-slate-500">
        Select a section to edit its settings.
      </div>
    )
  }

  const sectionLabel = sectionDisplayLabel(selectedSection, sectionDefinition)

  if (selection.kind === 'block' && selectedBlock && blockDefinition) {
    const blockIndex = (selectedSection.blocks || []).findIndex((block) => block.id === selectedBlock.id)

    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs text-slate-500">
            <button
              type="button"
              className="hover:underline"
              onClick={() => onSelect?.({ kind: 'section', sectionId: selectedSection.id })}
            >
              {sectionLabel}
            </button>
            <span className="mx-1">/</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {blockDefinition.label} #{blockIndex + 1}
            </span>
          </p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
            {blockDefinition.label} settings
          </h3>
        </div>

        <SettingFields
          fields={blockDefinition.settings || []}
          values={selectedBlock.settings || {}}
          onChange={onUpdateBlockSetting}
        />

        <button type="button" className="btn btn-outline-danger btn-sm" onClick={onRemoveBlock}>
          Remove block
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Section</p>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{sectionLabel}</h3>
        <p className="text-sm text-slate-500">{sectionDefinition.label} · changes sync to preview</p>
      </div>

      <FormField label="Custom name" hint="Shown in the section list. Leave blank for the default type label.">
        <input
          className={fieldControlClass()}
          value={selectedSection.name || ''}
          onChange={(event) => onUpdateSectionName(event.target.value)}
          placeholder={sectionDefinition.label}
        />
      </FormField>

      <SettingFields
        fields={sectionDefinition.settings || []}
        values={selectedSection.settings || {}}
        onChange={onUpdateSectionSetting}
      />

      {(sectionDefinition.blocks || []).length > 0 ? (
        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="font-medium text-slate-900 dark:text-white">Blocks</h4>
              <p className="text-xs text-slate-500">
                Nested content. Max {sectionDefinition.max_blocks || 20}. Select a block in the tree to
                drill in.
              </p>
            </div>
            <button type="button" className="btn btn-outline-dark btn-sm" onClick={onAddBlock}>
              Add {sectionDefinition.blocks[0].label}
            </button>
          </div>

          {(selectedSection.blocks || []).length === 0 ? (
            <p className="text-sm text-slate-500">No blocks yet.</p>
          ) : (
            <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
              {(selectedSection.blocks || []).map((block, index) => {
                const blockDef =
                  sectionDefinition.blocks.find((item) => item.type === block.type) ||
                  sectionDefinition.blocks[0]
                return (
                  <li key={block.id}>
                    {blockDef.label} #{index + 1}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
