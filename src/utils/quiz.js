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
