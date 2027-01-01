let extras = [],
  family = 'الكل'
const kinds = [
  'ساعات',
  'أساور',
  'خواتم',
  'سلاسل',
  'نظارات',
  'محافظ',
  'إكسسوارات شعر',
  'شنط',
  'أقراط',
  'ربطات شعر',
  'إكسسوارات عطور',
  'تغليف',
  'أكياس هدايا',
  'شموع',
  'مباخر',
  'أطقم هدايا',
]
const extraBy = (id) => extras.find((x) => x.id === id)
const lineText = (l) => (l.extra ? l.size : l.size + ' مل · ' + (l.mix ? 'تركيب' : 'جاهز'))
function validLine(l) {
  let p = extraBy(l.extra)
  return p && !p.deleted && p.colors.includes(l.color) && p.sizes.includes(l.size)
}
function photo(x) {
  return `<span class="piece" role="img" aria-label="${esc(x.name)}" style="${x.photo ? 'background-image:url(' + x.photo + ');background-size:cover;background-position:center' : 'background-position:' + ((x.tile % 4) * 100) / 3 + '% ' + (Math.floor(x.tile / 4) * 100) / 3 + '%'}"></span>`
}
function filterGroup(group) {
  family = group
  $('filterText').value = ''
  listExtras()
}
function listExtras() {
  const groups = ['الكل', 'حُلي', 'هدايا', ...new Set(extras.filter((x) => !x.deleted).map((x) => x.group))]
  $('families').replaceChildren()
  for (const g of new Set(groups)) {
    let b = document.createElement('button')
    b.textContent = g
    b.classList.toggle('selected', g === family)
    b.onclick = () => filterGroup(g)
    $('families').append(b)
  }
  const q = normalizeName($('filterText').value),
    sort = $('sortBy').selectedIndex
  const visible = extras.filter(
    (x) =>
      !x.deleted &&
      (family === 'الكل' ||
        family === x.group ||
        (family === 'حُلي' && [1, 2, 3, 8].includes(x.tile)) ||
        (family === 'هدايا' && x.tile >= 10)) &&
      normalizeName(x.name + ' ' + x.group).includes(q),
  )
  if (sort) visible.sort((a, b) => (sort === 1 ? 1 : -1) * (a.price - b.price))
  $('extraGrid').innerHTML =
    visible
      .map(
        (x) =>
          `<button class="pieceCard" onclick="detailExtra('${x.id}')">${photo(x)}<small>${esc(x.group)}</small><b>${esc(x.name)}</b><span>${money(x.price)}</span></button>`,
      )
      .join('') || '<p>لا توجد قطع مطابقة.</p>'
}
function detailExtra(id) {
  const p = extraBy(id)
  show(
    p.name,
    `${photo(p)}<div class="row item"><b>${money(p.price)}</b>${esc(p.group)}</div><form id="pieceForm"><div class="pair">${[p.colors, p.sizes].map((list, i) => `<label>${i ? 'المقاس أو النوع' : 'اللون'}<select id="pick${i}">${list.map((x) => '<option>' + esc(x) + '</option>').join('')}</select></label>`).join('')}</div>
 <label>الكمية<input id="pieceCount" type="number" min="1" max="99" value="1" required></label>
 <label>إهداء أو ملاحظة (اختياري)<input id="pieceNote" maxlength="90"></label>
 <button class="primary" id="pieceTotal">أضف إلى السلة · ${money(p.price)}</button></form>`,
  )
  $('pieceCount').oninput = (e) =>
    ($('pieceTotal').textContent = 'أضف إلى السلة · ' + money(p.price * Number(e.target.value)))
  $('pieceForm').onsubmit = (e) => {
    e.preventDefault()
    basket.push({
      extra: id,
      color: $('pick0').value,
      size: $('pick1').value,
      n: +$('pieceCount').value,
      price: p.price,
      note: $('pieceNote').value.trim(),
    })
    cart()
  }
}
function extraCart(l, k) {
  if (!validLine(l)) return 0
  const p = extraBy(l.extra)
  l.price = p.price
  body.insertAdjacentHTML(
    'beforeend',
    `<div class="item"><b>${esc(p.name)} · ${esc(l.color)} · ${esc(l.size)}</b><div>${esc(l.note)}</div><div class="row"><button onclick="change(${k},1)">＋</button>${l.n}<button onclick="change(${k},-1)">−</button><b>${money(p.price * l.n)}</b><button onclick="change(${k},-${l.n})">حذف</button></div></div>`,
  )
  return p.price * l.n
}
function findPerfume() {
  show(
    'البحث في المتجر',
    '<input type="search" id="query" placeholder="عطر، علامة، إكسسوار أو هدية"><div id="results"></div>',
  )
  const q = $('query')
  q.focus()
  q.oninput = () => {
    let term = normalizeName(q.value)
    $('results').innerHTML =
      items
        .map((p, i) =>
          !products[i].deleted && normalizeName(p.slice(0, 3).join(' ')).includes(term)
            ? `<button class="item" onclick="modal.close();select(${i});window.scrollTo(0,0)">${esc(p[0])} · ${esc(p[2])}</button>`
            : '',
        )
        .join('') +
        extras
          .filter((p) => !p.deleted && normalizeName(p.name + ' ' + p.group).includes(term))
          .map(
            (p) =>
              `<button class="item" onclick="detailExtra('${p.id}')">${esc(p.name)} · ${money(p.price)}</button>`,
          )
          .join('') || 'لا توجد نتائج'
  }
  q.oninput()
}
