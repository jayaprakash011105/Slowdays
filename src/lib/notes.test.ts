import { describe, expect, test } from 'vitest'
import { addBox, pagesIn, toBody, toLines } from './notes'
import type { Note } from './state'

const note = (id: string, extra: Partial<Note> = {}): Note => ({ id, updatedAt: 0, book: 'a', title: id, body: '', day: '2027-01-02', ...extra })

describe('notebook pages', () => {
  test('lists pinned pages first, then oldest to newest, leaving out other books and deleted pages', () => {
    const notes = [note('new'), note('old', { day: '2027-01-01' }), note('pin', { pinned: true }), note('other', { book: 'b' }), note('gone', { deleted: true })]
    expect(pagesIn(notes, 'a').map((n) => n.id)).toEqual(['pin', 'old', 'new'])
  })

  test('keeps writing and to-do lines in the order they were put', () => {
    const body = 'Shopping\n[ ] Rice\n[x] Lemons\n\nDone by Friday'
    expect(toLines(body)).toEqual([{ text: 'Shopping' }, { text: 'Rice', done: false }, { text: 'Lemons', done: true }, { text: '' }, { text: 'Done by Friday' }])
    expect(toBody(toLines(body))).toBe(body)
  })

  test('boxes an empty line in place, and adds a to-do under a written one', () => {
    expect(addBox([{ text: '' }], 0)).toEqual({ lines: [{ text: '', done: false }], at: 0 })
    expect(addBox([{ text: '', done: false }], 0)).toEqual({ lines: [{ text: '' }], at: 0 })
    expect(addBox([{ text: 'a' }, { text: 'b' }], 0)).toEqual({ lines: [{ text: 'a' }, { text: '', done: false }, { text: 'b' }], at: 1 })
  })
})
