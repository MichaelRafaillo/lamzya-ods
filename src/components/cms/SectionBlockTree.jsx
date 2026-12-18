import { useMemo, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Icon } from '@iconify/react'
import { sectionDisplayLabel } from '../../constants/cmsSections'

function SortableRow({ id, children, className = '' }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
      }}
      className={className}
    >
      <button
        type="button"
        className="cursor-grab px-1 text-slate-400"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        <Icon icon="heroicons-outline:bars-3" className="text-base" />
      </button>
      {children}
    </div>
  )
}

function SectionActions({ disabled, onRename, onDuplicate, onToggleDisabled, onDelete }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button
        type="button"
        className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
        aria-label="Section actions"
        onClick={(event) => {
          event.stopPropagation()
          setOpen((value) => !value)
        }}
      >
        <Icon icon="heroicons-outline:ellipsis-vertical" />
      </button>
      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-10 cursor-default"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-20 mt-1 w-40 rounded-md border border-slate-200 bg-white py-1 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700"
              onClick={() => {
                setOpen(false)
                onRename()
              }}
            >
              Rename
            </button>
            <button
              type="button"
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700"
              onClick={() => {
                setOpen(false)
                onDuplicate()
              }}
            >
              Duplicate
            </button>
            <button
              type="button"
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700"
              onClick={() => {
                setOpen(false)
                onToggleDisabled()
              }}
            >
              {disabled ? 'Show section' : 'Hide section'}
            </button>
            <button
              type="button"
              className="block w-full px-3 py-1.5 text-left text-danger-500 hover:bg-slate-50 dark:hover:bg-slate-700"
              onClick={() => {
                setOpen(false)
                onDelete()
              }}
            >
              Delete
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}

