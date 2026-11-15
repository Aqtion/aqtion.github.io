// Redraws a photograph as a fine coloured-pencil hatching.
//
//   magick photo.png -crop WxH+X+Y +repage -resize 2400x1778! -depth 8 rgb:src.raw
//   node scripts/pencil-from-photo.mjs src.raw 2400 1778 out.raw
//   magick -size 2400x1778 -depth 8 rgb:out.raw out.png && cwebp -q 82 out.png -o public/drawing.webp
//
// The drawing is built the way one is made by hand: a pale underlayer, then
// fine straight hatching in one direction, cross-hatched in a second and a
// third where the subject is darker, short strokes for detail, and light
// graphite contours. How densely each layer is laid depends on how dark the
// subject is, so bright areas stay bare paper. Each stroke is its own pencil
// (snapped to a limited set of colours) and is rasterised here, catching on a
// simulated paper tooth. Everything random is seeded.
//
// The home page sky was made bluer before drawing, by recolouring the upper
// part of the photo (keeping its light and shade) with ImageMagick:
//   magick -size 2400x3200 gradient:'#3f8ad8'-'#8cc0ee' ov.png
//   magick base.png ov.png -compose Colorize -composite -gamma 0.72 col.png
//   magick -size 2400x3200 gradient:'#3f8ad8'-'#6fb0ec' ov2.png
//   magick col.png ov2.png -compose blend -define compose:args=28 -composite -modulate 100,120 col2.png
//   magick -size 2400x2100 gradient:white-black -sigmoidal-contrast 8,22% \
//          -evaluate multiply 0.9 -background black -gravity north -extent 2400x3200 mask.png
//   magick base.png col2.png mask.png -composite blue.png
//
// Other knobs: FADE (which sides fade to paper), STROKE (stroke scale),
// QUALITY (stroke count), CONTOUR (amount of graphite line), LIFT and SAT
// (tone), VIG (width of the fade).
//
// ERASE="x,y,w,h,dx,dy;..." (output pixels) paints over rectangles first by
// copying the patch dx,dy away, e.g. to remove cars from a road.

import { readFileSync, writeFileSync } from "node:fs"

const [rawPath, wArg, hArg, outPath = "out.raw"] = process.argv.slice(2)
const W = +wArg
const H = +hArg
const n = W * H
const PAPER = [0xf6 / 255, 0xf2 / 255, 0xe8 / 255]

function rng(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const sm = (t) => t * t * (3 - 2 * t)
function noise2(seed) {
  const r = rng(seed)
  const g = Array.from({ length: 256 }, () => r())
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  const h = (i, j) => g[p[(i + p[j & 255]) & 255]]
  return (x, y) => {
    const i = Math.floor(x)
    const j = Math.floor(y)
    const u = sm(x - i)
    const w = sm(y - j)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - w) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * w
  }
}
const N = noise2(5)
const N2 = noise2(9)
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)

/* ---------- source ---------- */

const raw = readFileSync(rawPath)
const R = new Float32Array(n)
const G = new Float32Array(n)
const B = new Float32Array(n)
for (let i = 0; i < n; i++) {
  R[i] = raw[i * 3] / 255
  G[i] = raw[i * 3 + 1] / 255
  B[i] = raw[i * 3 + 2] / 255
}
for (const spec of (process.env.ERASE || "").split(";").filter(Boolean)) {
  const [x, y, w, h, dx, dy] = spec.split(",").map((v) => Math.round(+v))
  const copy = []
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const s = (y + j + dy) * W + (x + i + dx)
      copy.push([R[s], G[s], B[s]])
    }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const a = Math.min(1, Math.min(i, w - 1 - i, j, h - 1 - j) / 6)
      const d = (y + j) * W + (x + i)
      const c = copy[j * w + i]
      R[d] += (c[0] - R[d]) * a
      G[d] += (c[1] - G[d]) * a
      B[d] += (c[2] - B[d]) * a
    }
}

function blur(src, rad, passes = 3) {
  let a = Float32Array.from(src)
  if (rad < 1) return a
  const b = new Float32Array(n)
  const win = rad * 2 + 1
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      let s = 0
      const row = y * W
      for (let x = -rad; x <= rad; x++) s += a[row + Math.min(W - 1, Math.max(0, x))]
      for (let x = 0; x < W; x++) {
        b[row + x] = s / win
        s += a[row + Math.min(W - 1, x + rad + 1)] - a[row + Math.max(0, x - rad)]
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0
      for (let y = -rad; y <= rad; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x]
      for (let y = 0; y < H; y++) {
        a[y * W + x] = s / win
        s += b[Math.min(H - 1, y + rad + 1) * W + x] - b[Math.max(0, y - rad) * W + x]
      }
    }
  }
  return a
}

