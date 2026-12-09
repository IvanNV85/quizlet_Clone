/**
 * Expand common escape sequences (e.g. \n, \t) when user enters a custom delimiter.
 */
export function normalizeDelimiter(raw) {
  if (!raw) return '';
  return raw.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
}

/**
 * Parse delimited text (e.g. pasted from Word, Excel, Google Docs, or Quizlet) into card objects.
 * Supports custom separators both between term/definition and between cards.
 */
export function parseDelimitedText(rawText, fieldSeparator = '\t', cardSeparator = '\n') {
  const termSep = normalizeDelimiter(fieldSeparator);
  const cardSep = normalizeDelimiter(cardSeparator);
  if (!rawText || !rawText.trim() || !termSep || !cardSep) return [];

  const blocks = rawText
    .split(cardSep)
    .map((line) => line.trim())
    .filter(Boolean);

  const cards = [];
  blocks.forEach((block, index) => {
    const sepIndex = block.indexOf(termSep);
    if (sepIndex === -1) return;

    const q = block.slice(0, sepIndex).trim();
    const rest = block.slice(sepIndex + termSep.length).trim();
    if (!q || !rest) return;

    // Support optional 3rd column for explanation if separated by the same termSep
    const parts = rest.split(termSep).map((p) => p.trim());
    const answer = parts[0];
    const explanation = parts[1] || '';

    if (!answer) return;

    cards.push({
      id: `card-${Date.now()}-${index}`,
      q,
      o: [answer],
      a: [0],
      explanation,
      source: ['Nhập thủ công'],
    });
  });

  return cards;
}

/**
 * Trigger browser download of a StudySet as a formatted .json file.
 */
export function exportSetToJson(studySet) {
  const payload = {
    title: studySet.title,
    description: studySet.description || '',
    exportedAt: new Date().toISOString(),
    cards: studySet.cards,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = (studySet.title || 'study-set')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  link.href = url;
  link.download = `${slug || 'study-set'}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Validate and normalize an imported JSON string (either StudySet object or raw card array).
 */
export function parseImportedJson(jsonText, fallbackTitle = 'Bộ thẻ đã nhập') {
  const parsed = JSON.parse(jsonText);
  const rawCards = Array.isArray(parsed) ? parsed : parsed?.cards;

  if (!Array.isArray(rawCards) || rawCards.length === 0) {
    throw new Error('File JSON không chứa danh sách thẻ hợp lệ.');
  }

  const cards = rawCards
    .filter((c) => c && typeof c.q === 'string' && c.q.trim() && Array.isArray(c.o) && c.o.length > 0)
    .map((c, index) => {
      const validAnswers = Array.isArray(c.a)
        ? c.a.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < c.o.length)
        : [0];
      return {
        id: c.id || `imported-${Date.now()}-${index}`,
        q: c.q.trim(),
        o: c.o.map(String),
        a: validAnswers.length > 0 ? validAnswers : [0],
        explanation: typeof c.explanation === 'string' ? c.explanation : '',
        note: typeof c.note === 'string' ? c.note : undefined,
        link: typeof c.link === 'string' ? c.link : undefined,
        diagram: typeof c.diagram === 'string' ? c.diagram : undefined,
        source: Array.isArray(c.source) && c.source.length > 0 ? c.source : ['Import JSON'],
      };
    });

  if (cards.length === 0) {
    throw new Error('Không tìm thấy thẻ nào hợp lệ trong file JSON.');
  }

  return {
    id: `set-${Date.now()}`,
    title: (!Array.isArray(parsed) && typeof parsed.title === 'string' && parsed.title.trim())
      ? parsed.title.trim()
      : fallbackTitle,
    description: (!Array.isArray(parsed) && typeof parsed.description === 'string')
      ? parsed.description.trim()
      : `Đã nhập ${cards.length} thẻ từ JSON`,
    isDefault: false,
    createdAt: new Date().toISOString(),
    cards,
  };
}
