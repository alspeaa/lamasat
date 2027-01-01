let wrapChoice = null
function drawWrap(total) {
  const list = extras.filter((x) => x.wrap && !x.deleted)
  if (!list.length) {
    wrapChoice = null
    return
  }
  const selected = list.find((p) => p.id === wrapChoice?.extra)
  if (!selected) wrapChoice = null
  const box = $('wrapBox')
  box.innerHTML = `<div class="row"><strong>تغليف الطلب</strong><button type="button" id="wrapToggle" aria-expanded="${!!selected}">${selected ? 'بدون تغليف' : '＋ أضف تغليفًا'}</button></div><div id="wrapOptions" ${selected ? '' : 'hidden'}><div class="wrapList">${list.map((p) => `<button type="button" aria-pressed="${p === selected}" data-id="${p.id}">${photo(p)}<span>${esc(p.name)}</span><b>${money(p.price)}</b></button>`).join('')}</div><div id="customWrap"></div></div>`
  $('wrapToggle').onclick = () => {
    if (selected) {
      wrapChoice = null
      drawWrap(total)
    } else {
      wrapChoice = { extra: list[0].id, n: 1 }
      drawWrap(total)
    }
  }
  box.querySelectorAll('[data-id]').forEach(
    (btn) =>
      (btn.onclick = () => {
        wrapChoice = { extra: btn.dataset.id, n: wrapChoice?.n || 1, note: wrapChoice?.note }
        drawWrap(total)
      }),
  )
  $('grand').textContent = money(total)
  if (!selected) return
  const x = selected
  $('customWrap').innerHTML =
    '<div class="wrapFields">' +
    [x.colors, x.sizes]
      .map(
        (list, i) =>
          '<label>' +
          (i ? 'المقاس' : 'اللون') +
          '<select id="wr' +
          i +
          '">' +
          list
            .map(
              (v) =>
                '<option ' +
                (v === (i ? wrapChoice.size : wrapChoice.color) ? 'selected' : '') +
                '>' +
                esc(v) +
                '</option>',
            )
            .join('') +
          '</select></label>',
      )
      .join('') +
    `<label>العدد<input id="wrNum" type="number" min="1" max="99" required value="${wrapChoice.n || 1}"></label></div><input id="wrNote" maxlength="90" placeholder="رسالة الإهداء (اختياري)" value="${esc(wrapChoice.note || '')}"><div class="row"><small>تكلفة التغليف</small><b id="fee"></b></div>`
  function recalc() {
    let n = +$('wrNum').value
    wrapChoice = {
      wrap: true,
      extra: x.id,
      price: x.price,
      color: $('wr0').value,
      size: $('wr1').value,
      n,
      note: $('wrNote').value.trim(),
    }
    $('fee').textContent = money(n * x.price)
    $('grand').textContent = money(total + n * x.price)
  }
  $('customWrap').oninput = recalc
  recalc()
}