// A pencil drawing sits higher in key than a photo and is cleaner in colour.
function toned(r, g, b, lift, sat) {
  const out = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  for (let i = 0; i < n; i++) {
    let cr = Math.pow(r[i], lift)
    let cg = Math.pow(g[i], lift)
    let cb = Math.pow(b[i], lift)
    const l = 0.299 * cr + 0.587 * cg + 0.114 * cb
    out[0][i] = clamp(l + (cr - l) * sat)
    out[1][i] = clamp(l + (cg - l) * sat)
    out[2][i] = clamp(l + (cb - l) * sat)
  }
  return out
}
const LIFT = +(process.env.LIFT || 0.68)
const SAT = +(process.env.SAT || 1.18)
const T = toned(blur(R, 3, 2), blur(G, 3, 2), blur(B, 3, 2), LIFT, SAT) // what we are drawing, a little simplified
const D = toned(blur(R, 1, 1), blur(G, 1, 1), blur(B, 1, 1), LIFT + 0.08, SAT) // crisp version, for detail
const U = toned(blur(R, 14), blur(G, 14), blur(B, 14), LIFT - 0.08, SAT * 0.95) // broad underpainting

// structure: where the edges are and which way they run
const lum = new Float32Array(n)
for (let i = 0; i < n; i++) lum[i] = 0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i]
const Lb = blur(lum, 2)
const Jxx = new Float32Array(n)
const Jxy = new Float32Array(n)
const Jyy = new Float32Array(n)
for (let y = 1; y < H - 1; y++)
  for (let x = 1; x < W - 1; x++) {
    const i = y * W + x
    const gx = Lb[i - W + 1] + 2 * Lb[i + 1] + Lb[i + W + 1] - Lb[i - W - 1] - 2 * Lb[i - 1] - Lb[i + W - 1]
    const gy = Lb[i + W - 1] + 2 * Lb[i + W] + Lb[i + W + 1] - Lb[i - W - 1] - 2 * Lb[i - W] - Lb[i - W + 1]
    Jxx[i] = gx * gx
    Jxy[i] = gx * gy
    Jyy[i] = gy * gy
  }
const Sxx = blur(Jxx, 9)
const Sxy = blur(Jxy, 9)
const Syy = blur(Jyy, 9)
const Exx = blur(Jxx, 2, 2)
const Exy = blur(Jxy, 2, 2)
const Eyy = blur(Jyy, 2, 2)
function percentile(arr, q) {
  const s = []
  for (let i = 0; i < n; i += 41) s.push(arr[i])
  s.sort((a, b) => a - b)
  return s[Math.floor(s.length * q)]
}
const mag = new Float32Array(n)
const edge = new Float32Array(n)
for (let i = 0; i < n; i++) {
  // flat artwork has exact zeros here, and the running sums can dip just below
  mag[i] = Math.sqrt(Math.max(0, Sxx[i] + Syy[i]))
  edge[i] = Math.sqrt(Math.max(0, Exx[i] + Eyy[i]))
}
const magN = percentile(mag, 0.97) || 1e-6
const edgeN = percentile(edge, 0.975) || 1e-6

/* ---------- the sheet ---------- */

const C = [new Float32Array(n).fill(PAPER[0]), new Float32Array(n).fill(PAPER[1]), new Float32Array(n).fill(PAPER[2])]

// paper tooth: pigment catches on the high points
const tooth = (() => {
  const r = rng(77)
  const t = new Float32Array(n)
  for (let i = 0; i < n; i++) t[i] = r()
  const fine = blur(t, 1, 1)
  for (let i = 0; i < n; i++) t[i] = clamp(0.78 + (fine[i] - 0.5) * 2.2 + (t[i] - 0.5) * 0.5, 0.3, 1)
  return t
})()

// soft irregular edge: the drawing thins out toward the border of the sheet
const VIG = +(process.env.VIG || 200)
// FADE lists the sides that fade out ("top,left,right,bottom", or "none")
const FADE = (process.env.FADE || "top,left,right,bottom").split(",")
const vignette = (x, y) => {
  if (FADE[0] === "none") return 1
  const wob = (N(x / 260, y / 260) - 0.5) * VIG * 0.9 + (N2(x / 70, y / 70) - 0.5) * VIG * 0.25
  const d = Math.min(FADE.includes("left") ? x : 1e9, FADE.includes("right") ? W - x : 1e9, FADE.includes("top") ? y * 0.7 : 1e9, FADE.includes("bottom") ? (H - y) * 1.4 : 1e9) + wob
  return sm(clamp((d - VIG * 0.04) / VIG))
}

