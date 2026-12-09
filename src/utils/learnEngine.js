export const DEFAULT_ROUND_SIZE = 7;
export const ROUND_SIZE_OPTIONS = [7, 10, 15];

/**
 * Build the next study round of up to `roundSize` card indices.
 * Priority:
 *  1. Missed cards from previous rounds (`retryIndices`), preserving order and deduplicating.
 *  2. Unmastered cards (`!masteredIds.has(card.id)`) not already in `retryIndices`.
 */
export function buildNextRound(cards, masteredIds, retryIndices = [], roundSize = DEFAULT_ROUND_SIZE) {
  const total = cards.length;
  if (total === 0) return [];

  const picked = [];
  const seen = new Set();

  for (const idx of retryIndices) {
    if (idx >= 0 && idx < total && !seen.has(idx)) {
      picked.push(idx);
      seen.add(idx);
      if (picked.length >= roundSize) return picked;
    }
  }

  for (let i = 0; i < total; i++) {
    if (seen.has(i)) continue;
    const card = cards[i];
    if (!masteredIds.has(card.id)) {
      picked.push(i);
      seen.add(i);
      if (picked.length >= roundSize) break;
    }
  }

  return picked;
}

/**
 * Extract missed card indices from a completed round's `results` Map.
 */
export function getMissedFromResults(round, results) {
  return round.filter((qIdx) => results.get(qIdx) === false);
}
