export interface Line { icon: string; title: string; amount: string; when: string }
export interface Receipt { period: string; lines: Line[]; total: string; file: string }

const W = 420
const ROW = 46

/** Draws the receipt as a picture and hands it to the browser to save. */
export function saveReceipt(r: Receipt) {
  const height = 150 + r.lines.length * ROW + 90
  const canvas = document.createElement('canvas')
  canvas.width = W * 2
  canvas.height = height * 2
  const g = canvas.getContext('2d')
  if (!g) return
  g.scale(2, 2)

  g.fillStyle = '#fefdf8'
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(W, 0)
  for (let x = W; x > 0; x -= 20) { g.lineTo(x, height - 12); g.lineTo(x - 10, height) }
  g.lineTo(0, height - 12)
  g.fill()

  const text = (value: string, x: number, y: number, font: string, color = '#2c2a3d', align: CanvasTextAlign = 'left', max?: number) => {
    g.font = `${font} system-ui, sans-serif`
    g.fillStyle = color
    g.textAlign = align
    g.fillText(value, x, y, max)
  }
  const rule = (y: number) => {
    g.strokeStyle = '#d8d4c8'
    g.setLineDash([4, 4])
    g.beginPath()
    g.moveTo(28, y)
    g.lineTo(W - 28, y)
    g.stroke()
  }

  text('Slowdays', W / 2, 52, '600 24px', '#2c2a3d', 'center')
  text(r.period, W / 2, 78, '14px', '#8b8798', 'center')
  rule(104)
  r.lines.forEach((l, i) => {
    const y = 136 + i * ROW
    text(l.icon, 28, y + 4, '18px')
    text(l.title, 62, y - 3, '15px', '#2c2a3d', 'left', 230)
    text(l.when, 62, y + 14, '11px', '#8b8798')
    text(l.amount, W - 28, y + 4, '600 15px', '#2c2a3d', 'right')
    rule(y + 24)
  })
  const end = 136 + r.lines.length * ROW + 16
  text('Total spent', 28, end, '600 16px')
  text(r.total, W - 28, end, '700 18px', '#2c2a3d', 'right')

  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = r.file
  document.body.append(link)
  link.click()
  link.remove()
}