const RAD = Math.PI / 180
// the hand's resting hatch direction drifts slowly across the sheet
const rest = (x, y) => (54 + (N(x / 420, y / 420) - 0.5) * 70) * RAD
const tangentAt = (i) => 0.5 * Math.atan2(2 * Sxy[i], Sxx[i] - Syy[i]) + Math.PI / 2
const coherence = (i) => Math.sqrt((Sxx[i] - Syy[i]) ** 2 + 4 * Sxy[i] * Sxy[i]) / (Sxx[i] + Syy[i] + 1e-9)

const STEP = 0.7
function draw(x, y, ang, len, width, alpha, cr, cg, cb, wobble = 0) {
  const dx = Math.cos(ang)
  const dy = Math.sin(ang)
  const steps = Math.max(2, Math.ceil(len / STEP))
  const hit = 1 - Math.pow(1 - alpha, (STEP / Math.max(1, width)) * 1.15)
  const half = width / 2 + 0.5
  for (let s = 0; s <= steps; s++) {
    const t = s / steps
    const o = (t - 0.5) * len
    const bend = Math.sin(t * Math.PI) * wobble
    const px = x + dx * o - dy * bend
    const py = y + dy * o + dx * bend
    const press = Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.6)
    const x0 = Math.floor(px - half)
    const y0 = Math.floor(py - half)
    const x1 = Math.ceil(px + half)
    const y1 = Math.ceil(py + half)
    for (let iy = y0; iy < y1; iy++) {
      if (iy < 0 || iy >= H) continue
      for (let ix = x0; ix < x1; ix++) {
        if (ix < 0 || ix >= W) continue
        const cov = half - Math.hypot(ix + 0.5 - px, iy + 0.5 - py)
        if (cov <= 0) continue
        const i = iy * W + ix
        const a = (cov > 1 ? 1 : cov) * hit * press * tooth[i]
        C[0][i] += (cr - C[0][i]) * a
        C[1][i] += (cg - C[1][i]) * a
        C[2][i] += (cb - C[2][i]) * a
      }
    }
  }
}

const LEVELS = 13
let total = 0

// One layer of hatching. `need(dark, edge)` says how likely a stroke is at a
// point, given how dark the subject is there (0 = paper, 1 = black).
function pass({ seed, cover, src, lighten = 0, darken = 1, cool = 0, need, angle, len: len0, width: width0, alpha, jitter = 8, follow = 0, shorten = 0 }) {
  const len = len0.map((v) => v * STROKE)
  const width = width0.map((v) => v * STROKE)
  const r = rng(seed)
  const count = Math.round((cover * n) / (((len[0] + len[1]) / 2) * ((width[0] + width[1]) / 2)))
  for (let k = 0; k < count; k++) {
    const x = r() * W
    const y = r() * H
    const u1 = r()
    const u2 = r()
    const u3 = r()
    const u4 = r()
    const u5 = r()
    const u6 = r()
    const i = (y | 0) * W + (x | 0)
    let cr = src[0][i]
    let cg = src[1][i]
    let cb = src[2][i]
    const dark = 1 - (0.299 * cr + 0.587 * cg + 0.114 * cb)
    const m = clamp(mag[i] / magN)
    if (u1 > need(dark, m) * vignette(x, y)) continue
    // every stroke is its own pencil: mostly the local colour, sometimes a
    // warmer, lighter one or a cooler, deeper one
    let k1 = darken
    let warm = 0
    if (u6 < 0.2) {
      k1 *= 1.07
      warm = 0.03
    } else if (u6 > 0.8) {
      k1 *= 0.86
      warm = -0.035
    }
    cr = cr * k1 + warm - cool
    cg = cg * k1 + warm * 0.5 - cool * 0.4
    cb = cb * k1 - warm + cool
    if (lighten) {
      cr += (PAPER[0] - cr) * lighten
      cg += (PAPER[1] - cg) * lighten
      cb += (PAPER[2] - cb) * lighten
    }
    const pj = (u5 - 0.5) * 0.06
    const q = (v) => Math.round(clamp(v + pj) * LEVELS) / LEVELS
    let a = angle(x, y)
    let jit = jitter
    if (follow && coherence(i) > follow && m > 0.2) {
      a = tangentAt(i)
      jit *= 0.5
    }
    draw(x, y, a + (u2 - 0.5) * 2 * jit * RAD, (len[0] + u3 * (len[1] - len[0])) / (1 + m * shorten), width[0] + u4 * (width[1] - width[0]), alpha * (0.8 + u5 * 0.4), q(cr), q(cg), q(cb), (u2 - 0.5) * 1.6)
    total++
  }
}