export default function SectionBlockTree({
  sections,
  definitions,
  selection,
  onSelect,
  onReorderSections,
  onReorderBlocks,
  onRenameSection,
  onDuplicateSection,
  onToggleDisabled,
  onDeleteSection,
  onDeleteBlock,
  onAddSection,
  onAddBlock,
}) {
  const [expanded, setExpanded] = useState(() => new Set(sections.map((section) => section.id)))

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const definitionMap = useMemo(() => {
    const map = new Map()
    for (const item of definitions) map.set(item.type, item)
    return map
  }, [definitions])

  function toggleExpanded(sectionId) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(sectionId)) next.delete(sectionId)
      else next.add(sectionId)
      return next
    })
  }

  function handleSectionDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = sections.findIndex((section) => section.id === active.id)
    const newIndex = sections.findIndex((section) => section.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    onReorderSections(arrayMove(sections, oldIndex, newIndex))
  }

  const pageSelected = selection?.kind === 'page'

  return (
    <aside className="cms-theme-editor__sidebar">
      <div className="cms-theme-editor__sidebar-header">
        <h3>Sections</h3>
        <p>Select a section or group to edit</p>
      </div>

      <div className="cms-theme-editor__sidebar-scroll">
        <button
          type="button"
          className={`cms-theme-editor__tree-item${pageSelected ? ' is-selected' : ''}`}
          onClick={() => onSelect({ kind: 'page' })}
        >
          <Icon icon="heroicons-outline:cog-6-tooth" className="text-lg" />
          <span className="font-medium text-sm">Page settings</span>
        </button>

        <div className="cms-theme-editor__group-label">Template</div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleSectionDragEnd}>
          <SortableContext items={sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-1">
              {sections.map((section) => {
                const definition = definitionMap.get(section.type)
                const label = sectionDisplayLabel(section, definition)
                const isSelected =
                  (selection?.kind === 'section' || selection?.kind === 'block') &&
                  selection.sectionId === section.id
                const hasBlocks = (definition?.blocks || []).length > 0
                const isExpanded = expanded.has(section.id)
                const nested = section.blocks || []

                return (
                  <div key={section.id}>
                    <SortableRow
                      id={section.id}
                      className={`cms-theme-editor__tree-item${
                        isSelected && selection?.kind === 'section' ? ' is-selected' : ''
                      }${section.disabled ? ' is-disabled' : ''}`}
                    >
                      {hasBlocks ? (
                        <button
                          type="button"
                          className="px-0.5"
                          aria-label={isExpanded ? 'Collapse' : 'Expand'}
                          onClick={() => toggleExpanded(section.id)}
                        >
                          <Icon
                            icon={isExpanded ? 'heroicons-outline:chevron-down' : 'heroicons-outline:chevron-right'}
                            className="text-sm"
                          />
                        </button>
                      ) : (
                        <span className="w-4" />
                      )}
                      <button
                        type="button"
                        className="min-w-0 flex-1 truncate text-left text-sm font-medium"
                        onClick={() => onSelect({ kind: 'section', sectionId: section.id })}
                      >
                        {label}
                        {section.disabled ? (
                          <span className="ml-1 text-[10px] uppercase tracking-wide opacity-70">Hidden</span>
                        ) : null}
                      </button>
                      <SectionActions
                        disabled={Boolean(section.disabled)}
                        onRename={() => {
                          const next = window.prompt('Section name', section.name || label)
                          if (next === null) return
                          onRenameSection(section.id, next.trim() || null)
                        }}
                        onDuplicate={() => onDuplicateSection(section.id)}
                        onToggleDisabled={() => onToggleDisabled(section.id)}
                        onDelete={() => onDeleteSection(section.id)}
                      />
                    </SortableRow>

                    {hasBlocks && isExpanded ? (
                      <div className="ml-5 mt-1 space-y-1 border-l border-slate-200 pl-2 dark:border-slate-700">
                        <NestedBlockList
                          section={section}
                          definition={definition}
                          selection={selection}
                          onSelect={onSelect}
                          onReorderBlocks={onReorderBlocks}
                          onDeleteBlock={onDeleteBlock}
                        />
                        <button
                          type="button"
                          className="flex w-full items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:bg-white dark:hover:bg-slate-800"
                          onClick={() => onAddBlock(section.id)}
                        >
                          <Icon icon="heroicons-outline:plus" />
                          Add {definition.blocks[0]?.label || 'block'}
                        </button>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </SortableContext>
        </DndContext>

        {sections.length === 0 ? (
          <p className="px-2 py-3 text-sm text-slate-500">No sections yet. Add one to start the template.</p>
        ) : null}
      </div>

      <div className="cms-theme-editor__sidebar-footer">
        <button type="button" className="btn btn-dark btn-sm w-full" onClick={onAddSection}>
          Add section
        </button>
      </div>
    </aside>
  )
}

function NestedBlockList({ section, definition, selection, onSelect, onReorderBlocks, onDeleteBlock }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const blocks = section.blocks || []

  function handleDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = blocks.findIndex((block) => block.id === active.id)
    const newIndex = blocks.findIndex((block) => block.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    onReorderBlocks(section.id, arrayMove(blocks, oldIndex, newIndex))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={blocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
        {blocks.map((block, index) => {
          const blockDef =
            definition.blocks.find((item) => item.type === block.type) || definition.blocks[0]
          const selected =
            selection?.kind === 'block' &&
            selection.sectionId === section.id &&
            selection.blockId === block.id

          return (
            <SortableRow
              key={block.id}
              id={block.id}
              className={`cms-theme-editor__tree-item${selected ? ' is-selected' : ''}`}
            >
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left text-xs font-medium"
                onClick={() =>
                  onSelect({ kind: 'block', sectionId: section.id, blockId: block.id })
                }
              >
                {blockDef?.label || block.type} #{index + 1}
              </button>
              <button
                type="button"
                className="rounded p-1 text-slate-400 hover:text-danger-500"
                aria-label="Remove block"
                onClick={() => onDeleteBlock(section.id, block.id)}
              >
                <Icon icon="heroicons-outline:trash" className="text-sm" />
              </button>
            </SortableRow>
          )
        })}
      </SortableContext>
    </DndContext>
  )
}
