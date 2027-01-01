function createPresentation(images, catalog) {
  const prefix = 'lamasat:showcase:1:'
  const mem = new Map()
  const storage = {
    getItem(key) {
      if (mem.has(key)) return mem.get(key)
      try {
        return window.localStorage.getItem(prefix + key)
      } catch {
        return null
      }
    },
    setItem(key, value) {
      mem.set(key, String(value))
      try {
        window.localStorage.setItem(prefix + key, String(value))
      } catch {}
    },
    removeItem(key) {
      mem.set(key, null)
      try {
        window.localStorage.removeItem(prefix + key)
      } catch {}
    },
  }
  const url = (name) => images[name.split(/[?#]/)[0].split('/').pop()] || name
  async function api(op, { lines, key } = {}) {
    if (op === 'catalog') return JSON.parse(JSON.stringify(catalog))
    if (op === 'invoice') {
      const saved = JSON.parse(storage.getItem('invoice') || 'null')
      if (saved && key === saved.key) return saved.invoice
      throw Error('لا تتوفر فاتورة تجريبية على هذا الجهاز.')
    }
    if (op !== 'order') throw Error('هذه العملية غير متاحة في العرض التجريبي.')
    const invalid = () => {
      throw Error('تحقق من الكميات وخيارات المنتجات في السلة.')
    }
    if (!lines?.length) invalid()
    const rows = lines.map((l) => {
      if (!Number.isInteger(l.n) || l.n < 1 || l.n > 99) invalid()
      let name, size, mix, price, detail
      if (l.extra) {
        const p = catalog.extras.find((x) => x.id === l.extra)
        if (
          !p ||
          p.deleted ||
          (l.wrap && !p.wrap) ||
          !p.colors.includes(l.color) ||
          !p.sizes.includes(l.size)
        )
          invalid()
        price = p.price
        name = (l.wrap ? 'تغليف الطلب · ' : '') + p.name
        size = l.size
        detail = l.color + (l.note ? ' · ' + String(l.note).slice(0, 90) : '')
      } else {
        const p = catalog.products[l.i]
        if (!p || p.deleted || !Number.isInteger(l.variant) || !Number.isFinite(p.prices[l.variant]))
          invalid()
        name = p.info[0]
        price = p.prices[l.variant]
        size = p.sizes[l.variant]
        mix = l.variant >= 3
        detail = String(l.detail || '').slice(0, 120)
      }
      return {
        name,
        size,
        mix: !!mix,
        price,
        n: l.n,
        detail,
        extra: l.extra || null,
        wrap: !!l.wrap,
        amount: (Math.round(price * 1000) * l.n) / 1000,
      }
    })
    const total = rows.reduce((s, l) => s + Math.round(l.amount * 1000), 0) / 1000
    const id = Number(storage.getItem('counter') || 0) + 1
    const invoice = { id, rows, total, time: Date.now(), phone: '', paid: false }
    storage.setItem('counter', id)
    storage.setItem('invoice', JSON.stringify({ key, invoice }))
    return invoice
  }
  return { storage, url, api }
}

const presentationFile = createPresentation({}, catalog)
