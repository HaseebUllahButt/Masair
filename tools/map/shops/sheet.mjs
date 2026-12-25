// Private proof sheet. Run from the project root with ../.pindi-play/tools/pq pic.
import { readFileSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const shops = JSON.parse(readFileSync(new URL('shops.json', import.meta.url))).shops
const dir = 'shots/lead/r4/shops'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/chromium' })
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 800 } })
  await page.evaluate(async shops => {
    const columns = 4, w = 400, h = 132
    const canvas = document.createElement('canvas')
    canvas.width = columns * w
    canvas.height = Math.ceil(shops.length / columns) * h
    document.body.style.margin = '0'
    document.body.append(canvas)
    const g = canvas.getContext('2d')
    await Promise.all(['700 33px "Noto Nastaliq Urdu"', '900 24px "Noto Sans"'].map(f => document.fonts.load(f, 'اردو Aa')))
    g.fillStyle = '#eeeeee'
    g.fillRect(0, 0, canvas.width, canvas.height)
    function line(text, font, rtl, y, height) {
      g.direction = rtl ? 'rtl' : 'ltr'
      g.textAlign = 'center'
      g.font = font
      const m = g.measureText(text)
      const top = m.actualBoundingBoxAscent, bottom = m.actualBoundingBoxDescent
      const scale = Math.min(1, (w - 26) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), height / (top + bottom))
      g.save()
      g.translate(w / 2, y)
      g.scale(scale, scale)
      g.fillText(text, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (top - bottom) / 2)
      g.restore()
    }
    for (const [i, s] of shops.entries()) {
      g.save()
      g.translate((i % columns) * w, Math.floor(i / columns) * h)
      g.fillStyle = s.bg
      g.fillRect(3, 3, w - 6, h - 28)
      g.fillStyle = s.fg
      line(s.ur, '700 32px "Noto Nastaliq Urdu"', true, 37, 57)
      line(s.name, '900 22px "Noto Sans"', false, 87, 30)
      g.fillStyle = '#26343b'
      line(`${s.side}  ·  ${s.s} m  ·  Urdu ${s.urSource}  ·  ${s.confidence}`, '14px "Noto Sans"', false, 119, 19)
      g.restore()
    }
  }, shops)
  await page.screenshot({ path: dir + '/sheet.png', fullPage: true })
  console.log(shops.length, 'signs in', dir + '/sheet.png')
} finally {
  await browser.close()
}
