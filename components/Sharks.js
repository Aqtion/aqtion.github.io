import { useEffect, useRef } from "react"

// Pencil-drawn sharks, seen from above, swimming around the sky behind the
// home page text. They stay inside the sky and pass underneath the glass
// panel that holds the text.
//
// Each shark follows its own kind of route (see ROUTES) and keeps its
// distance from the others, so they spread out. Steering is continuous: the
// heading only ever changes through a smoothed turn rate, so there are no
// snaps or flips. The sprite is cut into
// slices hinged nose-to-tail, and a wave travelling down those hinges makes
// the body undulate; the spine also bends into every turn.
//
// Sprites come from art/sprites/shark-*.svg via scripts/build-sprites.sh.
// In the sprite the shark runs the full width, nose to the right.

const SLICES = 12
const BAND = 0.6 // the shark occupies the middle 60% of the square sprite's height

// size: sprite width in px. speed: px/s. turn: how sharply it wanders (rad/s).
// wag: tail-beat amplitude in degrees. sway: slow S-curves added to the path.
// burst: chance per second of a sudden dart.
const CAST = [
  { name: "whale", route: "laps", size: 280, speed: 26, turn: 0.1, wag: 5, beat: 1.6, sway: 0, burst: 0 },
  { name: "white", route: "circle", size: 200, speed: 52, turn: 0.16, wag: 7, beat: 2.6, sway: 0, burst: 0.03 },
  { name: "hammerhead", route: "eight", size: 180, speed: 44, turn: 0.14, wag: 9, beat: 2.8, sway: 0.3, burst: 0 },
  { name: "blacktip", route: "roam", size: 140, speed: 70, turn: 0.35, wag: 9, beat: 4.2, sway: 0, burst: 0.14 },
  { name: "leopard", route: "edges", size: 120, speed: 34, turn: 0.25, wag: 11, beat: 3.2, sway: 0.25, burst: 0 },
]

