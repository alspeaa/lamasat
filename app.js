// Opening, heart and dry-down.
const noteMarks = [
  'M3 15c5-2 9-8 11-12 2 5 5 8 5 12a6 6 0 1 1-12 0M11 17q1 2 3 1',
  'M12 12C1-1 23-1 12 12C25 1 25 23 12 12C23 25 1 25 12 12C-1 23-1 1 12 12Z',
  'M3 20Q4 6 21 4Q21 20 3 20ZM3 20L16 9M10 14V9M10 14h5',
]
function noteRow(name, index, ingredients) {
  const glyph =
    '<svg class="note" viewBox="0 0 24 24" aria-hidden="true"><path d="' + noteMarks[index] + '"/></svg>'
  return '<div>' + glyph + '<b>' + name + '</b><span>' + esc(ingredients) + '</span></div>'
}
const $ = (id) => document.getElementById(id),
  tau = Math.PI * 2
const quiet = matchMedia('(prefers-reduced-motion: reduce)'),
  hero = $('home'),
  modal = $('modal'),
  body = $('body'),
  details = $('details')
const items = products.map((p) => p.info)
function assetUrl(name) {
  return name
}
function saved(key) {
  try {
    return JSON.parse(presentationFile.storage.getItem(key) || '[]')
  } catch {
    return []
  }
}
let index = 0,
  frame,
  basket = saved('lamasatShopPreview'),
  savedIds = new Set(saved('lamasatHearts')),
  category = 'الكل'
