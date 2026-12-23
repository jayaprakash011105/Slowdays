import { Book } from './state'

export type Status = 'reading' | 'want' | 'finished'

export const statusOf = (b: Book): Status => (b.page >= b.pages ? 'finished' : b.want ? 'want' : 'reading')

export const shareRead = (b: Book) => Math.min(1, b.page / b.pages)

/** Moves the bookmark. Reading a wished-for book starts it, and the last page records the day. */
export function withPage(b: Book, page: number, today: string): Book {
  const next = Math.min(b.pages, Math.max(0, page))
  return { ...b, page: next, want: next > 0 ? undefined : b.want, finishedOn: next >= b.pages ? b.finishedOn ?? today : undefined }
}

/** Finished this year. Books with no recorded day count towards it. */
export const finishedIn = (books: Book[], year: string) => books.filter((b) => statusOf(b) === 'finished' && (b.finishedOn ?? year).startsWith(year))

/** How many books ahead (or behind, if negative) of an even pace through the year. */
export function pace(done: number, goal: number, today: string): number {
  const year = Number(today.slice(0, 4))
  const day = (Date.parse(today) - Date.parse(`${year}-01-01`)) / 86400000 + 1
  const length = (Date.parse(`${year + 1}-01-01`) - Date.parse(`${year}-01-01`)) / 86400000
  return done - Math.floor((goal * day) / length)
}
