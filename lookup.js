const categories = ['رجالي', 'نسائي', 'للجنسين']

const templateSeed = structuredClone(products)
const library = templateSeed.map((p, i) => ({
  ar: p.info[0],
  en: p.info[1],
  brand: p.info[2],
  shape: p.shape,
  tones: p.info.slice(6, 8),
  notes: p.info.slice(8, 11),
  prices: p.prices,
  desc: p.info[3],
  category: categories[[1, 2, 1, 0, 2, 0, 0, 0][i]],
  aliases: [
    'coco chanel',
    'baccarat 540 باكرا',
    'ysl libre',
    'ديور سوفاج الكسير sauvage elixir',
    'عود وود',
    'بلو ذا شنل بلو دي شنيل blue de chanel',
    'سكندر مان سكاندل سكاندال مان scandal homme jpg',
    'بوس بوتل boss',
  ][i],
}))
function normalizeName(v) {
  return v
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}|ـ/gu, '')
    .replace(/[٠-٩]/g, (n) => '٠١٢٣٤٥٦٧٨٩'.indexOf(n))
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/eau de parfum/g, 'edp')
    .replace(/eau de toilette/g, 'edt')
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}
function suggestedCategory(p) {
  return p?.category || library.find((x) => x.en === p?.info[1])?.category || 'للجنسين'
}
