const rail = document.querySelector('.previews'),
  mainPhoto = $('heroImage')
const themes = [
  ['#f6d4d0', '#411923', '#802b45'],
  ['#480806', '#fff5e5', '#ffdab5'],
  ['#ffe6b7', '#46230c', '#813e12'],
  ['#071939', '#f5f9ff', '#c6e3ff'],
  ['#32190e', '#fff5e6', '#f6d29f'],
  ['#002536', '#edfaff', '#b6edff'],
  ['#36170b', '#fff5e8', '#ffdda2'],
  ['#dbe1b7', '#21341b', '#394b23'],
]
const two = (n) => String(n).padStart(2, '0')
let running = true,
  slideClock,
  shown = null,
  isVisible = true,
  dragging = false,
  settleTimer
const slideTime = 6500
function displaySlide(old, direction) {
  clearTimeout(settleTimer)
  dragging = false
  cancelAnimationFrame(frame)
  const ids = activeIds(),
    id = artId(index),
    same = shown === id && old === index,
    first = shown === null
  const [paper, ink, accent] = themes[id] || themes[0]
  const dark = [1, 3, 4, 5, 6].includes(id)
  const style = document.body.style
  style.setProperty('--scene', paper)
  style.setProperty('--heroInk', ink)
  style.setProperty('--accent', accent)
  document.body.classList.toggle('night', dark)
  document.querySelector('meta[name=theme-color]').content = paper
  document.body.dataset.scene = id
  if (!same || id < 0) {
    const bg = new Image()
    bg.alt = ''
    bg.src = sceneName(id)
    bg.className = 'scenery'
    const previous = $('backdrop').lastElementChild
    $('backdrop').append(bg)
    if (previous) {
      if (!quiet.matches)
        bg.animate(
          [
            { opacity: 0, scale: 1.08 },
            { opacity: 1, scale: 1 },
          ],
          { duration: 950, easing: 'cubic-bezier(.19,.68,.18,1)' },
        )
      setTimeout(() => previous.remove(), quiet.matches ? 0 : 1050)
    }
    mainPhoto.dataset.id = id
    mainPhoto.alt = presentationName(index)
    mainPhoto.hidden = id < 0
    $('view').hidden = id >= 0
    if (id >= 0) mainPhoto.src = imgName(id)
    else render($('view'), index, -0.12, items[index][7], index > 2 ? 1 : 0, '', false)
    window.flacon?.show(id, mainPhoto)
    if (!first && !quiet.matches) transitionToSlide(direction)
    setAtmosphere(id)
    shown = id
  }
  $('slideNo').textContent = two(ids.indexOf(index) + 1)
  $('total').textContent = two(ids.length)
  for (const b of rail.children) {
    const here = Number(b.dataset.id) === index
    b.setAttribute('aria-current', String(here))
    if (here)
      requestAnimationFrame(() => {
        rail.scrollBy({
          left:
            b.getBoundingClientRect().left +
            b.offsetWidth / 2 -
            rail.getBoundingClientRect().left -
            rail.clientWidth / 2,
          behavior: quiet.matches ? 'instant' : 'smooth',
        })
      })
  }
  const next = ids[(ids.indexOf(index) + 1) % ids.length],
    pic = artId(next)
  if (pic >= 0) {
    const im = new Image()
    im.fetchPriority = 'low'
    im.src = sceneName(pic)
  }
  schedule()
}
function presentationName(i) {
  return 'زجاجة ' + items[i][0] + ' من ' + items[i][2]
}
function stepSlide(dir) {
  const ids = activeIds()
  if (ids.length > 1) select(ids[(ids.indexOf(index) + dir + ids.length) % ids.length], dir)
}

// The dial and the desktop timeline share one timer, including after a swipe.
function drawDial(playing) {
  const control = $('autoplay')
  control.innerHTML = icon(running ? 'pause' : 'play')
  if (!playing || quiet.matches) return
  control.insertAdjacentHTML(
    'beforeend',
    '<svg viewBox="0 0 42 42" class="sweep" aria-hidden="true"><circle cx="21" cy="21" r="19.5" pathLength="100" stroke-dasharray="100" /></svg>',
  )
  control
    .querySelector('circle')
    .animate([{ strokeDashoffset: '100' }, { strokeDashoffset: '0' }], {
      duration: slideTime,
      fill: 'forwards',
      easing: 'linear',
    })
}