const paths = {
  bag: 'M4.5 7.5h15l1.25 14h-17.5l1.25-14ZM8.5 9V6a3.5 3.5 0 1 1 7 0v3',
  search: 'M21.5 21.5 16 16M18.25 10.5a7.75 7.75 0 1 1-15.5 0 7.75 7.75 0 1 1 15.5 0Z',
  heart:
    'M12 21s-9.75-6.4-9.75-12.1a5.35 5.35 0 0 1 9.75-3.1 5.35 5.35 0 0 1 9.75 3.1C21.75 14.6 12 21 12 21Z',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  menu: 'M2 5h20M2 12h20M2 19h14',
  close: 'm5 5 14 14M5 19 19 5',
  pen: 'M4 16 17 3q1-1 3 1t1 3L8 20l-5 1zM15 5l4 4M12 21h9',
  pause: 'M7.5 5.5v13M16.5 5.5v13',
  play: 'M6.5 4v16L19 12Z',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
}
const icon = (name) =>
  `<svg class="icon-${name}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
document.querySelectorAll('[data-i]').forEach((e) => (e.outerHTML = icon(e.dataset.i)))
const artId = (i) => templateSeed.findIndex((p) => normalizeName(p.info[1]) === normalizeName(items[i][1]))
const activeIds = () => products.filter((p) => !p.deleted).map((p) => p.id)
const imgName = (i) => assetUrl('perfume-' + i + '.webp')
const sceneName = (i) => assetUrl('scene-' + Math.max(0, i) + '.webp')
function miniature(i) {
  const id = artId(i)
  if (id < 0) {
    const c = document.createElement('canvas')
    c.width = c.height = 460
    render(c, i, -0.2, items[i][7], i > 2 ? 1 : 0, '', false)
    return c
  }
  const im = new Image()
  im.alt = ''
  im.draggable = false
  im.src = imgName(id)
  return im
}
function show(title, html) {
  if (details.open) details.close()
  $('head').textContent = title
  body.innerHTML = html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function showPrice() {
  $('price').innerHTML = `<bdi>${items[index][4]}</bdi> <small>د.أ</small>`
  $('size').textContent = items[index][5] + ' مل' + (variant >= 3 ? ' · تركيب' : '')
  $('detailPrice').textContent = ' · ' + money(items[index][4])
}
function detailsFor(i = index) {
  if (i !== index) select(i)
  if (products[index].deleted) return
  const p = items[index],
    id = artId(index)
  $('detailArt').style.backgroundImage = 'url("' + sceneName(id) + '")'
  $('detailArt').replaceChildren(miniature(index))
  $('noteName').textContent = p[0]
  $('detailBrand').textContent = p[2] + ' · ' + suggestedCategory(products[index])
  $('layers').innerHTML =
    p[8] === '—'
      ? 'لم تُضف النوتات بعد.'
      : ['المقدّمة', 'القلب', 'القاعدة'].map((x, j) => noteRow(x, j, p[j + 8])).join('')
  if (modal.open) modal.close()
  if (!details.open) details.showModal()
  details.scrollTop = 0
}
function designBottle() {
  if (details.open) details.close()
  if (!activeIds().length) {
    show('صمّم زجاجتك', '<p>لا تتوفر عطور للتخصيص حاليًا.</p>')
    return
  }
  custom()
}
function updateHearts() {
  document.querySelectorAll('[data-save]').forEach((el) => {
    const i = el.dataset.save === 'hero' ? index : +el.dataset.save,
      liked = savedIds.has(i)
    el.setAttribute('aria-pressed', String(liked))
    el.setAttribute(
      'aria-label',
      (liked ? 'إزالة من المفضلة، ' : 'إضافة إلى المفضلة، ') + (items[i]?.[0] || ''),
    )
    el.title = liked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'
  })
  document.querySelector('.loves').classList.toggle(
    'hasLikes',
    activeIds().some((id) => savedIds.has(id)),
  )
}
function like(i) {
  if (savedIds.has(i)) savedIds.delete(i)
  else savedIds.add(i)
  try {
    presentationFile.storage.setItem('lamasatHearts', JSON.stringify([...savedIds]))
  } catch {}
  updateHearts()
  if ($('favoritesList')) favorites()
}
function favorites() {
  const ids = activeIds().filter((i) => savedIds.has(i))
  show('المفضّلة', '<div id="favoritesList"></div>')
  if (!ids.length) {
    $('favoritesList').innerHTML =
      '<p>لم تحفظ أي عطر بعد.</p><a class="primary" href="#collection" onclick="modal.close()">تصفّح العطور</a>'
    return
  }
  for (const i of ids) {
    const el = document.createElement('div')
    el.className = 'favorite'
    el.innerHTML = `<button onclick="detailsFor(${i})"><span>${esc(items[i][0])}<small>${money(products[i].prices[2])}</small></span></button><button data-save="${i}" onclick="like(${i})">${icon('heart')}</button>`
    el.firstChild.prepend(miniature(i))
    $('favoritesList').append(el)
  }
  updateHearts()
}
function cards() {
  const previews = document.querySelector('.previews')
  previews.replaceChildren()
  for (const i of activeIds()) {
    const b = document.createElement('button')
    b.title = items[i][0]
    b.setAttribute('aria-label', items[i][0])
    b.dataset.id = i
    b.append(miniature(i))
    b.onclick = () => select(i)
    previews.append(b)
  }
  const choices = [
    'الكل',
    ...categories.filter((v) => products.some((p) => !p.deleted && suggestedCategory(p) === v)),
  ]
  if (!choices.includes(category)) category = 'الكل'
  $('perfumeFilters').replaceChildren()
  for (const v of choices) {
    const b = document.createElement('button')
    b.textContent = v
    b.onclick = () => {
      category = v
      listPerfumes()
    }
    $('perfumeFilters').append(b)
  }
  listPerfumes()
}
function listPerfumes() {
  for (const el of $('perfumeFilters').children) {
    el.classList.toggle('selected', category === el.textContent)
    el.setAttribute('aria-pressed', String(category === el.textContent))
  }
  $('cards').replaceChildren()
  for (const i of activeIds()) {
    if (category !== 'الكل' && category !== suggestedCategory(products[i])) continue
    const p = items[i],
      art = artId(i),
      b = document.createElement('article')
    b.innerHTML = `<button class="product" onclick="showOnStage(${i})"><span class="productArt"></span><small>${esc(p[2])}</small><h3>${esc(p[0])}</h3></button>
  <button data-save="${i}" onclick="like(${i})">${icon('heart')}</button>
  <div class="cardBase"><b>${money(products[i].prices[2])}</b><button class="chooseProduct" onclick="detailsFor(${i})" aria-label="خيارات شراء ${esc(p[0])}">${icon('bag')} التفاصيل</button></div>`
    const pic = b.querySelector('.productArt')
    pic.style.backgroundImage = 'url("' + sceneName(art) + '")'
    pic.append(miniature(i))
    $('cards').append(b)
  }
  updateHearts()
}
function showOnStage(i) {
  select(i)
  window.scrollTo(0, 0)
}
function select(i, dir = 0, preserve = false) {
  const ids = activeIds(),
    old = index
  document.body.classList.toggle('emptyStore', !ids.length)
  if (!ids.length) return
  index = ids.includes(i) ? i : ids[0]
  if (!preserve || old !== index) variant = 2
  options()
  showPrice()
  const p = items[index]
  document.body.style.setProperty('--tone', p[6])
  $('maker').innerHTML = '<span>' + esc(p[2]) + '</span><em></em>' + esc(suggestedCategory(products[index]))
  $('title').textContent = p[0]
  $('latin').textContent = p[1]
  $('desc').textContent = p[3]
  $('title').classList.toggle('long', p[0].length > 15)
  updateHearts()
  displaySlide(old, dir || Math.sign(index - old) || 1)
}

const metals = [
  ['#693412', '#e0a54e', '#fff3c2', '#a45f24', '#fcd692'],
  ['#171017', '#645962', '#aaa1a7', '#17151a', '#504749'],
  ['#493d41', '#b0a4a7', '#fff', '#777', '#eee'],
  ['#772f2a', '#de8878', '#ffe5ce', '#a6503a', '#f4af91'],
]
function render(el, i, a, color = items[i][7], metal = i > 2 ? 1 : 0, engraving = '', base = true) {
  const c = el.getContext('2d'),
    p = items[i],
    w = p[11],
    d = p[12],
    power = p[13],
    co = Math.cos(a),
    si = Math.sin(a),
    m = metals[metal]
  c.setTransform(el.width / 800, 0, 0, el.height / 800, el.width / 2, 0)
  c.clearRect(-400, 0, 800, 800)
  function grad(x, b, stops) {
    let g = c.createLinearGradient(x, 0, b, 0)
    stops.forEach((v, j) => g.addColorStop(j / (stops.length - 1), v))
    return g
  }
  function oval(x, y, r, h, f) {
    c.fillStyle = f
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, tau)
    c.fill()
  }
  function rect(x, y, b, h, f) {
    c.fillStyle = f
    c.fillRect(x, y, b, h)
  }
  function plate(y, r, h, f, t) {
    rect(-r, y, 2 * r, h, f)
    oval(0, y + h, r, 47, f)
    oval(0, y, r, 47, t)
  }
  if (base) {
    c.filter = 'blur(14px)'
    oval(-20, 728, 327, 36, '#75363944')
    c.filter = 'none'
    plate(654, 323, 60, grad(-323, 323, ['#ac7973', '#f4d8cd', '#fff9ef', '#fff7ed', '#d9ada3']), '#fcf0e6')
    plate(651, 324, 5, grad(-324, 324, m), '#fffbef')
    oval(0, 650, 318, 45, grad(-315, 315, ['#efd7cb', '#fffaf3', '#f6dcd5']))
  }
  c.filter = 'blur(9px)'
  oval(-32, 649, w + 49, 22, '#65302350')
  oval(0, 646, w, 15, color + '99')
  c.filter = 'none'
  const proj = (x, y, z) => [x * co + z * si, y + (-x * si + z * co) * (y - 222) * 0.00034]
  function ring(y, b, h, n = power) {
    let out = []
    for (let k = 0; k < 128; k++) {
      let t = (k * tau) / 128,
        sp = (v) => Math.sign(v) * Math.abs(v) ** (2 / n)
      out.push(proj(b * sp(Math.sin(t)), y, h * sp(Math.cos(t))))
    }
    return out
  }
  function poly(points, f, line) {
    c.beginPath()
    points.forEach(([x, y]) => c.lineTo(x, y))
    c.closePath()
    c.fillStyle = f
    c.fill()
    if (line) {
      c.strokeStyle = line
      c.lineWidth = 1.4
      c.stroke()
    }
  }
  function shell(rings, f, alpha) {
    c.globalAlpha = alpha
    for (let j = 1; j < rings.length; j++) {
      let u = rings[j - 1],
        v = rings[j]
      for (let k = 0; k < 128; k++) {
        let l = (k + 1) % 128
        if (u[l][0] < u[k][0]) continue
        poly([u[k], u[l], v[l], v[k]], f, f)
      }
    }
    c.globalAlpha = 1
  }
  let R = Math.max(...ring(300, w, d).map((q) => q[0]))
  const glass = grad(-R, R, [
    '#713729',
    '#fff',
    '#f8dfcb',
    '#fff',
    '#fef2ee',
    '#fff',
    '#fbcfbb',
    '#fff',
    '#874d43',
  ])
  const rings = [
    ring(211, 53, 45),
    ring(222, w - 22, d - 21),
    ring(232, w - 7, d - 7),
    ring(251, w, d),
    ring(610, w, d),
    ring(633, w - 6, d - 6),
    ring(642, w - 21, d - 20),
  ]
  poly(rings[6], glass, '#884939')
  poly(rings[5], color + '88', '#fff')
  shell(rings, glass, 0.46)
  const fluid = [
    ring(270, w - 17, d - 17),
    ring(574, w - 17, d - 17),
    ring(596, w - 28, d - 27),
    ring(604, w - 45, d - 38),
  ]
  shell(
    fluid,
    grad(-R, R, ['#562125', color, '#fffc', color, color, color, '#fff9', color, '#671b18']),
    0.84,
  )
  poly(fluid[0], color, '#fff9')
  poly(fluid[3], color + '88', '#fff9')
  shell(rings.slice(0, 4), glass, 0.44)
  shell(rings.slice(4), glass, 0.46)
  for (let k = 0; k < 128; k++) {
    let l = (k + 1) % 128,
      x = rings[3][k][0],
      dx = rings[3][l][0] - x
    if (dx <= 0) continue
    let u = x / R,
      s =
        Math.exp(-(((u + 0.77) * 17) ** 2)) +
        0.93 * Math.exp(-(((u - 0.87) * 29) ** 2)) +
        0.65 * Math.exp(-(((u + 0.96) * 50) ** 2))
    let edge = Math.abs(u) > 0.97,
      opacity = edge ? 0.36 : s * 0.67 + 0.045
    c.globalAlpha = opacity
    let tone = edge ? '#662712' : 'white'
    poly([rings[3][k], rings[3][l], rings[4][l], rings[4][k]], tone, tone)
  }
  c.globalAlpha = 1
  for (let k of [1, 2, 5, 6]) poly(rings[k], '#ffffff10', '#ffffffad')
  function cylinder(y, b, h, rib = false) {
    let g = grad(-b, b, [m[0], m[1], m[2], m[4], m[3], m[0], m[1], m[2], m[3]])
    oval(0, y + h, b, 6, g)
    rect(-b, y, b * 2, h, g)
    if (rib)
      for (let t = -1.55; t < 1.56; t += 0.042) {
        let x = b * Math.sin(t)
        rect(x, y, 1, h, '#4c251577')
        rect(x + 1, y, 0.9, h, '#fff9')
      }
    oval(0, y, b, 5, m[2])
    oval(0, y + 1, b - 3, 4, g)
  }
  cylinder(177, 51, 40)
  cylinder(201, 56, 11)
  cylinder(170, 48, 17)
  cylinder(57, i === 1 ? 98 : 79, 110, true)
  cylinder(158, i === 1 ? 99 : 80, 10)
  cylinder(54, i === 1 ? 99 : 80, 10)
  if (co > 0.04) {
    let z = d + 1,
      b = Math.min(105, w * 0.66),
      [x, y] = proj(0, 424, z)
    c.save()
    c.translate(x, y)
    c.transform(co, -si * 0.069, 0, 1 + z * co * 0.00034, 0, 0)
    rect(-b, -99, b * 2, 198, '#fff9ef')
    c.strokeStyle = m[1]
    c.lineWidth = 2
    c.strokeRect(-b + 6, -93, b * 2 - 12, 186)
    c.strokeStyle = m[4]
    c.lineWidth = 0.8
    c.strokeRect(-b + 10, -89, b * 2 - 20, 178)
    c.textAlign = 'center'
    c.fillStyle = '#42252a'
    c.font = 'bold 22px Georgia'
    c.fillText('L A M A S A T', 0, -45, b * 1.57)
    c.fillStyle = m[3]
    c.font = '20px Georgia'
    c.fillText('✦', 0, -11)
    c.fillStyle = '#3b2024'
    c.font = engraving ? 'bold 28px T' : '18px Georgia'
    c.fillText(engraving || p[1], 0, 23, b * 1.72)
    c.font = '11px Georgia'
    c.fillText('EAU DE PARFUM', 0, 62)
    c.restore()
  }
}
function drag(e, fn) {
  let x
  e.onpointerdown = (v) => {
    cancelAnimationFrame(frame)
    x = v.clientX
    e.setPointerCapture(v.pointerId)
  }
  e.onpointermove = (v) => {
    if (e.hasPointerCapture(v.pointerId)) {
      fn((v.clientX - x) * 0.013)
      x = v.clientX
    }
  }
}

const colors = ['وردي', 'عنبري', 'ياقوتي', 'أزرق', 'دخاني'],
  caps = ['ذهبي', 'أسود', 'فضي', 'ذهبي وردي']
const palette = ['#ed8993', '#db872a', '#c13942', '#385773', '#766057']
function custom() {
  palette[0] = items[index][7]
  colors[0] = 'لون العطر'
  let col = Math.max(0, palette.indexOf(items[index][7])),
    cap = index > 2 ? 1 : 0,
    a = -0.12
  show(
    'صمّم زجاجتك',
    '<canvas id="mini" width="660" height="660"></canvas><div id="studioTools" hidden><button onclick="real.rotate()">تدوير</button><button onclick="real.open()">الغطاء</button><button onclick="real.zoom()">تكبير</button><button onclick="real.reset()">إعادة الضبط</button></div><label>النقش على الزجاجة<input id="engrave" placeholder="اسم أو إهداء قصير" maxlength="22"></label>لون العطر<div id="colors"></div>لون الغطاء<div id="caps"></div><button class="primary" id="save">أضف إلى السلة · ' +
      items[index][4] +
      ' د.أ</button>',
  )
  function paint() {
    $('studioTools').hidden = !window.real
    if (window.real) real.custom(index, palette[col], cap, $('engrave').value)
    else render($('mini'), index, a, palette[col], cap, $('engrave').value, false)
    ;['colors', 'caps'].forEach((id, j) =>
      [...$(id).children].forEach((b, k) => b.classList.toggle('on', k === (j ? cap : col))),
    )
  }
  ;[colors, caps].forEach((list, j) =>
    list.forEach((name, k) => {
      let b = document.createElement('button')
      b.className = 'swatch'
      b.title = name
      b.setAttribute('aria-label', name)
      b.style.background = j ? 'linear-gradient(120deg,' + metals[k].join(',') + ')' : palette[k]
      b.onclick = () => {
        if (j) cap = k
        else col = k
        paint()
      }
      $(j ? 'caps' : 'colors').append(b)
    }),
  )
  $('engrave').oninput = paint
  drag($('mini'), (v) => {
    a += v
    paint()
  })
  $('save').onclick = () =>
    add([colors[col], caps[cap], $('engrave').value.trim()].filter(Boolean).join(' · '))
  paint()
}
function update() {
  try {
    presentationFile.storage.setItem('lamasatShopPreview', JSON.stringify(basket))
  } catch {}
  $('qty').textContent = basket.reduce((s, b) => s + b.n, 0)
}
function add(detail = '') {
  if (details.open) details.close()
  let b = basket.find((x) => x.i === index && x.detail === detail && x.variant === variant)
  if (b) b.n++
  else basket.push({ i: index, variant, price: items[index][4], detail, n: 1 })
  cart()
}
function change(k, d) {
  basket[k].n += d
  basket = basket.filter((b) => b.n > 0)
  cart()
}

update()
