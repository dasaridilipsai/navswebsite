const $ = s => document.querySelector(s)
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/* Theme: follow the system until the visitor picks one */
const theme = $('.theme'), sysDark = matchMedia('(prefers-color-scheme: dark)')
const setTheme = t => { root.dataset.theme = t; theme.setAttribute('aria-pressed', t === 'dark') }
const saved = () => { try { return localStorage.getItem('theme') } catch { return null } }
setTheme(root.dataset.theme)
theme.onclick = () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')
  try { localStorage.setItem('theme', root.dataset.theme) } catch {}
}
sysDark.onchange = e => saved() || setTheme(e.matches ? 'dark' : 'light')

/* Menu, and links to sections that do not exist yet */
const menu = $('#menu'), burger = $('.burger'), toast = $('.toast')
const openMenu = on => { menu.classList.toggle('open', on); burger.setAttribute('aria-expanded', on) }
burger.onclick = () => openMenu(!menu.classList.contains('open'))
addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { openMenu(false); burger.focus() }
})
addEventListener('pointerdown', e => { if (!e.target.closest('#menu, .burger')) openMenu(false) })
let toastTimer
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]')
  if (!a || (a.hash && $(a.hash))) return // starts working by itself once a section with that id exists
  e.preventDefault()
  openMenu(false)
  if (!a.hash) return
  toast.textContent = 'This section comes next'
  toast.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('on'), 2400)
})

/* Navbar logo: plays on load, again on hover */
const mark = $('.mark')
if (calm.matches) mark.classList.remove('play')
mark.addEventListener('animationend', e => { if (e.animationName === 'sweep') mark.classList.remove('play') })
$('.brand').addEventListener('pointerenter', () => { if (!calm.matches) mark.classList.add('play') })

/* Navbar gets slimmer once the page is scrolled */
const shrink = () => $('.bar').classList.toggle('small', scrollY > 24 && !calm.matches)
addEventListener('scroll', shrink, { passive: true })
shrink()

/* Entrance: split the headline into the lines it wraps to, let them rise, then put the plain text back */
if (root.classList.contains('intro')) {
  const h1 = $('h1'), text = h1.textContent, lines = []
  h1.innerHTML = text.split(' ').map(w => `<span>${w}</span>`).join(' ')
  let top
  for (const w of h1.children) {
    if (w.offsetTop !== top) { top = w.offsetTop; lines.push([]) }
    lines.at(-1).push(w.textContent)
  }
  h1.innerHTML = lines.map((l, i) => `<span class="line" style="--i:${i}"><span>${l.join(' ')} </span></span>`).join('')
  const rise = 800 + (lines.length - 1) * 100
  root.style.setProperty('--after', rise + 'ms')
  root.classList.add('go')
  const done = () => { if (root.classList.contains('intro')) { h1.textContent = text; root.classList.remove('intro', 'go') } }
  setTimeout(done, rise + 900)
  addEventListener('resize', done, { once: true })
}

/* Mouse only: crosshair cursor, stronger grid lines around the pointer, and a slight tilt of the 3D logo */
const tilt = { x: 0, y: 0 } // -1 to 1, read by the 3D logo
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const cur = $('.cur'), hero = $('.hero'), grid = $('.grid'), spot = $('.spot')
  let mx = 0, my = 0, started = false, held = null // held: what the button went down on
  const leave = () => { root.classList.remove('cursor'); spot.classList.remove('on'); tilt.x = tilt.y = 0 }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    mx = e.clientX; my = e.clientY
    // Over the scrollbar, or outside the window during a drag, the system cursor takes over
    if (mx < 0 || my < 0 || mx >= root.clientWidth || my >= innerHeight) return leave()
    cur.style.transform = `translate(${Math.round(mx)}px,${Math.round(my)}px)`
    if (!started) { started = true; requestAnimationFrame(follow) }
    root.classList.add('cursor')
    const over = !calm.matches && hero.contains(e.target), r = $('.stage').getBoundingClientRect()
    const side = (v, mid, size) => over ? Math.max(-1, Math.min(1, (v - mid) / size)) : 0
    tilt.x = side(mx, r.x + r.width / 2, innerWidth / 2)
    tilt.y = side(my, r.y + r.height / 2, innerHeight / 2)
    spot.classList.toggle('on', !calm.matches && !e.target.closest('.bar'))
  })
  root.addEventListener('pointerleave', leave)
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') leave()
    else if (!e.button) held = e.target
  })
  for (const up of ['pointerup', 'pointercancel', 'blur']) addEventListener(up, () => held = null)
  const follow = () => {
    // Checked every frame, because scrolling also changes what is under the pointer
    const el = held || document.elementFromPoint(mx, my)
    const logo = !!el?.matches('.stage.ready canvas')
    cur.classList.toggle('logo', logo)
    cur.classList.toggle('link', !logo && !!el?.closest('a, button'))
    cur.classList.toggle('press', !!held)
    // The spot moves with the pointer while its lines stay locked to the page grid
    const g = grid.getBoundingClientRect(), x = mx - g.x - 125, y = my - g.y - 125
    const cell = parseFloat(getComputedStyle(spot).backgroundSize)
    spot.style.transform = `translate(${x}px,${y}px)`
    spot.style.backgroundPosition = `${(g.width - cell) / 2 - x}px ${-y}px`
    requestAnimationFrame(follow)
  }
}

