/**
 * Nieve que cae sobre la ventana y cuaja encima de algunos elementos.
 * Cada elemento guarda la altura de la nieve por columnas; cuando un lado se
 * carga demasiado, resbala hacia el borde y cae en copos sueltos.
 */
const COLUMN = 2 // px de ancho de cada columna de nieve
const HEADROOM = 24 // espacio libre sobre el elemento para dibujar el montón
const GRAVITY = 260
const LEVEL = 0.14 // por debajo de unos 8 grados, la pantalla cuenta como nivelada

interface Flake { x: number; y: number; r: number; speed: number; phase: number }
interface Crumb { x: number; y: number; vx: number; vy: number; r: number; life: number }

const random = (min: number, max: number) => min + Math.random() * (max - min)
const ease = (n: number) => n * n * (3 - 2 * n)
const clamp = (n: number) => Math.min(1, Math.max(0, n))
/**
 * Inclinación lateral de la pantalla: -1 a la izquierda, 0 nivelada, 1 a la derecha.
 * iOS solo da acceso al sensor si se pide tras un toque, así que ahí se pide al
 * tocar uno de los elementos nevados y no nada más entrar.
 */
function watchTilt(elements: Element[], onTilt: (tilt: number) => void) {
  const read = ({ beta, gamma }: DeviceOrientationEvent) => {
    if (beta === null || gamma === null) return
    const rad = Math.PI / 180
    // En el iPad, screen.orientation cuenta el giro desde horizontal y el sensor desde
    // vertical; window.orientation usa la misma referencia que el sensor
    const turn = (window.orientation ?? screen.orientation?.angle ?? 0) * rad
    const x = Math.sin(gamma * rad) * Math.cos(beta * rad)
    const y = -Math.sin(beta * rad)
    const side = x * Math.cos(turn) - y * Math.sin(turn)
    onTilt(Math.sign(side) * Math.max(0, Math.abs(side) - LEVEL))
  }
  // Donde no hace falta permiso, funciona ya; donde sí, no llega nada hasta tenerlo
  addEventListener('deviceorientation', read)
  const sensor = window.DeviceOrientationEvent as
    | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
    | undefined
  if (!sensor?.requestPermission) return

  const taps = new AbortController()
  const ask = async () => {
    taps.abort()
    if ((await sensor.requestPermission!().catch(() => 'denied')) === 'granted') {
      removeEventListener('deviceorientation', read)
      addEventListener('deviceorientation', read)
    }
  }
  for (const element of elements) element.addEventListener('click', ask, { signal: taps.signal })
}

const isDark = () => document.documentElement.dataset.theme === 'dark'

function makeCanvas(position: 'fixed' | 'absolute') {
  const canvas = document.createElement('canvas')
  canvas.className = 'snow'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.position = position
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')!
  const resize = (width: number, height: number) => {
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }
  return { canvas, ctx, resize }
}

class Pile {
  left = 0
  top = 0
  width = 0
  private radius = 0
  private snow = new Float32Array(0)
  /** Lo que se dibuja: sigue a `snow` con suavidad para que no dé saltos */
  private shown = new Float32Array(0)
  /** Altura máxima de cada columna: más baja hacia los bordes */
  private limit = new Float32Array(0)
  private layer = makeCanvas('absolute')
  private sides = [-1, 1].map((dir) => ({ dir, slide: 0, loose: 0, tolerance: random(0.75, 0.95) }))

  constructor(private element: Element, private drop: (crumb: Crumb) => void) {}

  measure() {
    const box = this.element.getBoundingClientRect()
    this.left = box.left + scrollX
    this.top = box.top + scrollY
    this.layer.canvas.style.left = `${this.left}px`
    this.layer.canvas.style.top = `${this.top - HEADROOM}px`
    if (box.width === this.width) return

    this.width = box.width
    this.radius = parseFloat(getComputedStyle(this.element).borderTopLeftRadius) || 0
    const count = Math.max(2, Math.floor(this.width / COLUMN))
    const before = this.snow
    this.snow = Float32Array.from({ length: count }, (_, i) => before[Math.floor((i / count) * before.length)] ?? 0)
    this.shown = this.snow.slice()
    const height = Math.min(15, 7 + this.width * 0.025)
    const phase = random(0, 6)
    this.limit = Float32Array.from({ length: count }, (_, i) => {
      const edge = Math.min(i, count - 1 - i) * COLUMN
      const waves = 1 + 0.12 * Math.sin(i * 0.09 + phase) + 0.06 * Math.sin(i * 0.23 + phase * 2)
      return 1 + (height - 1) * Math.sin((clamp(edge / 44) * Math.PI) / 2) * waves
    })
    this.layer.resize(this.width, HEADROOM + this.radius + 4)
  }

