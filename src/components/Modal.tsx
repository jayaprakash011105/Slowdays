import { ReactNode, useEffect, useRef } from 'react'

export default function Modal({ title, className, onClose, children }: { title: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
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
        {fields.map((f, i) => (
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
