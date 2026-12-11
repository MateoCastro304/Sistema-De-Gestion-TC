import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Button, TrashButton } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { DOCUMENT_TYPES, type DocumentType } from '../types/quotation-request'
import {
  acceptAttribute,
  checkFiles,
  DOCUMENT_GROUP,
  fileMeta,
  formatsLine,
  isSingleFile,
  type DocumentFiles,
} from '../utils/documents'

interface DocumentsFieldProps {
  value: DocumentFiles
  onChange: (value: DocumentFiles) => void
  disabled?: boolean
}

/**
 * La documentación de la solicitud (CU-13): los cuatro grupos del
 * prototipo, cada uno con su botón y su zona para soltar archivos. Cada
 * archivo se valida al elegirlo (formato y 50 MB): el rechazado se avisa en
 * su grupo y no se pierde nada de lo demás. Se sube recién después del alta.
 */
export function DocumentsField({ value, onChange, disabled = false }: DocumentsFieldProps) {
  const [errors, setErrors] = useState<Partial<Record<DocumentType, string>>>({})
  const [dragging, setDragging] = useState<DocumentType | null>(null)

  function add(type: DocumentType, files: File[]) {
    if (files.length === 0) return
    const { accepted, error } = checkFiles(type, files)
    setErrors((current) => ({ ...current, [type]: error ?? undefined }))
    if (accepted.length === 0) return
    // El PDF de la solicitud es uno solo: el nuevo reemplaza al anterior.
    const next = isSingleFile(type) ? accepted.slice(-1) : [...value[type], ...accepted]
    onChange({ ...value, [type]: next })
  }

  function remove(type: DocumentType, index: number) {
    onChange({ ...value, [type]: value[type].filter((_, i) => i !== index) })
  }

  return (
    <div className="documents">
      {DOCUMENT_TYPES.map((type) => (
        <DocumentGroup
          key={type}
          type={type}
          files={value[type]}
          error={errors[type]}
          dragging={dragging === type}
          disabled={disabled}
          onAdd={(files) => add(type, files)}
          onRemove={(index) => remove(type, index)}
          onDragChange={(over) => setDragging(over ? type : null)}
        />
      ))}
    </div>
  )
}

interface DocumentGroupProps {
  type: DocumentType
  files: File[]
  error?: string
  dragging: boolean
  disabled: boolean
  onAdd: (files: File[]) => void
  onRemove: (index: number) => void
  onDragChange: (over: boolean) => void
}

function DocumentGroup({ type, files, error, dragging, disabled, onAdd, onRemove, onDragChange }: DocumentGroupProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const group = DOCUMENT_GROUP[type]
  const single = isSingleFile(type)
  const titleId = `documents-${type}`

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    onDragChange(false)
    if (!disabled) onAdd(Array.from(event.dataTransfer.files))
  }

  return (
    <div
      role="group"
      aria-labelledby={titleId}
      className={cn('documents__group', dragging && 'documents__group--over', error && 'documents__group--error')}
      onDragOver={(event) => {
        event.preventDefault()
        if (!dragging) onDragChange(true)
      }}
      onDragLeave={() => onDragChange(false)}
      onDrop={handleDrop}
    >
      <div className="documents__head">
        <div className="documents__text">
          <strong id={titleId}>{group.title}</strong>
          <span className="documents__formats">{formatsLine(type)}</span>
          {group.help && <span className="documents__help">{group.help}</span>}
        </div>
        <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={disabled}>
          {single ? 'Elegir archivo' : 'Elegir archivos'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={acceptAttribute(type)}
          multiple={!single}
          onChange={(event) => {
            const chosen = Array.from(event.target.files ?? [])
            // Se vacía para que elegir el mismo archivo otra vez vuelva a avisar.
            event.target.value = ''
            onAdd(chosen)
          }}
        />
      </div>

      {files.length > 0 && (
        <ul className="documents__files">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="documents__file">
              <span className="documents__file-text">
                <span className="documents__file-name">{file.name}</span>
                <span className="documents__file-meta">{fileMeta(file)}</span>
              </span>
              <TrashButton label={`Quitar ${file.name}`} onClick={() => onRemove(index)} disabled={disabled} />
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="field-alert" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