  /** Altura de la superficie, en coordenadas del documento */
  surface(x: number) {
    const i = Math.floor((x - this.left) / COLUMN)
    return this.top - (this.shown[i] ?? 0)
  }

  covers(x: number) {
    return x >= this.left && x < this.left + this.width
  }

  add(x: number, r: number) {
    const center = (x - this.left) / COLUMN
    const spread = 5
    const peak = r * 0.9
    for (let i = Math.max(0, Math.floor(center - spread * 3)); i < Math.min(this.snow.length, center + spread * 3); i++) {
      this.snow[i] += peak * Math.exp(-(((i - center) / spread) ** 2) / 2)
    }
  }

  step(dt: number, tilt: number) {
    const { snow, limit } = this
    const count = snow.length
    const middle = count >> 1
    const steep = Math.abs(tilt)

    for (const side of this.sides) {
      // `at(0)` es la columna del borde y crece hacia el centro
      const at = (n: number) => (side.dir < 0 ? n : count - 1 - n)

      // Con la pantalla inclinada, toda la nieve resbala hacia el lado bajo
      if (steep > 0.01) {
        side.slide = 0
        if (side.dir === Math.sign(tilt)) {
          const share = Math.min(0.9, (steep * 450 * dt) / COLUMN)
          for (let n = 0; n < count; n++) {
            const moved = snow[at(n)] * share
            snow[at(n)] -= moved
            if (n > 0) snow[at(n - 1)] += moved
            else side.loose += moved * COLUMN
          }
        }
      } else if (side.slide > 0) {
        side.slide -= dt
        const reach = Math.floor(count * 0.42)
        const speed = 55 * ease(clamp(side.slide / 0.8))
        for (let n = 0; n < reach; n++) {
          const moved = snow[at(n)] * Math.min(0.9, (speed * ease(1 - n / reach) * dt) / COLUMN)
          snow[at(n)] -= moved
          if (n > 0) snow[at(n - 1)] += moved
          else side.loose += moved * COLUMN
        }
      } else {
        let total = 0
        let full = 0
        for (let n = 0; n < middle; n++) {
          const i = at(n)
          const excess = Math.max(0, snow[i] - limit[i]) * Math.min(1, dt * 8)
          snow[i] -= excess
          if (n > 0) snow[at(n - 1)] += excess
          else side.loose += excess * COLUMN
          total += snow[i]
          full += limit[i]
        }
        if (total > full * side.tolerance) {
          side.slide = random(1.6, 2.4)
          side.tolerance = random(0.75, 0.95)
        }
      }

      while (side.loose > 7) {
        side.loose -= 7
        this.drop({
          x: side.dir < 0 ? this.left + random(-2, 2) : this.left + this.width + random(-2, 2),
          y: this.top + this.radius * 0.6 + random(-3, 2),
          vx: side.dir * random(4, 22),
          vy: random(0, 20),
          r: random(0.8, 1.9),
          life: random(0.8, 1.5),
        })
      }
    }

    // La nieve se asienta: los bultos se redondean poco a poco
    let previous = snow[0]
    for (let i = 1; i < count - 1; i++) {
      const current = snow[i]
      snow[i] += (previous + snow[i + 1] - 2 * current) * Math.min(0.25, dt * 3)
      previous = current
    }
    for (let i = 0; i < count; i++) this.shown[i] += (snow[i] - this.shown[i]) * Math.min(1, dt * 5)
  }

  draw() {
    const { ctx } = this.layer
    ctx.clearRect(0, 0, this.width, HEADROOM + this.radius + 4)
    const dark = isDark()
    // Sobre fondo blanco la nieve necesita un contorno azulado para verse
    if (!dark) {
      ctx.fillStyle = '#a9bfd6'
      this.trace(ctx, 0)
    }
    const fill = ctx.createLinearGradient(0, HEADROOM - 14, 0, HEADROOM + 4)
    fill.addColorStop(0, dark ? '#f4f8fd' : '#fbfdff')
    fill.addColorStop(1, dark ? '#c3d1e2' : '#d3e1ef')
    ctx.fillStyle = fill
    this.trace(ctx, dark ? 0 : 1)
  }