// Each route keeps a point for its shark to swim toward. `u` is the shark's own
// progress along the route; it only advances while the shark is keeping up.
const ROUTES = {
  // long crossings from one side of the sky to the other, at a new height each time
  laps(s, W, H) {
    if (!s.goal || Math.hypot(s.goal.x - s.x, s.goal.y - s.y) < 90) {
      s.side = s.side === 1 ? 0 : 1
      s.goal = { x: W * (s.side ? 0.9 : 0.1), y: H * (0.2 + 0.6 * Math.random()) }
    }
    return s.goal
  },
  // wide circles around a centre that drifts slowly back and forth
  circle(s, W, H, time) {
    const r = Math.min(H * 0.36, W * 0.2, 230)
    const cx = W * (0.5 + 0.3 * Math.sin(time * 0.045 + s.seed[0]))
    return { x: cx + Math.cos(s.u / r) * r, y: H * 0.5 + Math.sin(s.u / r) * r, moving: true }
  },
  // a broad figure of eight across the whole sky
  eight(s, W, H) {
    const a = W * 0.36
    const k = s.u / (a * 1.4)
    return { x: W / 2 + Math.sin(k) * a, y: H / 2 + Math.sin(k * 2) * H * 0.3, moving: true }
  },
  // wherever takes its fancy: a new random spot each time it arrives or gets bored
  roam(s, W, H, time) {
    if (!s.goal || time > s.until || Math.hypot(s.goal.x - s.x, s.goal.y - s.y) < 70) {
      s.goal = { x: W * (0.08 + 0.84 * Math.random()), y: H * (0.12 + 0.76 * Math.random()) }
      s.until = time + 7 + Math.random() * 6
    }
    return s.goal
  },
  // patrols the outside of the sky, anticlockwise
  edges(s, W, H) {
    const w = W * 0.82
    const h = H * 0.66
    let d = ((s.u % (2 * (w + h))) + 2 * (w + h)) % (2 * (w + h))
    let x
    let y
    if (d < w) [x, y] = [w - d, 0]
    else if ((d -= w) < h) [x, y] = [0, d]
    else if ((d -= h) < w) [x, y] = [d, h]
    else [x, y] = [w, h - (d - w)]
    return { x: W * 0.09 + x, y: H * 0.17 + y, moving: true }
  },
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

function Shark({ name, size }) {
  const sw = size / SLICES
  const bh = size * BAND
  // slices are nested, each hinged on the one in front of it
  let chain = null
  for (let i = SLICES - 1; i >= 0; i--) {
    chain = (
      <div
        className="shark-slice"
        style={{ left: i === 0 ? -sw : -sw, top: i === 0 ? -bh / 2 : 0, width: sw, height: bh }}
      >
        <div
          className="shark-skin"
          style={{
            width: sw + 1.5,
            height: bh,
            backgroundImage: `url(/sprites/shark-${name}.webp)`,
            backgroundSize: `${size}px ${size}px`,
            backgroundPosition: `${-(size - (i + 1) * sw)}px ${-(size * (1 - BAND)) / 2}px`,
          }}
        />
        {chain}
      </div>
    )
  }
  return <div className="shark">{chain}</div>
}

export default function Sharks() {
  const root = useRef(null)

  useEffect(() => {
    const host = root.current
    const els = Array.from(host?.children || [])
    if (!els.length) return

    // the size of the sky they swim in
    let W = 0
    let H = 0
    let scale = 1
    const measure = () => {
      const r = host.getBoundingClientRect()
      W = r.width
      H = r.height
      scale = W < 700 ? 0.5 : W < 1100 ? 0.75 : 1
    }
    measure()

    const sharks = els.map((el, i) => {
      const spec = CAST[i]
      return {
        el,
        slices: Array.from(el.querySelectorAll(".shark-slice")),
        spec,
        x: W * (0.1 + 0.8 * ((i * 0.618) % 1)),
        y: H * (0.2 + 0.6 * ((i * 0.382 + 0.2) % 1)),
        h: (i * 2.4) % (Math.PI * 2),
        omega: 0,
        v: spec.speed,
        phase: i * 1.7,
        burst: 0,
        seed: [1.3 + i * 0.71, 2.9 + i * 1.37, 0.4 + i * 2.1],
        u: i * 400,
        side: i % 2,
        goal: null,
        until: 0,
      }
    })

    const render = (s) => {
      s.el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) rotate(${s.h.toFixed(4)}rad) scale(${scale})`
      const lean = Math.max(-1, Math.min(1, s.omega / 1.2)) // bend into the turn
      const effort = 0.75 + 0.5 * Math.min(2, s.v / s.spec.speed - 0.5)
      for (let i = 1; i < s.slices.length; i++) {
        const t = i / (SLICES - 1)
        const wave = s.spec.wag * effort * Math.pow(t, 1.6) * Math.sin(s.phase - i * 0.55)
        const a = wave - lean * 5.5 * (0.35 + t * 0.65)
        s.slices[i].style.transform = `rotate(${a.toFixed(2)}deg)`
      }
    }
    sharks.forEach((s) => {
      render(s)
      s.el.classList.add("is-ready")
    })

    const observer = new ResizeObserver(() => {
      measure()
      sharks.forEach(render)
    })
    observer.observe(host)

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => observer.disconnect()

    const clampTurn = (v, max) => Math.max(-max, Math.min(max, v))
    let last = performance.now()
    let frame
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = now / 1000
      const margin = Math.min(70, W * 0.08, H * 0.16)

      for (const s of sharks) {
        const { spec, seed } = s
        // wander: a slow, smooth, never-repeating drift in turn rate
        let want =
          spec.turn *
          (Math.sin(time * 0.23 * seed[0] + seed[1]) * 0.6 +
            Math.sin(time * 0.11 * seed[1] + seed[2]) * 0.7 +
            Math.sin(time * 0.47 * seed[2] + seed[0]) * 0.3)
        if (spec.sway) want += spec.sway * Math.sin(time * 0.9 + seed[0])

        // head for the next point on its own route
        const goal = ROUTES[spec.route](s, W, H, time)
        const gap = Math.hypot(goal.x - s.x, goal.y - s.y)
        if (goal.moving && gap < 170) s.u += s.v * dt * 1.25
        const seek = clampTurn(wrap(Math.atan2(goal.y - s.y, goal.x - s.x) - s.h) * 1.1, 0.9)
        want += seek

        // give the others room: turn away from any shark that is close
        for (const o of sharks) {
          if (o === s) continue
          const dx = s.x - o.x
          const dy = s.y - o.y
          const d = Math.hypot(dx, dy)
          const room = (spec.size + o.spec.size) * 0.55 * scale
          if (d > room || d < 1) continue
          want += clampTurn(wrap(Math.atan2(dy, dx) - s.h) * 1.4, 1.1) * (1 - d / room)
        }

        // and never wander far outside the sky
        const out = Math.max(margin - s.x, s.x - (W - margin), margin - s.y, s.y - (H - margin), 0)
        if (out > 0) {
          const steer = clampTurn(wrap(Math.atan2(H / 2 - s.y, W / 2 - s.x) - s.h) * 1.3, 1.1)
          want += (steer - want) * Math.min(1, out / (margin * 2))
        }
        want = clampTurn(want, 1.25)

        // the turn rate itself is eased, so the heading has no kinks
        s.omega += (want - s.omega) * Math.min(1, dt * 1.8)
        s.h += s.omega * dt

        // speed: gentle surges, plus the odd dart for the quick ones
        if (spec.burst && s.burst <= 0 && Math.random() < spec.burst * dt) s.burst = 1
        s.burst = Math.max(0, s.burst - dt * 0.7)
        const cruise = spec.speed * (1 + 0.22 * Math.sin(time * 0.31 * seed[1] + seed[0]))
        const target = cruise * (1 + 1.5 * s.burst * s.burst)
        s.v += (target - s.v) * Math.min(1, dt * 2.2)

        s.x += Math.cos(s.h) * s.v * dt
        s.y += Math.sin(s.h) * s.v * dt
        // the tail beats faster the faster it swims
        s.phase += dt * spec.beat * (0.55 + 0.6 * (s.v / spec.speed))
        render(s)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={root} className="sharks" aria-hidden="true">
      {CAST.map((s) => (
        <Shark key={s.name} name={s.name} size={s.size} />
      ))}
    </div>
  )
}
