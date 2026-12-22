/** Days are local calendar days written as YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

/** The Monday of the week a day falls in. */
export const weekStart = (day: string) => addDays(day, -((new Date(`${day}T12:00`).getDay() + 6) % 7))
