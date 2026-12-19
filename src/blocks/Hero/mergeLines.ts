import { splitAccentPhrase } from '@/lib/accentPhrase'

/**
 * Line model of the `heroStyle: 'merge'` lockup (MergeHero.tsx; design-reference/home-merge-2026-12-18
 * Main.dc.html / LockedWhite.dc.html). Every line is set so it runs the full width of its column, like the
 * design's hand-tuned stack (72/70/72/68/96px at 390). The fit is CSS (`font-size: min(cap, width / em)`),
 * so the server needs each line's width in em: the advance widths below were measured from the
 * self-hosted Archivo Black (src/app/(frontend)/fonts, 1000px canvas, 2026-12-18).
 */
const ADVANCE: Record<string, number> = {
  A: 0.778, B: 0.778, C: 0.778, D: 0.778, E: 0.722, F: 0.667, G: 0.833, H: 0.833, I: 0.389, J: 0.667,
  K: 0.833, L: 0.667, M: 0.944, N: 0.833, O: 0.833, P: 0.722, Q: 0.833, R: 0.778, S: 0.722, T: 0.722,
  U: 0.833, V: 0.778, W: 1, X: 0.778, Y: 0.778, Z: 0.722,
  ' ': 0.333, '.': 0.333, ',': 0.333, "'": 0.278, '’': 0.278, '!': 0.333, '?': 0.611, '&': 0.889, '-': 0.333,
  ':': 0.333, ';': 0.333, '/': 0.278, '$': 0.667, '%': 1, '+': 0.66, '#': 0.66, '@': 0.74, '"': 0.5, '(': 0.389, ')': 0.389,
}
const DIGIT = 0.667
const UNKNOWN = 0.8
/** letter-spacing of the lockup (-.01em), per character */
const TRACK = -0.01

/** Width of an upper-cased line in em, with a 1.5% safety margin so a fitted line never overflows. */
export function emWidth(text: string): number {
  const upper = text.toUpperCase()
  let w = 0
  for (const ch of upper) w += /\d/.test(ch) ? DIGIT : (ADVANCE[ch] ?? UNKNOWN)
  return Number(((w + TRACK * upper.length) * 1.015).toFixed(3))
}

export type MergeLine = { text: string; em: number }

export type MergeLockup = {
  /** the statement, one word per line (short words are paired so no line is a stub) */
  statement: MergeLine[]
  /** the accent phrase (wine), packed the same way */
  accent: MergeLine[]
  /** words between the accent and the sun word (statement colour); usually empty */
  tail: MergeLine[]
  /** the giant last word; its first O (if any) is the sun */
  sun: { before: string; o: string; after: string; em: number } | null
}

/**
 * Greedy packing: a word joins the line before it while the line stays no wider than the widest single
 * word, or than ~5.6em, whichever is wider (so "THEN WE", 5.1em, is one line as in the design, while
 * "CUSTOM SHOPIFY", 9.7em, stays two).
 */
const PACK_MIN = 5.6
function pack(words: string[]): MergeLine[] {
  if (!words.length) return []
  const limit = Math.max(PACK_MIN, ...words.map(emWidth))
  const lines: string[] = []
  for (const word of words) {
    const last = lines[lines.length - 1]
    if (last !== undefined && emWidth(`${last} ${word}`) <= limit) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines.map((text) => ({ text, em: emWidth(text) }))
}

const words = (text: string) => text.split(/\s+/).filter(Boolean)

/**
 * heading "Custom Shopify stores. Then we grow." + accent "Then we" →
 * statement CUSTOM / SHOPIFY / STORES. · accent THEN WE · sun GR(O)W.
 * Text before the accent is the statement; text after it ends in the sun word (any words between the
 * accent and the last word join the statement's colour as their own lines, before the sun word). With no
 * (matching) accent the last word of the heading is the sun word.
 */
export function mergeLockup(heading: string, accentPhrase?: string | null): MergeLockup {
  const parts = splitAccentPhrase(heading, accentPhrase)
  const before = parts ? parts[0] : heading
  const accent = parts ? parts[1] : ''
  const after = parts ? parts[2] : ''
  let statementWords = words(before)
  let accentWords = words(accent)
  let tailWords = words(after)
  if (!tailWords.length) {
    // nothing after the accent (or no accent): the heading's last word is the sun word, so the mark always shows
    if (accentWords.length) {
      tailWords = accentWords.slice(-1)
      accentWords = accentWords.slice(0, -1)
    } else {
      tailWords = statementWords.slice(-1)
      statementWords = statementWords.slice(0, -1)
    }
  }
  const sunWord = tailWords.length ? tailWords[tailWords.length - 1] : ''
  const extra = tailWords.slice(0, -1)
  const statement = pack(statementWords)
  const accentLines = pack(accentWords)
  const tail = pack(extra)
  const o = sunWord.search(/o/i)
  const sun = sunWord
    ? {
        before: o >= 0 ? sunWord.slice(0, o) : sunWord,
        o: o >= 0 ? sunWord[o] : '',
        after: o >= 0 ? sunWord.slice(o + 1) : '',
        // a word without an O gets the sun after it (an extra O-wide glyph)
        em: o >= 0 ? emWidth(sunWord) : emWidth(`${sunWord}O`),
      }
    : null
  return { statement, accent: accentLines, tail, sun }
}
