let products = structuredClone(catalog.products),
  variant = 2,
  profile = {},
  orderKey,
  offsetTime = 0
const esc = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const money = (x) => Number(x.toFixed(3)) + ' د.أ',
  stamp = (t) => new Date(t).toLocaleString('ar-JO', { timeZone: 'Asia/Amman' })

const api = presentationFile.api
async function sync() {
  try {
    profile = await api('catalog')
    applyContact()
    products = profile.products
    extras = profile.extras || []
    listExtras()
    items.splice(0, items.length, ...products.map((p) => p.info))
    basket = basket.filter((l) => (l.extra ? validLine(l) : products[l.i] && !products[l.i].deleted))
    update()
    cards()
    select(index, 0, true)
  } catch (e) {
    console.warn(e.message)
  }
}
function options() {
  let p = products[index],
    v = variant % 3,
    m = variant >= 3
  p.info[4] = p.prices[variant]
  p.info[5] = p.sizes[variant]
  $('options').innerHTML =
    '<div>' +
    ['عطر جاهز', 'عطر تركيب']
      .map(
        (x, i) =>
          '<button class="' +
          (i === +m ? 'chosen' : '') +
          '" onclick="choose(' +
          (v + i * 3) +
          ')">' +
          x +
          '</button>',
      )
      .join('') +
    '</div><div>' +
    p.sizes
      .slice(m ? 3 : 0, m ? 6 : 3)
      .map(
        (x, i) =>
          '<button class="' +
          (v === i ? 'chosen' : '') +
          '" onclick="choose(' +
          (i + (m ? 3 : 0)) +
          ')">' +
          x +
          ' مل</button>',
      )
      .join('') +
    '</div>'
}
function choose(v) {
  variant = v
  options()
  showPrice()
}
function cart() {
  update()
  show('سلة المشتريات', basket.length ? '' : '<p>سلّتك فارغة</p>')
  if (presentationFile.storage.getItem('lastSample'))
    body.insertAdjacentHTML(
      'beforeend',
      '<button class="outline" onclick="lastInvoice()">عرض آخر فاتورة تجريبية</button>',
    )
  let total = 0
  basket.forEach((l, k) => {
    if (l.extra) {
      total += extraCart(l, k)
      return
    }
    let p = products[l.i]
    if (!p) return
    l.price = p.prices[l.variant]
    total += l.price * l.n
    body.insertAdjacentHTML(
      'beforeend',
      `<div class="item"><b>${esc(p.info[0])} · ${l.variant >= 3 ? 'تركيب' : 'جاهز'} · ${p.sizes[l.variant]} مل</b><div>${esc(l.detail)}</div><div class="row"><button onclick="change(${k},1)">＋</button>${l.n}<button onclick="change(${k},-1)">−</button><b>${money(l.price * l.n)}</b><button onclick="change(${k},-${l.n})">حذف</button></div></div>`,
    )
  })
  if (!total) {
    wrapChoice = null
    return
  }
  body.insertAdjacentHTML(
    'beforeend',
    `<form id="checkout"><div id="wrapBox"></div><p>المجموع <b id="grand">${money(total)}</b></p><p>الأسعار تجريبية. لن يُرسل الطلب إلى المحل.</p><a class="pickup" target="_blank" rel="noopener noreferrer" href="${mapLink()}">${esc(contact.address)}</a><button class="primary">إنشاء فاتورة تجريبية</button></form>`,
  )
  drawWrap(total)
  $('checkout').onsubmit = async (e) => {
    e.preventDefault()
    let phone = ''

    let btn = e.target.querySelector('.primary')
    btn.disabled = true
    let lines = wrapChoice ? [...basket, wrapChoice] : basket
    let fingerprint = JSON.stringify([phone, lines])
    if (orderKey?.fingerprint !== fingerprint)
      orderKey = { fingerprint, key: String(Date.now()) + '-' + Math.random().toString(36).slice(2) }
    try {
      let data = await api('order', { lines, phone, key: orderKey.key })
      {
        try {
          presentationFile.storage.setItem('lastSample', orderKey.key)
        } catch {}
      }
      basket = []
      wrapChoice = null
      orderKey = null
      update()
      receipt(data, true)
    } catch (err) {
      alert(err.message)
    } finally {
      btn.disabled = false
    }
  }
}
function receipt(o, auto = false) {
  let markup =
    `<center><h2>لمسات</h2>فاتورة تجريبية رقم ${o.id}<br>${stamp(o.time)}${o.phone ? '<br><bdi>' + esc(o.phone) + '</bdi>' : ''}</center>` +
    o.rows
      .map(
        (l) =>
          `<div class="item">${esc(l.name)} · ${esc(lineText(l))}<br>${esc(l.detail)}<br>${l.n} × ${money(l.price)} = ${money(l.amount)}</div>`,
      )
      .join('') +
    `<h3>الإجمالي ${money(o.total)}</h3>${o.paid ? 'مدفوعة' : 'عرض تجريبي · لم يُرسل الطلب إلى المحل'}`
  markup += '<div class="billLocation">' + esc(contact.address) + ' · ' + displayNumber() + '</div>'

  $('paper').innerHTML = markup
  show(
    'فاتورة تجريبية',
    markup +
      '<button class="primary" id="png">حفظ الفاتورة كصورة</button><button class="outline wide" onclick="modal.close();window.print();modal.showModal()">طباعة أو حفظ PDF</button><button class="item" onclick="modal.close()">إغلاق الفاتورة</button>',
  )
  $('png').onclick = () => invoiceImage(o)
}
async function lastInvoice() {
  try {
    receipt(await api('invoice', { key: presentationFile.storage.getItem('lastSample') }))
  } catch (e) {
    alert(e.message)
  }
}
async function invoiceImage(o) {
  await document.fonts.ready
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d'),
    lines = []
  const line = (s, size = 26, align = 'right', bold = false) => {
    c.font = (bold ? 'bold ' : '') + size + 'px T,Arial'
    let buf = ''
    for (const word of String(s).split(' ')) {
      if (buf && c.measureText(buf + ' ' + word).width > 640) {
        lines.push({ s: buf, size, align, bold })
        buf = ''
      }
      buf += (buf ? ' ' : '') + word
    }
    lines.push({ s: buf, size, align, bold })
  }
  line('لمسات', 50, 'center', true)
  line('فاتورة تجريبية رقم ' + o.id, 30, 'center', true)
  line(stamp(o.time), 24, 'center')
  if (o.phone) line(o.phone, 25, 'center')
  o.rows.forEach((l) => {
    line(l.name + ' · ' + lineText(l), 29, 'right', true)
    if (l.detail) line(l.detail)
    line(l.n + ' × ' + money(l.price) + ' = ' + money(l.amount))
  })
  line('الإجمالي  ' + money(o.total), 35, 'right', true)
  line('عرض تجريبي · لم يُرسل الطلب إلى المحل', 24, 'center')
  line(contact.address, 21, 'center')
  line(displayNumber(), 22, 'center')
  canvas.width = 740
  canvas.height = 100 + lines.reduce((a, l) => a + l.size + 29, 0)
  c.fillStyle = '#fffaf5'
  c.fillRect(0, 0, 740, canvas.height)
  c.strokeStyle = '#bd975d'
  c.lineWidth = 2
  c.strokeRect(18, 18, 704, canvas.height - 36)
  let y = 38
  for (let l of lines) {
    c.direction = 'rtl'
    c.textAlign = l.align
    c.font = (l.bold ? 'bold ' : '') + l.size + 'px T,Arial'
    c.fillStyle = l.bold ? '#822a45' : '#351d25'
    y += l.size + 12
    c.fillText(l.s, l.align === 'center' ? 370 : 690, y, 640)
    y += 17
  }
  const link = document.createElement('a')
  link.download = 'Lamasat-Demo-' + o.id + '.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
  const im = new Image()
  im.src = link.href
  im.style.width = '100%'
  im.alt = 'اضغط مطولًا لحفظ صورة الفاتورة'
  $('previewBill')?.remove()
  im.id = 'previewBill'
  body.append(im)
}
let contact = { phone: '962775788511', address: 'عمّان، سحاب، دوار الشهد، مقابل محامص كابولي' }
function displayNumber() {
  return contact.phone.startsWith('962') ? '0' + contact.phone.slice(3) : '+' + contact.phone
}
function mapLink() {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(contact.address)
}
function applyContact() {
  if (profile.contact) contact = profile.contact
  const footer = $('location')
  if (!footer) return
  footer.querySelector('address').textContent = contact.address
  const [maps, wa, call] = footer.querySelectorAll('a')
  maps.href = mapLink()
  wa.href = 'https://wa.me/' + contact.phone
  call.href = 'tel:+' + contact.phone
  call.textContent = displayNumber()
}
