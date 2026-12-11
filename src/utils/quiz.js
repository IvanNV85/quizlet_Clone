/**
 * Returns a Fisher-Yates shuffled copy of an array.
 */
export function shuffled(items) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Checks if the selected answer indices match the expected answer indices.
 */
export function exactMatch(selection, answers) {
  return selection.size === answers.length && answers.every((answer) => selection.has(answer));
}

/**
 * Expands 2-column flashcard sets with up to 3 distractor options from other cards
 * so they can also be practiced in Learn mode.
 */
export function buildStudyCards(cards) {
  if (cards.length <= 1) return cards;
  const allSingleAnswers = cards.map((c) => c.o[c.a[0]] ?? c.o[0]);

  return cards.map((card, idx) => {
    if (card.o.length > 1) return card;
    const distractors = [];
    for (let offset = 1; offset < cards.length && distractors.length < 3; offset++) {
      const candidate = allSingleAnswers[(idx + offset) % cards.length];
      if (candidate && candidate !== card.o[0] && !distractors.includes(candidate)) {
        distractors.push(candidate);
      }
    }
    return distractors.length > 0 ? { ...card, o: [card.o[0], ...distractors], a: [0] } : card;
  });
}
