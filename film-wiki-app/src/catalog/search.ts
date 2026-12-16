// Identical keys for the build-time SQLite projection and mobile substring search.
// Keep column boundaries so digits at the ends of adjacent fields cannot join.
export function key(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s‐‑‒–—._\-\/：:]+/g, '')
}

const brands: Record<string, string> = {
  柯达: 'kodak',
  柯達: 'kodak',
  伊尔福: 'ilford',
  伊爾福: 'ilford',
  依尔福: 'ilford',
  富士: 'fuji',
  福马: 'foma',
  爱克发: 'agfa',
  爱克發: 'agfa',
  乐凯: 'lucky',
}
const brandPattern = new RegExp(Object.keys(brands).join('|'), 'g')
export function brandTerms(text: string): string[] {
  return [
    ...new Set((text.match(brandPattern) ?? []).map((name) => brands[name])),
  ]
}
const aliases: Record<string, string> = {
  'hp5+': 'hp5plus',
  '135胶卷': '135',
  '120胶卷': '120',
  '35毫米': '35mm',
  彩负: '彩色负片',
  彩正: '彩色反转',
  反轉: '反转',
  正沖: '正冲',
  漂白旁路: '跳漂',
  xpro: '交叉冲洗',
  crossprocessing: '交叉冲洗',
  reversal: '反转',
}

export function terms(query: string): string[] {
  const expanded = query
    .slice(0, 160)
    .normalize('NFKC')
    .replace(/炮塔|波特拉/g, ' portra ')
    .replace(/金\s*200(?!\d)/g, ' kodak gold200 ')
    .replace(brandPattern, (s) => ' ' + brands[s] + ' ')
  return [
    ...new Set(
      expanded
        .split(/\s+/)
        .map(key)
        .filter(Boolean)
        .map((s) => (Object.hasOwn(aliases, s) ? aliases[s] : s)),
    ),
  ]
}
