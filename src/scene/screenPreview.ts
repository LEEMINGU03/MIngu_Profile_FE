import * as THREE from 'three'
import { DESKTOP_VW } from './registry'
import { winRect } from '../desktop/desktopApi'
import { siteProfile } from '../content/api'

// What the console screen shows from far away: a small painting of the desktop.
export function createScreenTexture(aspect: number) {
  const TW = 1024, TH = Math.round(TW / aspect)
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const g = cv.getContext('2d')!
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  function draw() {
    const W = TW, H = TH
    let r = g.createLinearGradient(0, 0, W * .7, H); r.addColorStop(0, '#e2eeff'); r.addColorStop(.42, '#93bdf8'); r.addColorStop(1, '#2e66cf'); g.fillStyle = r; g.fillRect(0, 0, W, H)
    r = g.createRadialGradient(W * .78, H * .48, 0, W * .78, H * .48, W * .5); r.addColorStop(0, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H)
    r = g.createRadialGradient(W * .22, H * .82, 0, W * .22, H * .82, W * .4); r.addColorStop(0, 'rgba(61,127,240,.8)'); r.addColorStop(1, 'rgba(61,127,240,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H)
    ;([['#2f7bf0', 'About Me'], ['#ffcc4d', 'Projects'], ['#25b36b', 'Study Notes'], ['#1d2328', 'AI Chat']] as const).forEach(([c, n], i) => {
      rr(28, 20 + i * 86, 46, 40, 8); g.fillStyle = c; g.fill(); g.fillStyle = '#fff'; g.font = '500 13px "Nanum Gothic","Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText(n, 51, 80 + i * 86); g.textAlign = 'left'
    })
    // About Me window, drawn at the same spot/size the real one opens at (Desktop lays out at DESKTOP_VW, then scales to TW)
    const k = TW / DESKTOP_VW, { x, y, w, h } = winRect('about', DESKTOP_VW, TH / k), side = 240
    g.save(); g.scale(k, k)
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(x, y, w, h, 8); g.fillStyle = '#fff'; g.fill(); g.restore()
    g.save(); rr(x, y, w, h, 8); g.clip()
    g.fillStyle = '#f3f5f9'; g.fillRect(x, y, w, 34); g.fillStyle = '#1b1b1b'; g.font = '13px "Nanum Gothic","Noto Sans KR",sans-serif'; g.textBaseline = 'middle'; g.fillText('About Me', x + 14, y + 17)
    const top = y + 34
    g.fillStyle = '#e9edf1'
    for (let gx = x + side; gx < x + w; gx += 22) g.fillRect(gx, top, 1, h - 34)
    for (let gy = top; gy < y + h; gy += 22) g.fillRect(x + side, gy, w - side, 1)
    g.fillStyle = '#f6f5f2'; g.fillRect(x, top, side, h - 34)
    g.textBaseline = 'alphabetic'
    const head = (t: string, hx: number, hy: number) => { g.fillStyle = '#3a8fb7'; g.font = '600 17px "Nanum Gothic","Noto Sans KR",sans-serif'; g.fillText(t, hx, hy) }
    head('PROFILE', x + 24, top + 46)
    g.fillStyle = '#fff'; g.fillRect(x + 24, top + 62, 192, 192)
    if (avatar.complete && avatar.naturalWidth) { g.imageSmoothingEnabled = false; g.drawImage(avatar, x + 24, top + 62, 192, 192); g.imageSmoothingEnabled = true }
    g.fillStyle = '#222'; g.font = '600 17px "Nanum Gothic","Noto Sans KR",sans-serif'; const { nameKo, nameEn } = siteProfile.get().profile; g.fillText(nameKo + (nameEn && ` / ${nameEn}`), x + 24, top + 290, side - 48)
    g.fillStyle = '#c9c7c1'; [[150, 312], [120, 328], [170, 356], [150, 372], [110, 388]].forEach(([bw, by]) => g.fillRect(x + 24, top + by, bw, 6))
    // two columns of sections: [heading, row count]
    const colW = (w - side - 56 - 30) / 2
    const col = (cx: number, secs: [string, number][]) => {
      let cy = top + 46
      secs.forEach(([t, n]) => {
        head(t, cx, cy)
        for (let i = 0; i < n; i++) { const ry = cy + 28 + i * 26; g.fillStyle = '#c9ced6'; g.fillRect(cx, ry, 44, 6); g.fillStyle = '#8f949c'; g.fillRect(cx + 62, ry, colW * (.5 + ((i * 37 + t.length * 13) % 40) / 100), 6) }
        cy += 28 + n * 26 + 40
      })
    }
    col(x + side + 28, [['EDUCATION', 1], ['CERTIFICATION', 2], ['SKILL', 2]])
    col(x + side + 28 + colW + 30, [['EXPERIENCE', 2], ['PROJECTS', 3]])
    g.restore(); g.restore()
    g.fillStyle = 'rgba(238,242,248,.92)'; g.fillRect(0, H - 44, W, 44)
    ;['#1f6fe5', '#2f7bf0', '#ffcc4d', '#25b36b', '#1d2328'].forEach((c, i) => { rr(W / 2 - 110 + i * 46, H - 36, 30, 28, 6); g.fillStyle = c; g.fill() })
    const d = new Date(); g.fillStyle = '#1b1b1b'; g.font = '12px "Nanum Gothic","Noto Sans KR",sans-serif'; g.textAlign = 'right'
    g.fillText(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), W - 16, H - 28)
    g.fillText(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, W - 16, H - 12)
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'
    tex.needsUpdate = true
  }
  const avatar = new Image(); avatar.onload = draw; avatar.src = import.meta.env.BASE_URL + 'avatar.png'
  siteProfile.subscribe(draw) // the name arrives later
  draw()
  return { tex, draw, TW, TH }
}

export function canvasTexture(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
