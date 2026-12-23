import { ReactNode, useRef, useState, useLayoutEffect } from 'react'
import { DatePick } from './DateCard'

export default function Modal({ title, className, onClose, children }: { title: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} className={className} onClose={onClose} aria-label={title}>
      {className !== 'openbook' && <h2>{title}</h2>}
      {children}
    </dialog>
  )
}

export interface Field { name: string; label: string; type?: string; value?: string; required?: boolean; placeholder?: string }

/** A date inside a plain form; the hidden input is what the form reads. */
function DateRow({ field }: { field: Field }) {
  const [day, setDay] = useState(field.value ?? '')
  return (
    <div className="date-label">
      {field.label}
      <DatePick label={field.label} value={day} onChange={setDay} />
      <input type="hidden" name={field.name} value={day} />
    </div>
  )
}

export function FormModal({ title, fields, onSave, onClose }: { title: string; fields: Field[]; onSave: (v: Record<string, string>) => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave(Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()])))
          onClose()
        }}
      >
        {fields.map((f, i) => f.type === 'date' ? <DateRow key={f.name} field={f} /> : (
          <label key={f.name}>
            {f.label}
            <input name={f.name} type={f.type ?? 'text'} defaultValue={f.value} required={f.required ?? true} placeholder={f.placeholder} autoFocus={i === 0} min={f.type === 'number' ? 0 : undefined} />
          </label>
        ))}
        <footer>
          <span />
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </footer>
      </form>
    </Modal>
  )
}