const Q = +(process.env.QUALITY || 1)
const STROKE = +(process.env.STROKE || 1) // scales every stroke, for sprites that are shown enlarged

// 1. a pale underlayer, so dark passages do not sparkle with bare paper
pass({ seed: 1, cover: 1.5 * Q, src: U, lighten: 0.5, need: (d) => clamp(d * 2.6 - 0.05), angle: rest, len: [22, 44], width: [2, 2.8], alpha: 0.28, jitter: 6 })
// 2. hatching in the local colour
pass({ seed: 2, cover: 2.5 * Q, src: T, lighten: 0.06, need: (d) => clamp(0.17 + d * 1.3), angle: rest, len: [9, 20], width: [1, 1.35], alpha: 0.56, jitter: 7, follow: 0.7, shorten: 0.6 })
// 3. cross-hatching for the middle tones and darker
pass({ seed: 3, cover: 2.3 * Q, src: T, need: (d) => clamp((d - 0.2) * 1.8), angle: (x, y) => rest(x, y) + 64 * RAD, len: [8, 17], width: [1, 1.3], alpha: 0.56, jitter: 7, follow: 0.7, shorten: 0.8 })
// 4. a third direction, cooler and deeper, for the shadows
pass({ seed: 4, cover: 2.4 * Q, src: T, darken: 0.78, cool: 0.02, need: (d) => clamp((d - 0.38) * 2.3), angle: (x, y) => rest(x, y) - 36 * RAD, len: [6, 14], width: [1, 1.25], alpha: 0.58, jitter: 8, shorten: 0.8 })
// 5. detail: short strokes of the true colour along edges and textures
pass({ seed: 5, cover: 3.2 * Q, src: D, darken: 0.93, need: (d, m) => clamp((0.05 + m * 1.3) * (0.35 + d)), angle: (x, y) => rest(x, y) + 18 * RAD, len: [4, 9], width: [0.95, 1.2], alpha: 0.62, jitter: 14, follow: 0.42, shorten: 0.3 })
pass({ seed: 6, cover: 1.8 * Q, src: D, darken: 0.74, cool: 0.015, need: (d, m) => clamp((d - 0.45) * 2 * (0.3 + m)), angle: (x, y) => rest(x, y) - 52 * RAD, len: [3.5, 8], width: [0.95, 1.15], alpha: 0.62, jitter: 16, follow: 0.42, shorten: 0.3 })

// 6. graphite contours, traced along the strongest edges
{
  const r = rng(7)
  const count = (1.6e5 * n * Q * +(process.env.CONTOUR || 1)) / (2400 * 1778)
  let lines = 0
  for (let k = 0; k < count; k++) {
    let x = r() * W
    let y = r() * H
    const u = r()
    const lenWant = 16 + r() * 70
    const i0 = (y | 0) * W + (x | 0)
    const e0 = edge[i0] / edgeN
    if (e0 < 0.62 || u > (e0 - 0.62) * 1.5 * vignette(x, y)) continue
    let ang = 0.5 * Math.atan2(2 * Exy[i0], Exx[i0] - Eyy[i0]) + Math.PI / 2
    if (r() < 0.5) ang += Math.PI
    const a = 0.14 + r() * 0.16
    for (let d = 0; d < lenWant; d += 3) {
      const i = (y | 0) * W + (x | 0)
      if (x < 2 || y < 2 || x > W - 3 || y > H - 3 || edge[i] / edgeN < 0.42) break
      let t = 0.5 * Math.atan2(2 * Exy[i], Exx[i] - Eyy[i]) + Math.PI / 2
      if (Math.cos(t - ang) < 0) t += Math.PI
      ang = t
      draw(x + Math.cos(ang) * 1.5, y + Math.sin(ang) * 1.5, ang, 3.8, 1.05 * STROKE, a, 0.32, 0.31, 0.31)
      x += Math.cos(ang) * 3
      y += Math.sin(ang) * 3
    }
    lines++
  }
  total += lines
}

/* ---------- out ---------- */

const out = Buffer.alloc(n * 3)
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x
    const v = Math.pow(vignette(x, y), 0.55) // the last strokes trail off rather than stop
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(clamp(PAPER[c] + (C[c][i] - PAPER[c]) * v) * 255)
  }
writeFileSync(outPath, out)
console.log(`${W}x${H}: ${(total / 1e6).toFixed(2)}M strokes`)
