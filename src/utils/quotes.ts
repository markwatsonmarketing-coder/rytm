const QUOTES_ASSET_URL = `${import.meta.env.BASE_URL}assets/aistudio/Paste_December_20__2026_-_10_32PM_176fea3d`;
const QUOTES_CACHE_KEY = 'rytm_quotes_cache_v1';
const QUOTES_DECK_KEY = 'rytm_quotes_deck_v1';

const FALLBACK_QUOTES = [
  'Nie próbuj zmieniać świata, zanim nie zobaczysz, jak patrzysz na niego własnymi oczami.',
  'Przebudzenie zaczyna się wtedy, gdy przestajesz żyć na autopilocie.',
  'Życie dzieje się teraz, ale większość ludzi spotyka je dopiero we wspomnieniach.',
  'Każdy poranek jest zaproszeniem do ponownego wyboru siebie.',
  'Nie szukaj życia gdzieś daleko. Ono właśnie teraz dzieje się w tobie i wokół ciebie.',
];

let memoryQuotes: string[] | null = null;
let memoryDeck: number[] = [];

function randomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function buildShuffledDeck(length: number, avoidFirst?: number): number[] {
  const deck = Array.from({length}, (_, i) => i);
  // Fisher-Yates shuffle with crypto randomness when available
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  if (avoidFirst !== undefined && deck.length > 1 && deck[deck.length - 1] === avoidFirst) {
    const swapIdx = randomInt(deck.length - 1);
    const tmp = deck[deck.length - 1];
    deck[deck.length - 1] = deck[swapIdx];
    deck[swapIdx] = tmp;
  }
  return deck;
}

function loadDeck(length: number): number[] {
  if (memoryDeck.length > 0 && memoryDeck.every((idx) => idx >= 0 && idx < length)) {
    return memoryDeck;
  }
  try {
    const raw = window.localStorage.getItem(QUOTES_DECK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < length)
      ) {
        memoryDeck = parsed;
        return memoryDeck;
      }
    }
  } catch {
    // Ignore storage errors
  }
  memoryDeck = buildShuffledDeck(length);
  saveDeck(memoryDeck);
  return memoryDeck;
}

function saveDeck(deck: number[]): void {
  try {
    window.localStorage.setItem(QUOTES_DECK_KEY, JSON.stringify(deck));
  } catch {
    // Ignore storage quota errors
  }
}

function parseQuotesText(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+\.\s*/, '').trim())
    .filter((line) => line.length > 5);
}

export async function loadAllQuotes(): Promise<string[]> {
  if (memoryQuotes && memoryQuotes.length > 0) {
    return memoryQuotes;
  }

  try {
    const res = await fetch(QUOTES_ASSET_URL);
    if (res.ok) {
      const text = await res.text();
      const parsed = parseQuotesText(text);
      if (parsed.length > 0) {
        // Shuffle once on load as well so even raw inspection isn't in sequential order
        const shuffled = buildShuffledDeck(parsed.length).map((idx) => parsed[idx]);
        memoryQuotes = shuffled;
        memoryDeck = buildShuffledDeck(shuffled.length);
        saveDeck(memoryDeck);
        try {
          window.localStorage.setItem(QUOTES_CACHE_KEY, JSON.stringify(parsed));
        } catch {
          // Ignore quota error
        }
        return shuffled;
      }
    }
  } catch {
    // Offline fallback below
  }

  try {
    const cached = window.localStorage.getItem(QUOTES_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as string[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const shuffled = buildShuffledDeck(parsed.length).map((idx) => parsed[idx]);
        memoryQuotes = shuffled;
        return shuffled;
      }
    }
  } catch {
    // Ignore parse error
  }

  return buildShuffledDeck(FALLBACK_QUOTES.length).map((idx) => FALLBACK_QUOTES[idx]);
}

/**
 * Draws the next inspiration from a persistent Fisher-Yates shuffled deck so quotes
 * never appear in sequential order and never repeat until the entire pool has cycled.
 */
export function pickRandomQuote(quotes: string[], exclude?: string): string {
  const source = quotes.length > 0 ? quotes : FALLBACK_QUOTES;
  if (source.length === 1) return source[0];

  let deck = loadDeck(source.length);
  if (deck.length === 0) {
    const excludeIdx = exclude ? source.indexOf(exclude) : undefined;
    deck = buildShuffledDeck(source.length, excludeIdx !== -1 ? excludeIdx : undefined);
  }

  let nextIdx = deck.pop()!;
  if (exclude && source[nextIdx] === exclude) {
    if (deck.length === 0) {
      deck = buildShuffledDeck(source.length, nextIdx);
    }
    const altIdx = deck.pop()!;
    deck.unshift(nextIdx);
    nextIdx = altIdx;
  }

  memoryDeck = deck;
  saveDeck(deck);
  return source[nextIdx];
}
