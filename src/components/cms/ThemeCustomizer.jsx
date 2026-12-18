import { useMemo, useState } from 'react'
import {
  CMS_SECTION_TYPES,
  createNestedBlock,
  createSectionFromDefinition,
  createSectionId,
} from '../../constants/cmsSections'
import AddSectionModal from './AddSectionModal'
import CustomizerTopBar from './CustomizerTopBar'
import LivePreviewFrame from './LivePreviewFrame'
import SectionBlockTree from './SectionBlockTree'
import SettingsInspector from './SettingsInspector'

/**
 * Theme editor: left sections · center preview · right settings.
 * Layout uses dedicated CSS (DashCode CSS has no Tailwind JIT for arbitrary grids).
 */
export default function ThemeCustomizer({
  form,
  setForm,
  sectionTypes = CMS_SECTION_TYPES,
  fieldErrors = {},
  submitting = false,
  submitLabel = 'Save',
  storefrontPreviewHref,
  onExit,
}) {
  const definitionsList = useMemo(
    () => (sectionTypes.length ? sectionTypes : CMS_SECTION_TYPES),
    [sectionTypes],
  )

  const definitions = useMemo(() => {
    const map = new Map()
    for (const item of definitionsList) map.set(item.type, item)
    return map
  }, [definitionsList])

  const [selection, setSelection] = useState(null)
  const [viewport, setViewport] = useState('desktop')
  const [addOpen, setAddOpen] = useState(false)

  const selectedSection =
    selection?.kind === 'section' || selection?.kind === 'block'
      ? form.blocks.find((section) => section.id === selection.sectionId) || null
      : null
  const selectedDefinition = selectedSection ? definitions.get(selectedSection.type) : null
  const selectedBlock =
    selection?.kind === 'block' && selectedSection
      ? (selectedSection.blocks || []).find((block) => block.id === selection.blockId) || null
      : null
  const selectedBlockDefinition =
    selectedBlock && selectedDefinition
      ? selectedDefinition.blocks?.find((item) => item.type === selectedBlock.type) ||
        selectedDefinition.blocks?.[0] ||
        null
      : null

  const previewSelectedId =
    selection?.kind === 'section' || selection?.kind === 'block' ? selection.sectionId : null

  const inspectorKind =
    selection?.kind === 'page' ? 'Page' : selection?.kind === 'block' ? 'Block' : selection ? 'Section' : 'Settings'

  function updatePageField(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  function updateSections(nextBlocks, nextSelection = selection) {
    setForm((previous) => ({ ...previous, blocks: nextBlocks }))
    setSelection(nextSelection)
  }

  function mapSection(sectionId, mapper) {
    return form.blocks.map((section) => (section.id === sectionId ? mapper(section) : section))
  }

  function addSectionOfType(type) {
    const definition = definitions.get(type) || CMS_SECTION_TYPES[0]
    const section = createSectionFromDefinition(definition)
    const anchorId = selection?.sectionId
    const anchorIndex = form.blocks.findIndex((item) => item.id === anchorId)
    const next =
      anchorIndex >= 0
        ? [
            ...form.blocks.slice(0, anchorIndex + 1),
            section,
            ...form.blocks.slice(anchorIndex + 1),
          ]
        : [...form.blocks, section]
    updateSections(next, { kind: 'section', sectionId: section.id })
    setAddOpen(false)
  }

  function duplicateSection(sectionId) {
    const index = form.blocks.findIndex((section) => section.id === sectionId)
    if (index < 0) return
    const source = form.blocks[index]
    const clone = {
      ...structuredClone(source),
      id: createSectionId(),
      name: source.name ? `${source.name} copy` : null,
      blocks: (source.blocks || []).map((block) => ({
        ...structuredClone(block),
        id: createSectionId(),
      })),
    }
    const next = [...form.blocks.slice(0, index + 1), clone, ...form.blocks.slice(index + 1)]
    updateSections(next, { kind: 'section', sectionId: clone.id })
  }

  function deleteSection(sectionId) {
    const next = form.blocks.filter((section) => section.id !== sectionId)
    const nextSelection = selection?.sectionId === sectionId ? null : selection
    updateSections(next, nextSelection)
  }

  function addNestedBlock(sectionId) {
    const section = form.blocks.find((item) => item.id === sectionId)
    const definition = section ? definitions.get(section.type) : null
    if (!section || !definition?.blocks?.length) return
    const maxBlocks = definition.max_blocks || 20
    if ((section.blocks || []).length >= maxBlocks) return

    const block = createNestedBlock(definition.blocks[0])
    const next = mapSection(sectionId, (item) => ({
      ...item,
      blocks: [...(item.blocks || []), block],
    }))
    updateSections(next, { kind: 'block', sectionId, blockId: block.id })
  }

  function deleteBlock(sectionId, blockId) {
    const next = mapSection(sectionId, (section) => ({
      ...section,
      blocks: (section.blocks || []).filter((block) => block.id !== blockId),
    }))
    const nextSelection =
      selection?.kind === 'block' && selection.blockId === blockId
        ? { kind: 'section', sectionId }
        : selection
    updateSections(next, nextSelection)
  }

  return (
    <div className="cms-theme-editor">
      <CustomizerTopBar
        title={form.title}
        status={form.status}
        onStatusChange={(status) => updatePageField('status', status)}
        viewport={viewport}
        onViewportChange={setViewport}
        submitting={submitting}
        submitLabel={submitLabel}
        storefrontPreviewHref={storefrontPreviewHref}
        onExit={onExit}
      />

      <div className="cms-theme-editor__body">
        <SectionBlockTree
          sections={form.blocks}
          definitions={definitionsList}
          selection={selection}
          onSelect={setSelection}
          onReorderSections={(next) => updateSections(next)}
          onReorderBlocks={(sectionId, blocks) =>
            updateSections(mapSection(sectionId, (section) => ({ ...section, blocks })))
          }
          onRenameSection={(sectionId, name) =>
            updateSections(mapSection(sectionId, (section) => ({ ...section, name })))
          }
          onDuplicateSection={duplicateSection}
          onToggleDisabled={(sectionId) =>
            updateSections(
              mapSection(sectionId, (section) => ({
                ...section,
                disabled: !section.disabled,
              })),
            )
          }
          onDeleteSection={deleteSection}
          onDeleteBlock={deleteBlock}
          onAddSection={() => setAddOpen(true)}
          onAddBlock={addNestedBlock}
        />

        <LivePreviewFrame
          title={form.title || form.meta_title || 'Preview'}
          sections={form.blocks}
          selectedId={previewSelectedId}
          viewport={viewport}
          onSelectSection={(sectionId) => setSelection({ kind: 'section', sectionId })}
        />

        <aside className="cms-theme-editor__inspector">
          <div className="cms-theme-editor__inspector-header">
            <span>{inspectorKind}</span>
            {selection ? (
              <button
                type="button"
                className="cms-theme-editor__inspector-close"
                onClick={() => setSelection(null)}
              >
                Close
              </button>
            ) : null}
          </div>
          <div className="cms-theme-editor__inspector-scroll">
            {!selection ? (
              <div className="cms-theme-editor__empty">
                Select a section or Page settings on the left to edit.
              </div>
            ) : (
              <SettingsInspector
                selection={selection}
                form={form}
                fieldErrors={fieldErrors}
                selectedSection={selectedSection}
                selectedBlock={selectedBlock}
                sectionDefinition={selectedDefinition}
                blockDefinition={selectedBlockDefinition}
                onSelect={setSelection}
                onUpdatePageField={updatePageField}
                onUpdateSectionSetting={(key, value) => {
                  if (!selectedSection) return
                  updateSections(
                    mapSection(selectedSection.id, (section) => ({
                      ...section,
                      settings: { ...section.settings, [key]: value },
                    })),
                  )
                }}
                onUpdateSectionName={(name) => {
                  if (!selectedSection) return
                  updateSections(
                    mapSection(selectedSection.id, (section) => ({
                      ...section,
                      name: name.trim() || null,
                    })),
                  )
                }}
                onUpdateBlockSetting={(key, value) => {
                  if (!selectedSection || !selectedBlock) return
                  updateSections(
                    mapSection(selectedSection.id, (section) => ({
                      ...section,
                      blocks: (section.blocks || []).map((block) =>
                        block.id === selectedBlock.id
                          ? { ...block, settings: { ...block.settings, [key]: value } }
                          : block,
                      ),
                    })),
                  )
                }}
                onAddBlock={() => selectedSection && addNestedBlock(selectedSection.id)}
                onRemoveBlock={() =>
                  selectedSection &&
                  selectedBlock &&
                  deleteBlock(selectedSection.id, selectedBlock.id)
                }
              />
            )}
          </div>
        </aside>
      </div>

      <AddSectionModal
        open={addOpen}
        definitions={definitionsList}
        onClose={() => setAddOpen(false)}
        onSelect={addSectionOfType}
      />
    </div>
  )
}
