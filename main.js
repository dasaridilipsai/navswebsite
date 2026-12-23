const $ = s => document.querySelector(s)
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/* Theme: follow the system until the visitor picks one */
const theme = $('.theme'), sysDark = matchMedia('(prefers-color-scheme: dark)')
const setTheme = t => { root.dataset.theme = t; theme.setAttribute('aria-pressed', t === 'dark') }
const comparing = 'compare' in root.dataset // opened with ?look=
if (comparing) $(`.looks a:nth-child(${root.dataset.look})`).setAttribute('aria-current', 'page')
const key = 'theme' + (comparing ? root.dataset.look : '') // while comparing, each look remembers its own mode
const saved = () => { try { return localStorage.getItem(key) } catch { return null } }
setTheme(root.dataset.theme)
theme.onclick = () => {
  const to = root.dataset.theme === 'dark' ? 'light' : 'dark', change = () => setTheme(to)
  if (calm.matches || !document.startViewTransition) change()
  else document.startViewTransition(change) // the whole page fades, see styles.css
  if (!calm.matches) theme.querySelector('i').animate({ translate: ['-110%', '110%'] }, { duration: 900, easing: 'ease-in-out' }) // the shine
  try { localStorage.setItem(key, to) } catch {}
}
sysDark.onchange = e => comparing || saved() || setTheme(e.matches ? 'dark' : 'light')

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
  if (a.matches('.btn')) { a.classList.add('swept'); setTimeout(() => a.classList.remove('swept'), 1400) } // the light sweep, for touch
  toast.textContent = 'This section comes next'
  toast.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('on'), 2400)
})

/* Navbar logo: plays on load, again on hover */
const brand = $('.brand')
if (calm.matches) brand.classList.remove('play')
brand.addEventListener('animationend', e => { if (e.target.matches('.sweep')) brand.classList.remove('play') })
brand.addEventListener('pointerenter', () => { if (!calm.matches) brand.classList.add('play') })

/* Navbar gets slimmer once the page is scrolled */
const shrink = () => $('.bar').classList.toggle('is-scrolled', scrollY > 24 && !calm.matches)
addEventListener('scroll', shrink, { passive: true })
shrink()

/* Entrance: split the headline into the lines it wraps to, let them rise, then put the plain text back */
const enter = () => {
  const h1 = $('h1'), text = h1.textContent, lines = []
  h1.innerHTML = text.split(' ').map(w => `<span>${w}</span>`).join(' ')
  let top
  for (const w of h1.children) {
    if (w.offsetTop !== top) { top = w.offsetTop; lines.push([]) }
    lines.at(-1).push(w.textContent)
  }
  h1.innerHTML = lines.map((l, i) => `<span class="line" style="--i:${i}"><span>${l.join(' ')} </span></span>`).join('')
  const rise = 1200 + (lines.length - 1) * 140
  root.style.setProperty('--after', rise + 'ms')
  root.classList.add('go')
  const done = () => { if (root.classList.contains('intro')) { h1.textContent = text; root.classList.remove('intro', 'go') } }
  setTimeout(done, rise + 1700)
  addEventListener('resize', done, { once: true })
}
// The font decides where lines break, so wait for it, but never longer than 1.2s
if (root.classList.contains('intro')) {
  Promise.race([document.fonts.load(getComputedStyle($('h1')).font), new Promise(r => setTimeout(r, 1200))]).catch(() => {}).then(() => { play(); enter() })
}

/* Signature animation: DESIGN draws the lines, BUILD raises the towers, DELIVER fills in gold and marble */
const act = { name: '', t: 0 } // read by the 3D logo on every frame
let drawn3d // resolves once the 3D logo has drawn a frame, or has failed and the flat image takes over
const ready3d = new Promise(r => drawn3d = r)
const wait = ms => new Promise(r => setTimeout(r, ms))
async function play() {
  if (act.name || calm.matches) return
  const visual = $('.visual')
  delete names.dataset.glow
  const phase = name => { act.name = visual.dataset.phase = name; act.t = performance.now() }
  phase('design')
  await Promise.all([wait(1750), Promise.race([ready3d, wait(8000)])]) // on a slow phone the drawing waits for the 3D
  phase('build')
  await wait(1550)
  phase('deliver')
  await wait(1700)
  act.name = ''
  delete visual.dataset.phase
  names.dataset.glow = 'spark'
  if (root.dataset.theme === 'dark') dust()
}
$('.words').onclick = play