function schedule() {
  clearTimeout(slideClock)
  const track = $('timeline').firstElementChild
  const on =
    running &&
    !document.hidden &&
    isVisible &&
    !details.open &&
    !modal.open &&
    !dragging &&
    !$('navigation').classList.contains('open')
  window.showMotion = on
  hero.classList.toggle('paused', !on)
  drawDial(on && activeIds().length > 1)
  const label = running ? 'إيقاف العرض مؤقتًا' : 'تشغيل عرض العطور'
  $('autoplay').setAttribute('aria-label', label)
  $('autoplay').title = label
  $('title').setAttribute('aria-live', running ? 'off' : 'polite')
  track.getAnimations().forEach((a) => a.cancel())
  track.style.transform =
    'scaleX(' + (activeIds().indexOf(index) + 1) / Math.max(1, activeIds().length) + ')'
  if (on && activeIds().length > 1) {
    if (!quiet.matches)
      track.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: slideTime,
        fill: 'forwards',
      })
    slideClock = setTimeout(() => stepSlide(1), slideTime)
  }
  window.flacon?.refresh()
  animateAtmosphere()
}
function toggleDeck(value = !running) {
  running = value
  if (value) window.flacon?.reset()
  schedule()
}
quiet.addEventListener('change', schedule)
// Only an explicit press on pause should keep the presentation stopped.
window.addEventListener('flacondrag', () => {
  clearTimeout(settleTimer)
  dragging = true
  schedule()
})
function releaseBottle() {
  if (!dragging) return
  dragging = false
  schedule()
  if (running)
    settleTimer = setTimeout(() => {
      if (window.showMotion && !dragging) window.flacon?.reset()
    }, 1400)
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
  window.addEventListener(event, releaseBottle)
window.addEventListener('pageshow', schedule)
document.addEventListener('visibilitychange', schedule)
for (const dialog of [details, modal]) {
  new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ['open'] })
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close()
  })
}
new IntersectionObserver(
  ([entry]) => {
    const ok = entry.intersectionRatio > 0.34
    if (ok !== isVisible) {
      isVisible = ok
      schedule()
    }
  },
  { threshold: [0, 0.35] },
).observe(hero)
function has3D() {
  return window.flacon && $('flacon')?.style.display === 'block'
}
function spin() {
  clearTimeout(settleTimer)
  schedule()
  if (has3D()) {
    window.flacon.spin()
    return
  }
  if (artId(index) < 0) {
    cancelAnimationFrame(frame)
    const start = performance.now()
    const loop = (t) => {
      const v = Math.min(1, (t - start) / 1700)
      render(
        $('view'),
        index,
        -0.12 + tau * (0.5 - 0.5 * Math.cos(v * Math.PI)),
        items[index][7],
        index > 2 ? 1 : 0,
        '',
        false,
      )
      if (v < 1) frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
  } else if (window.softwareTurn) window.softwareTurn()
  else
    mainPhoto.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(360deg)' }], {
      duration: 1700,
      easing: 'ease-in-out',
    })
}
async function present() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      await document.documentElement.requestFullscreen()
    }
  } catch {
    $('expand').hidden = true
  }
}
function checkFS() {
  const full = !!document.fullscreenElement,
    label = full ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'
  $('expand').innerHTML = icon(full ? 'shrink' : 'expand')
  $('expand').title = label
  $('expand').setAttribute('aria-label', label)
}
if (!document.fullscreenEnabled) $('expand').hidden = true
document.addEventListener('fullscreenchange', checkFS)
function menu(open) {
  $('navigation').classList.toggle('open', open)
  $('menu').setAttribute('aria-expanded', String(open))
  $('menu').innerHTML = icon(open ? 'close' : 'menu')
  schedule()
}
$('menu').onclick = () => menu(!$('navigation').classList.contains('open'))
document.addEventListener('click', (e) => {
  if (!e.composedPath().includes($('menu')) && $('navigation').classList.contains('open')) menu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('navigation').classList.contains('open')) {
    menu(false)
    return
  }
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    modal.open ||
    details.open ||
    !isVisible ||
    e.target.matches('input,select,textarea,canvas')
  )
    return
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault()
    stepSlide(e.key === 'ArrowLeft' ? 1 : -1)
  }
  if (e.code === 'Space' && !e.target.closest('button,a')) {
    e.preventDefault()
    toggleDeck()
  }
})
let startPoint
hero.addEventListener(
  'touchstart',
  (e) => {
    startPoint =
      e.touches.length !== 1 ||
      e.target.closest('button,.previews') ||
      (has3D() && e.target.closest('#float'))
        ? null
        : e.touches[0]
  },
  { passive: true },
)
hero.addEventListener(
  'touchend',
  (e) => {
    if (!startPoint) return
    const dx = e.changedTouches[0].clientX - startPoint.clientX,
      dy = e.changedTouches[0].clientY - startPoint.clientY
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) stepSlide(dx > 0 ? 1 : -1)
    startPoint = null
  },
  { passive: true },
)
function scrollState() {
  const pos = scrollY + $('topbar').offsetHeight + 70
  $('topbar').classList.toggle('pinned', scrollY > 40)
  const n =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 5
      ? 5
      : pos >= $('boutique').offsetTop
        ? family === 'هدايا'
          ? 3
          : 2
        : pos >= $('collection').offsetTop
          ? 1
          : 0
  document.querySelectorAll('nav a').forEach((a, i) => a.classList.toggle('on', i === n))
}
window.addEventListener('scroll', scrollState, { passive: true })
window.addEventListener('resize', scrollState)
$('families').addEventListener('click', scrollState)
$('navigation').addEventListener('click', () => requestAnimationFrame(scrollState))
cards()
select(0)
sync().then(scrollState)

if (location.hash === '#notes') detailsFor()
