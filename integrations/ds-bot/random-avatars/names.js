// The decorative frame a new Bot's name gets: ★葬爱.... <what the Bot does> ヤ
// The middle is the user's own words, and an empty middle keeps both spaces.
export const ZANGAI_FRAME = Object.freeze({ open: '★葬爱....', close: 'ヤ' })

export const zangaiName = (middle = '') => `${ZANGAI_FRAME.open} ${middle} ${ZANGAI_FRAME.close}`

// DS Bot fills the New Bot form's empty name with this placeholder, plus " 2", " 3", …
// when the roster already has one. These are the interface languages DS Bot 0.4.9 ships.
export const hostDefaultNames = Object.freeze([
  'New Bot', 'Neuer Bot', 'Nuevo Bot', '새 Bot', '新 Bot', '新しい Bot', 'Nouveau Bot',
])

export function isHostDefaultName(name) {
  if (typeof name !== 'string') return false
  const base = name.trim().replace(/ \d+$/, '').toLowerCase()
  return base !== '' && hostDefaultNames.some(candidate => candidate.toLowerCase() === base)
}

// Bot names address each other in a group, so a second unnamed Bot must not reuse the
// first one's frame: the number goes in the middle and the frame stays whole.
export function zangaiNameFor(taken = []) {
  const names = new Set(taken)
  for (let index = 1; index <= 999; index += 1) {
    const candidate = zangaiName(index === 1 ? '' : String(index))
    if (!names.has(candidate)) return candidate
  }
  return zangaiName('')
}