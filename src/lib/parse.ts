import { addDays, dayKey } from './dates'

export type Parsed =
  | { type: 'event'; title: string; day: string; time: string }
  | { type: 'task'; title: string; day: string }
  | { type: 'money'; title: string; amount: number; day: string }
  | { type: 'water'; litres: number }

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** "dentist friday 3pm" -> an event, "groceries ₹420" -> money, "drank 2 glasses of water" or "500 ml water" -> water. */
export function parseQuick(input: string, now = new Date()): Parsed | null {
  let text = input.trim()
  if (!text) return null
  const today = dayKey(now)

  const water = text.match(/^(?:drank\s+)?(\d+(?:\.\d+)?)\s*(glass(?:es)?|ml|l|ltrs?|lit(?:er|re)s?)(?:\s+of)?(\s+water)?$/i)
  // A bare "2 l" could be anything, so litres and millilitres need the word "water".
  if (water && (water[2].toLowerCase().startsWith('glass') || water[3])) {
    const unit = water[2].toLowerCase()
    return { type: 'water', litres: Number(water[1]) * (unit.startsWith('glass') ? 0.25 : unit === 'ml' ? 0.001 : 1) }
  }

  const money = text.match(/(?:₹|\$|rs\.?\s?)\s?(\d[\d,]*(?:\.\d+)?)/i)
  if (money) {
    const title = text.replace(money[0], '').trim() || 'Spending'
    return { type: 'money', title, amount: Number(money[1].replace(/,/g, '')), day: today }
  }

  let day = today
  const when = text.match(new RegExp(`\\b(today|tomorrow|${WEEKDAYS.join('|')})\\b`, 'i'))
  if (when) {
    const word = when[1].toLowerCase()
    if (word === 'tomorrow') day = addDays(today, 1)
    else if (word !== 'today') day = addDays(today, (WEEKDAYS.indexOf(word) - now.getDay() + 7) % 7 || 7)
    text = text.replace(when[0], '')
  }

  let time = ''
  const clock = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i) ?? text.match(/\b(?:at\s+)?([01]?\d|2[0-3]):(\d{2})\b/i)
  if (clock) {
    let hour = Number(clock[1])
    const half = clock[3]?.toLowerCase()
    if (half) hour = (hour % 12) + (half === 'pm' ? 12 : 0)
    if (hour < 24) {
      time = `${String(hour).padStart(2, '0')}:${clock[2] ?? '00'}`
      text = text.replace(clock[0], '')
    }
  }

  const title = text.replace(/\s+/g, ' ').trim() || input.trim()
  return time ? { type: 'event', title, day, time } : { type: 'task', title, day }
}
