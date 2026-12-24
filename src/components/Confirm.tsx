import { CircleHelp, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import Modal from './Modal'

interface Question { title: string; note: string; yes: string; danger: boolean; answer: (ok: boolean) => void }

/** Asks in a card of our own, in place of the browser's warning box. */
export const ask = (title: string, note: string, yes = 'Delete', danger = true) =>
  new Promise<boolean>((answer) => window.dispatchEvent(new CustomEvent<Question>('ask', { detail: { title, note, yes, danger, answer } })))

export default function Confirms() {
  const [question, setQuestion] = useState<Question | null>(null)
  useEffect(() => {
    const show = (e: Event) => setQuestion((e as CustomEvent<Question>).detail)
    window.addEventListener('ask', show)
    return () => window.removeEventListener('ask', show)
  }, [])

  if (!question) return null
  const reply = (ok: boolean) => {
    question.answer(ok)
    setQuestion(null)
  }
  const Icon = question.danger ? Trash2 : CircleHelp
  return (
    <Modal title={question.title} className={question.danger ? 'confirm danger' : 'confirm'} onClose={() => reply(false)}>
      <i><Icon size={20} /></i>
      <p>{question.note}</p>
      {/* Cancel comes first, so it is the one the Enter key lands on. */}
      <div>
        <button onClick={() => reply(false)}>Cancel</button>
        <button className="yes" onClick={() => reply(true)}>{question.yes}</button>
      </div>
    </Modal>
  )
}
