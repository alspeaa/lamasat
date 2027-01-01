const atmosphere = $('atmosphere'),
  ctx = atmosphere.getContext('2d')
let animation = 0,
  clock = 0,
  currentScene = 0,
  lastTick = 0,
  points = [],
  aimX = 0,
  aimY = 0,
  xPos = 0,
  yPos = 0
function transitionToSlide(dir) {
  const easing = 'cubic-bezier(.16,.75,.2,1)'
  function move(el, start, delay, duration) {
    el.getAnimations()
      .filter((a) => a.id === 'change')
      .forEach((a) => a.cancel())
    el.animate(
      [
        { opacity: 0, transform: start },
        { opacity: 1, transform: 'none' },
      ],
      { duration, delay, id: 'change', easing, fill: 'backwards' },
    )
  }
  move(
    $('entrance'),
    `perspective(1000px) translate3d(${dir * -137}px,28px,-250px) rotateY(${dir * 46}deg) rotateZ(${-13 * dir}deg)`,
    0,
    1100,
  )
  document
    .querySelectorAll('.copy>*')
    .forEach((el, j) => move(el, `translate3d(${dir * 48}px,12px,0)`, j * 48, 690))
}
function resizeAtmosphere() {
  const dpr = Math.min(devicePixelRatio || 1, 1.6)
  atmosphere.width = atmosphere.offsetWidth * dpr
  atmosphere.height = atmosphere.offsetHeight * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
new ResizeObserver(resizeAtmosphere).observe(atmosphere)
function setAtmosphere(id) {
  ctx.clearRect(0, 0, atmosphere.width, atmosphere.height)
  currentScene = id
  points = Array.from({ length: 55 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    speed: Math.random() * 0.038 + 0.012,
    size: Math.random() ** 3 * 4 + 0.45,
    phase: i * 2.4,
    rotation: Math.random() * 6,
  }))
}
function rosePetal(t, size) {
  ctx.save()
  ctx.rotate(t * 0.56)
  ctx.scale(size * (0.45 + 0.55 * Math.sin(t)), size)
  const paint = ctx.createLinearGradient(-1, 0, 0.5, 0.6)
  ;['#ffdfd1', '#ed8285', '#c83753', '#ffacac'].forEach((v, i) =>
    paint.addColorStop([0, 0.35, 0.79, 1][i], v),
  )
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.moveTo(-1, 0.2)
  ctx.bezierCurveTo(-0.72, -0.47, -0.18, -0.8, 0.22, -0.43)
  ctx.bezierCurveTo(0.52, -0.48, 0.84, -0.16, 0.96, 0.03)
  ctx.bezierCurveTo(0.2, 0.21, 0.36, 0.83, -1, 0.2)
  ctx.fill()
  ctx.restore()
}
function drawAtmosphere(t) {
  animation = 0
  if (!window.showMotion || quiet.matches || document.hidden) {
    lastTick = 0
    return
  }
  animation = requestAnimationFrame(drawAtmosphere)
  if (t - lastTick < 30) return
  clock += Math.min((t - lastTick) / 1000, 0.07)
  lastTick = t
  const w = atmosphere.clientWidth,
    h = atmosphere.clientHeight,
    small = w <= 760
  xPos += (aimX - xPos) * 0.08
  yPos += (aimY - yPos) * 0.08
  hero.style.setProperty('--mx', xPos.toFixed(2))
  hero.style.setProperty('--my', yPos.toFixed(2))
  ctx.clearRect(0, 0, w, h)
  const id = currentScene,
    isPetal = id === 0 || id === 2 || id === 7
  const hue =
    ['#fff8ed', '#ffc271', '#fffae6', '#b9e4ff', '#ff9a3e', '#b6e9ff', '#ffd18b', '#ffffbf'][id] || '#fff'
  const spanW = small ? w : w * 0.62,
    spanH = small ? h * 0.64 : h
  points.forEach(({ x, y, speed, size, phase, rotation }, i) => {
    const a = phase + clock * 0.6,
      petal = isPetal && i < 6
    const u = x * 0.94 + 0.025 + 0.055 * Math.sin(a * 0.49)
    const v = (y + clock * speed * (petal ? 1 : -1) + 999) % 1
    ctx.save()
    ctx.translate(spanW * u + xPos * size * 2, spanH * v + yPos * size)
    ctx.globalAlpha =
      Math.max(0, Math.min(1, v * 8, (1 - v) * 6)) * (petal ? 0.87 : 0.38 + 0.27 * Math.cos(a * 1.65))
    if (petal) {
      const s = Math.min(w / 52, 30) * (0.26 + (i % 3) * 0.37)
      if (id === 0) rosePetal(a + rotation, s)
      else {
        ctx.fillStyle = id === 2 ? '#ab729e' : '#869954'
        ctx.rotate(a)
        ctx.beginPath()
        ctx.ellipse(0, 0, s * 0.55, s * 0.21, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    } else {
      ctx.fillStyle = hue
      ctx.shadowColor = hue
      ctx.shadowBlur = size * 3
      ctx.beginPath()
      ctx.arc(0, 0, size, 0, Math.PI * 2)
      if (id === 5 && i % 3 === 0) {
        ctx.strokeStyle = hue
        ctx.stroke()
      } else ctx.fill()
    }
    ctx.restore()
  })
}
function animateAtmosphere() {
  if (quiet.matches) {
    ctx.clearRect(0, 0, atmosphere.width, atmosphere.height)
    return
  }
  if (!animation && window.showMotion) animation = requestAnimationFrame(drawAtmosphere)
}
hero.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    aimX = e.clientX / innerWidth - 0.5
    aimY = e.clientY / innerHeight - 0.5
  }
})
hero.addEventListener('pointerleave', () => {
  aimX = aimY = 0
})