/* The spark runs along both gold lines once, then only a faint shine returns every 8 seconds */
const names = $('.names')
names.addEventListener('animationend', e => { if (e.animationName === 'glint' && e.target.matches('.words *')) names.dataset.glow = 'idle' })
function dust() { // fine gold particles shed by the spark, which sink a little and fade
  const canvas = $('.names canvas'), c = canvas.getContext('2d'), k = Math.min(devicePixelRatio, 3)
  const w = canvas.clientWidth, h = canvas.clientHeight, line = $('.names p'), x0 = 30 + line.offsetLeft, start = performance.now()
  canvas.width = w * k; canvas.height = h * k
  c.fillStyle = '#f3cf8a'
  const r = Math.random, bits = Array.from({ length: innerWidth < 768 ? 16 : 30 }, () => {
    const at = r()
    return { born: at * 1400, x: x0 + at * line.offsetWidth, y: 30 + line.offsetHeight * r(), vx: 5 + r() * 16, vy: -9 + r() * 10, size: .4 + r() * .7, life: 1300 + r() * 1300 }
  })
  const draw = now => {
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, w, h)
    if (now - start > 4200 || names.dataset.glow === undefined || root.dataset.theme !== 'dark') return
    for (const b of bits) {
      const t = now - start - b.born, s = t / 1000
      if (t < 0 || t > b.life) continue
      c.globalAlpha = Math.min(1, t / 150) * (1 - t / b.life) * .9
      c.beginPath()
      c.arc(b.x + b.vx * s, b.y + b.vy * s + 7 * s * s, b.size, 0, 7)
      c.fill()
    }
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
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
    const logo = !!el?.closest('.stage.ready')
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

/* Strip: 8 copies, so half of them (one loop) is wider than any screen and keeps the black/grey order */
const strip = $('.strip ul'), places = [...strip.children]
for (let i = 1; i < 8; i++) for (const li of places) {
  const copy = li.cloneNode(true)
  copy.setAttribute('aria-hidden', 'true')
  strip.append(copy)
}

/* Hero logo in 3D. If WebGL is missing the flat logo image simply stays */
async function hero3d() {
  const { w, h, parts, marble } = NAVS_LOGO
  const stage = $('.stage'), canvas = $('.stage canvas')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(15, 1, 100, 20000)

  // Soft studio that the metal reflects: a dim warm room with a few large light panels
  const studio = new THREE.Scene()
  const panel = (x, y, z, pw, ph, power, roll = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff6e8).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    m.rotateZ(roll)
    studio.add(m)
  }
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, .27, .22), side: THREE.BackSide })))
  panel(-1, 4.6, 9.2, 16, 3, 1.15) // main, above and behind the camera
  panel(0, -1.1, 9.5, 16, .5, 2.6, .35) // a thin strip that draws one bright line across the pillars
  panel(0, -3.6, 9, 16, 1.4, 2, -.12)
  panel(-9, 0, .4, 5, 12, 3) // left and top edges catch the light, right and bottom edges stay deep
  panel(0, 9, .4, 14, 5, 3.4)
  panel(9, 0, 3.5, 1.2, 12, 2.4)
  panel(-5, 2, -9, 3, 8, 2.5) // rim, from behind
  panel(5, 2, -9, 3, 8, 2.5)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(studio, .03).texture
  pmrem.dispose()
  const sun = new THREE.DirectionalLight(0xfff0d8, .8), rim = new THREE.DirectionalLight(0xffe2b0, 1.2)
  rim.position.set(.7, .8, -1)
  scene.add(sun, rim)

  const map = await new THREE.TextureLoader().loadAsync(marble.src)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  map.repeat.set(1 / marble.w, 1 / marble.h) // geometry UVs are logo pixels measured from the centre
  map.offset.set(.5 - marble.x / marble.w, .5 - marble.y / marble.h)
  // Shared by every material: the ground the towers rise from, and how far the gold and marble have filled in
  const ground = { value: 0 }, front = { value: 0 }, night = { value: 0 }
  const GROUND = -142, WORD = -160, FLOOR = -334, FAR = 1e5 // logo pixels from the centre
  const material = (props, ...flags) => {
    const m = new THREE.MeshStandardMaterial(props)
    for (const f of flags) m.defines[f] = ''
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { ground, front, night })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vBend; varying float vY;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vL = position; vY = (modelMatrix * vec4(position, 1.)).y;
          vBend = normalMatrix * vec3(position.xy * vec2(.00035, .0008), 0.);`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vBend; varying float vY; uniform float ground, front, night;')
        // Faces are very slightly domed, so reflections run across them instead of filling them with one flat tone
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vBend);')
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          #ifdef VEINS
            metalnessFactor = smoothstep(.02, .3, diffuseColor.r - diffuseColor.b); // veins are gold, stone is not
          #endif`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          if (vY < ground) discard;
          float at = front - vL.x - vL.y * .45, filled = smoothstep(0., 220., at);
          vec3 c = gl_FragColor.rgb;
          #ifdef FINS // the gaps between the fins fall into shadow, and the roof shades their tops
            float under = 370.4 - .88 * vL.x - vL.y;
            if (vL.x > 139.9 && vL.x < 261.1) c *= mix(.03, 1., smoothstep(-7., 4.5, vL.z)) * (under > 0. ? mix(.35, 1., smoothstep(0., 22., under)) : 1.);
          #endif
          #ifdef STONE
            c *= mix(.26, 1.5, metalnessFactor); // deep black, clear veins
          #else
            c *= mix(.5, 1.3, smoothstep(.08, .6, c.r)); // richer contrast between lit and shaded gold
          #endif
          #ifdef RIM // dark mode: the front edge of the lettering never falls into shadow
            c = max(c, vec3(.6, .35, .09) * night * smoothstep(4., 6., vL.z));
          #endif
          c *= mix(vec3(.3, .23, .15), vec3(1.), filled); // before the fill: the same metal, unlit
          float pass = exp(-pow((at - 150.) / 90., 2.)); // the passing light
          c = c * (1. + pass) + vec3(1., .8, .45) * .03 * pass;
          float peak = max(c.r, max(c.g, c.b)), over = 1. - exp(-1.1 * max(0., peak - .8));
          c = mix(c * min(1., (.8 + .2 * over) / max(peak, .001)), vec3(1., .74, .26), over * .7); // strong highlights roll off into pale gold
          gl_FragColor.rgb = c;`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          float see = vL.y < ${WORD}. ? filled : 1.; // lettering fades in with the fill
          #ifdef MIRROR
            see *= .16 * (1. - smoothstep(0., 40., ${FLOOR}. - vY));
            gl_FragColor.a = see;
          #else
            gl_FragColor *= see;
          #endif
          if (see < .004) discard;`)
    }
    return m
  }
  const GOLD = { color: 0xffae30, metalness: 1, roughness: .19 }, BLACK = { color: 0x070707, metalness: 0, roughness: .16 }
  const looks = {
    gold: material(GOLD), fins: material(GOLD, 'FINS'), rim: material(GOLD, 'RIM'), black: material(BLACK, 'STONE'),
    marble: material({ map, roughness: .2 }, 'STONE', 'VEINS')
  }
  const faint = { gold: material({ ...GOLD, transparent: true }, 'MIRROR'), black: material({ ...BLACK, transparent: true }, 'MIRROR') }

  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => new THREE.Vector2(a[i * 2], a[i * 2 + 1]))
  const toShape = ({ o, h }) => {
    const shape = new THREE.Shape(pts(o))
    shape.holes = h.map(x => new THREE.Path(pts(x)))
    return shape
  }
  const logo = new THREE.Group(), mirror = new THREE.Group(), flip = new THREE.Group()
  const pieces = Array.from({ length: 6 }, () => new THREE.Group()) // left pillar, N, back tower, front tower, right pillar, lettering
  logo.add(...pieces)
  for (const { g, m, z: [back, top], b, s } of parts) {
    // The bevel is cut into the outline, so the shapes stay exactly as drawn
    const geo = new THREE.ExtrudeGeometry(s.map(toShape), { depth: top - back - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 })
    geo.translate(0, 0, back + b)
    pieces[g].add(new THREE.Mesh(geo, looks[m !== 'gold' ? m : g === 3 ? 'fins' : g === 5 ? 'rim' : m]))
    if (g === 5) mirror.add(new THREE.Mesh(geo, faint[m]))
  }
  // Dark mode only: a very faint reflection of the lettering on the floor
  flip.scale.y = -1
  flip.position.y = 2 * FLOOR
  flip.add(mirror)
  scene.add(logo, flip)

  const ROOM = 1.44 // the canvas is this much larger than .stage (see styles.css), so a turned logo is never cut off
  let drawn = '' // what the last frame showed, so a still logo costs nothing
  const fit = () => {
    const { clientWidth: cw, clientHeight: ch } = stage
    if (!cw || !ch) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, cw < 320 ? 3 : 2)) // a phone's small canvas can afford full sharpness
    renderer.setSize(cw * ROOM, ch * ROOM, false)
    camera.aspect = cw / ch
    const half = Math.tan(7.5 * Math.PI / 180)
    camera.position.z = Math.max(h, w / camera.aspect) / .92 / 2 / half + 10
    camera.fov = 2 * Math.atan(half * ROOM) * 180 / Math.PI
    camera.updateProjectionMatrix()
    drawn = ''
  }
  new ResizeObserver(fit).observe(stage)
  fit()

  const BACK = 3000 // ms to drift home after a drag
  let yaw = 0, pitch = 0, from = null, grab = null, tx = 0, ty = 0, last = performance.now()
  stage.addEventListener('pointerdown', e => {
    if (e.button || act.name) return // not while the logo is being built
    stage.setPointerCapture(e.pointerId)
    grab = { x: e.clientX, y: e.clientY, yaw, pitch }
    from = null
  })
  stage.addEventListener('pointermove', e => {
    if (!grab) return
    yaw = grab.yaw + (e.clientX - grab.x) * .009
    pitch = THREE.MathUtils.clamp(grab.pitch + (e.clientY - grab.y) * .006, -.7, .7)
  })
  stage.addEventListener('lostpointercapture', () => {
    grab = null
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)) // go home the short way round
    from = { yaw, pitch, t: performance.now() }
  })

  const part = (v, from, len) => Math.max(0, Math.min(1, (v - from) / len))
  const stand = now => { // pose for the current moment of the signature animation
    const s = (now - act.t) / 1000, design = act.name === 'design' && s > .4, build = act.name === 'build'
    if (design) { yaw = pitch = 0; from = null }
    pieces.forEach((p, i) => p.position.y = design ? -480 : build && i < 5 ? -480 * (1 - part(s, i * .13, .95)) ** 3 : 0)
    ground.value = design || build ? GROUND : -FAR
    front.value = design || build ? -FAR : act.name === 'deliver' ? -560 + 1440 * (1 - Math.cos(Math.PI * part(s, 0, 1.6))) / 2 : FAR
    return design || build || act.name === 'deliver' ? s : 0
  }
  renderer.setAnimationLoop(() => {
    const now = performance.now(), moment = stand(now)
    if (from) {
      const p = Math.min((now - from.t) / BACK, 1), left = (1 + Math.cos(Math.PI * p)) / 2
      yaw = from.yaw * left; pitch = from.pitch * left
      if (p === 1) from = null
    }
    // Tilt towards the pointer: at most 5 degrees in total, held during a drag
    if (!grab) {
      const k = 1 - Math.exp((last - now) / 260)
      tx += ((act.name ? 0 : tilt.x * .075) - tx) * k
      ty += ((act.name ? 0 : tilt.y * .044) - ty) * k
    }
    last = now
    const dark = root.dataset.theme === 'dark'
    const frame = [pitch + ty, yaw + tx, moment].map(v => v.toFixed(4)) + dark
    if (frame === drawn) return
    drawn = frame
    night.value = +dark
    logo.rotation.set(pitch + ty, yaw + tx, 0)
    const corner = Math.abs(Math.sin(pitch) * Math.sin(yaw)) // turned diagonally, stay clear of the navbar and the words below
    logo.position.y = 45 * corner
    logo.scale.setScalar(1 - .3 * corner)
    mirror.rotation.copy(logo.rotation)
    flip.visible = dark && act.name !== 'design' && act.name !== 'build'
    // The highlight and the reflections drift a little with the mouse
    sun.position.set(-.35 + tx * 7, .55 - ty * 7, 1)
    scene.environmentRotation.set(ty * 1.5, tx * 1.5, 0)
    // Shadow is as wide as the logo looks from the front: its width plus a little of its depth
    const a = yaw + tx
    stage.style.setProperty('--turn', Math.min(1, Math.abs(Math.cos(a)) + .04 * Math.abs(Math.sin(a))).toFixed(3))
    renderer.render(scene, camera)
    stage.classList.add('ready')
    drawn3d()
  })
}
addEventListener('DOMContentLoaded', () => // three.js and the shapes load after this file, so the headline never waits for them
  hero3d().catch(e => { console.warn('3D logo unavailable, showing the flat logo', e); drawn3d() }))