  private trace(ctx: CanvasRenderingContext2D, inset: number) {
    const { shown, radius } = this
    const count = shown.length
    const x = (i: number) => (i / (count - 1)) * this.width
    // El montón se apoya en la esquina redondeada del elemento
    const base = (i: number) => {
      const inside = Math.max(0, radius - Math.min(x(i), this.width - x(i)))
      return HEADROOM + radius - Math.sqrt(radius * radius - inside * inside)
    }
    ctx.beginPath()
    for (let i = 0; i < count; i++) ctx.lineTo(x(i), base(i) - Math.max(0, shown[i] - inset))
    // y por delante asoma un poco sobre él, de forma irregular
    for (let i = count - 1; i >= 0; i--) {
      const lip = Math.min(3, shown[i] * 0.3) * (0.7 + 0.3 * Math.sin(i * 0.31))
      ctx.lineTo(x(i), base(i) + Math.max(0, lip - inset * 0.5))
    }
    ctx.fill()
  }
}

export function startSnow(selector: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const sky = makeCanvas('fixed')
  const flakes: Flake[] = []
  let crumbs: Crumb[] = []
  const elements = [...document.querySelectorAll(selector)]
  const piles = elements.map((el) => new Pile(el, (crumb) => crumbs.push(crumb)))
  let width = 0
  let height = 0
  let tilt = 0
  let target = 0

  const newFlake = (y: number): Flake => {
    const r = random(1, 2.8)
    return { x: random(0, width), y, r, speed: 18 + r * 14, phase: random(0, 6) }
  }

  const measure = () => {
    for (const pile of piles) pile.measure()
    const { clientWidth } = document.documentElement
    if (clientWidth === width && innerHeight === height) return
    width = clientWidth
    height = innerHeight
    sky.resize(width, height)
    const count = Math.min(110, Math.round((width * height) / 12000))
    while (flakes.length < count) flakes.push(newFlake(random(-height, 0)))
    flakes.length = count
  }

  let last = performance.now()
  const frame = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000)
    last = now
    tilt += (target - tilt) * Math.min(1, dt * 6)
    const { ctx } = sky
    const offset = scrollY
    const visible = piles.filter((p) => p.top > offset - 40 && p.top < offset + height + 40)

    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = isDark() ? '#e8f0fa' : '#a9c1da'

    ctx.globalAlpha = 0.8
    for (const flake of flakes) {
      const before = flake.y + offset
      flake.y += flake.speed * dt
      flake.phase += dt
      flake.x += (Math.sin(flake.phase) * 9 + tilt * flake.speed * 1.5) * dt
      if (flake.x < -5) flake.x = width + 5
      else if (flake.x > width + 5) flake.x = -5
      const pile = visible.find((p) => p.covers(flake.x) && before <= p.surface(flake.x) && flake.y + offset > p.surface(flake.x))
      if (pile) pile.add(flake.x, flake.r)
      if (pile || flake.y > height + 5) Object.assign(flake, newFlake(-5))
      ctx.beginPath()
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2)
      ctx.fill()
    }

    crumbs = crumbs.filter((crumb) => (crumb.life -= dt) > 0)
    for (const crumb of crumbs) {
      crumb.vy = Math.min(230, crumb.vy + GRAVITY * dt)
      crumb.vx += tilt * GRAVITY * dt
      crumb.x += crumb.vx * dt
      crumb.y += crumb.vy * dt
      ctx.globalAlpha = Math.min(0.9, crumb.life * 1.6)
      ctx.beginPath()
      ctx.arc(crumb.x, crumb.y - offset, crumb.r, 0, Math.PI * 2)
      ctx.fill()
    }

    for (const pile of piles) {
      // Donde no se está mirando también nieva, pero sin dibujar los copos
      const seen = visible.includes(pile)
      if (!seen && Math.random() < pile.width * 0.0035 * dt) pile.add(pile.left + random(0, pile.width), random(1, 2.8))
      pile.step(dt, tilt)
      if (seen) pile.draw()
    }
    requestAnimationFrame(frame)
  }

  // Al desplegar un texto o girar el móvil, los elementos cambian de sitio
  new ResizeObserver(measure).observe(document.body)
  addEventListener('resize', measure)
  watchTilt(elements, (value) => (target = value))
  measure()
  requestAnimationFrame(frame)
}