/* Note below the hero: its line draws, then the text fades in */
if (!calm.matches) {
  const note = $('.note')
  note.classList.add('wait')
  new IntersectionObserver(([e], seen) => {
    if (e.isIntersecting) { note.classList.remove('wait'); seen.disconnect() }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .3 }).observe(note)
}

/* Strip: 8 copies, so half of them (one loop) is wider than any screen and keeps the black/grey order */
const strip = $('.strip ul'), places = [...strip.children]
for (let i = 1; i < 8; i++) for (const li of places) {
  const copy = li.cloneNode(true)
  copy.setAttribute('aria-hidden', 'true')
  strip.append(copy)
}

/* Hero logo in 3D. If WebGL is missing the flat logo image simply stays */
async function hero3d() {
  const { w, h, parts, edges, tex } = NAVS_LOGO
  const stage = $('.stage'), canvas = $('.stage canvas'), hint = $('.hint')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 100, 20000)
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), .04).texture

  const map = await new THREE.TextureLoader().loadAsync(tex)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  map.repeat.set(1 / w, 1 / h) // geometry UVs are logo pixels measured from the centre
  map.offset.set(.5, .5)
  const face = new THREE.MeshBasicMaterial({ map }) // unlit, so the artwork keeps its exact colours
  const gold = new THREE.MeshStandardMaterial({ color: 0xc07d18, metalness: 1, roughness: .34 })

  const logo = new THREE.Group()
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => new THREE.Vector2(a[i * 2], a[i * 2 + 1]))
  const toShape = ({ o, h }) => {
    const shape = new THREE.Shape(pts(o))
    shape.holes = h.map(x => new THREE.Path(pts(x)))
    return shape
  }
  for (const { d, s } of parts) {
    const geo = new THREE.ExtrudeGeometry(s.map(toShape), { depth: d, bevelEnabled: false })
    // Each cap group holds the back half first, then the front: artwork in front, plain gold behind
    geo.groups = geo.groups.flatMap(g => g.materialIndex ? [g] : [
      { start: g.start, count: g.count / 2, materialIndex: 1 },
      { start: g.start + g.count / 2, count: g.count / 2, materialIndex: 0 }])
    const mesh = new THREE.Mesh(geo, [face, gold])
    mesh.position.z = -28 // shared back plane, so turning happens around the middle
    logo.add(mesh)
  }
  // Dark mode only: a thin gold edge just behind the front of the dark parts and lettering
  const edge = new THREE.Group()
  const light = new THREE.MeshBasicMaterial({ color: 0xfdd057 })
  for (const { d, s, z } of edges) {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(s.map(toShape), { depth: d, bevelEnabled: false }), light)
    mesh.position.z = z - 28
    edge.add(mesh)
  }
  logo.add(edge)
  scene.add(logo)

  let drawn = '' // what the last frame showed, so a still logo costs nothing
  const fit = () => {
    const { clientWidth: cw, clientHeight: ch } = stage
    if (!cw || !ch) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(cw, ch, false)
    camera.aspect = cw / ch
    const worldH = Math.max(h, w / camera.aspect) / .92
    camera.position.z = worldH / 2 / Math.tan(camera.fov * Math.PI / 360) + 30
    camera.updateProjectionMatrix()
    drawn = ''
  }
  new ResizeObserver(fit).observe(stage)
  fit()

  const BACK = 3000 // ms to drift home after a drag
  let yaw = 0, pitch = 0, from = null, grab = null, tx = 0, ty = 0, last = performance.now()
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return
    canvas.setPointerCapture(e.pointerId)
    grab = { x: e.clientX, y: e.clientY, yaw, pitch }
    from = null
  })
  canvas.addEventListener('pointermove', e => {
    if (!grab) return
    yaw = grab.yaw + (e.clientX - grab.x) * .009
    pitch = THREE.MathUtils.clamp(grab.pitch + (e.clientY - grab.y) * .006, -.7, .7)
    if (Math.abs(e.clientX - grab.x) > 4) hint.classList.add('done')
  })
  canvas.addEventListener('lostpointercapture', () => {
    grab = null
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)) // go home the short way round
    from = { yaw, pitch, t: performance.now() }
  })

  renderer.setAnimationLoop(() => {
    const now = performance.now()
    if (from) {
      const p = Math.min((now - from.t) / BACK, 1), left = (1 + Math.cos(Math.PI * p)) / 2
      yaw = from.yaw * left; pitch = from.pitch * left
      if (p === 1) from = null
    }
    // Tilt towards the pointer: at most 5 degrees in total, held during a drag
    if (!grab) {
      const k = 1 - Math.exp((last - now) / 260)
      tx += (tilt.x * .075 - tx) * k
      ty += (tilt.y * .044 - ty) * k
    }
    last = now
    edge.visible = root.dataset.theme === 'dark'
    const frame = [pitch + ty, yaw + tx].map(v => v.toFixed(4)) + edge.visible
    if (frame === drawn) return
    drawn = frame
    logo.rotation.set(pitch + ty, yaw + tx, 0)
    // Shadow is as wide as the logo looks from the front: its width plus a little of its depth
    const a = yaw + tx
    stage.style.setProperty('--turn', Math.min(1, Math.abs(Math.cos(a)) + .09 * Math.abs(Math.sin(a))).toFixed(3))
    renderer.render(scene, camera)
    stage.classList.add('ready')
  })
}
addEventListener('DOMContentLoaded', () => // three.js and the shapes load after this file, so the headline never waits for them
  hero3d().catch(e => console.warn('3D logo unavailable, showing the flat logo', e)))
