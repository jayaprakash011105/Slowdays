import { useEffect, useState } from 'react'

export const toast = (title: string, note = '') => window.dispatchEvent(new CustomEvent('toast', { detail: { title, note } }))

export default function Toasts() {
  const [list, setList] = useState<{ id: number; title: string; note: string }[]>([])
  useEffect(() => {
    let n = 0
    const add = (e: Event) => {
      const id = ++n
      setList((l) => [...l.slice(-2), { id, ...(e as CustomEvent).detail }])
      setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 2600)
    }
    window.addEventListener('toast', add)
    return () => window.removeEventListener('toast', add)
  }, [])
  // A manual popover sits in the top layer, so toasts stay visible over open dialogs.
  return (
    <div className="toasts" role="status" popover="manual" ref={(el) => { if (el && list.length) { el.hidePopover(); el.showPopover() } }}>
      {list.map((t) => <div key={t.id}><b>{t.title}</b>{t.note && <span>{t.note}</span>}</div>)}
    </div>
  )
}
