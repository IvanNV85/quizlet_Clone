import { useMemo, useState } from 'react';
import { CheckCircleIcon, EditIcon, SearchIcon, StarIcon } from './Icons';

const PAGE_SIZE = 30;

const TERM_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'starred', label: 'Đã gắn sao' },
  { id: 'unmastered', label: 'Chưa thuộc' },
  { id: 'mastered', label: 'Đã thuộc' },
];

export default function SetTermsList({
  studySet,
  cards,
  masteredIds,
  starredIds,
  onToggleStarById,
  onEditSet,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredCards = useMemo(() => {
    return cards.filter((card) => {
      const isMastered = masteredIds.has(card.id);
      const isStarred = starredIds.has(card.id);

      if (filter === 'starred' && !isStarred) return false;
      if (filter === 'unmastered' && isMastered) return false;
      if (filter === 'mastered' && !isMastered) return false;

      if (!normalizedQuery) return true;
      const inQuestion = card.q.toLowerCase().includes(normalizedQuery);
      const inOptions = card.o.some((opt) => opt.toLowerCase().includes(normalizedQuery));
      const inExplanation = (card.explanation || '').toLowerCase().includes(normalizedQuery);
      return inQuestion || inOptions || inExplanation;
    });
  }, [cards, masteredIds, starredIds, filter, normalizedQuery]);

  const isFiltering = Boolean(normalizedQuery) || filter !== 'all';
  const displayedCards = isFiltering ? filteredCards : filteredCards.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredCards.length - displayedCards.length);

  return (
    <section className="set-terms-section" aria-label="Thuật ngữ trong học phần này">
      <div className="set-terms-header">
        <div className="set-terms-title-row">
          <h3 className="set-terms-title">
            Thuật ngữ trong học phần này ({filteredCards.length})
          </h3>
        </div>

        <div className="set-terms-controls">
          <div className="terms-search-box">
            <SearchIcon size={16} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm câu hỏi hoặc đáp án trong học phần..."
              aria-label="Tìm câu hỏi trong học phần"
            />
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Lọc câu hỏi trong học phần">
            {TERM_FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                className={`filter-tab${filter === tab.id ? ' is-active' : ''}`}
                aria-selected={filter === tab.id}
                onClick={() => {
                  setFilter(tab.id);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {tab.label}
                {tab.id === 'starred' ? ` (${starredIds.size})` : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {displayedCards.length === 0 ? (
        <div className="card empty-state">
          <p>Không có câu hỏi nào phù hợp với bộ lọc hiện tại.</p>
        </div>
      ) : (
        <ul className="set-terms-list">
          {displayedCards.map((card) => {
            const isStarred = starredIds.has(card.id);
            const isMastered = masteredIds.has(card.id);
            const multiOption = card.o.length > 1;
            const correctLines = card.a
              .map((ansIdx) => {
                const text = card.o[ansIdx];
                if (!text) return null;
                return multiOption ? `${String.fromCharCode(65 + ansIdx)}. ${text}` : text;
              })
              .filter(Boolean);

            return (
              <li key={card.id} className="card term-detail-card">
                <div className="term-detail-left">
                  <p className="term-detail-q">{card.q}</p>

                  {card.diagram && (
                    <img
                      className="term-detail-diagram"
                      src={card.diagram}
                      alt="Sơ đồ minh họa câu hỏi"
                      loading="lazy"
                    />
                  )}

                  {multiOption && (
                    <ul className="term-options-list">
                      {card.o.map((opt, idx) => (
                        <li key={idx}>
                          {String.fromCharCode(65 + idx)}. {opt}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="term-detail-divider" aria-hidden="true" />

                <div className="term-detail-right">
                  <div className="term-detail-actions">
                    {isMastered && (
                      <span className="stat-pill correct">
                        <CheckCircleIcon size={13} />
                        Đã thuộc
                      </span>
                    )}

                    <button
                      type="button"
                      className={`icon-btn${isStarred ? ' is-starred-icon' : ''}`}
                      aria-pressed={isStarred}
                      aria-label={isStarred ? 'Bỏ gắn sao' : 'Gắn sao'}
                      title={isStarred ? 'Bỏ gắn sao' : 'Gắn sao'}
                      onClick={() => onToggleStarById(card.id)}
                    >
                      <StarIcon size={15} filled={isStarred} />
                    </button>

                    {!studySet.isDefault && (
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Chỉnh sửa bộ thẻ"
                        title="Chỉnh sửa bộ thẻ"
                        onClick={() => onEditSet(studySet)}
                      >
                        <EditIcon size={15} />
                      </button>
                    )}
                  </div>

                  <div className="term-answer-block">
                    {correctLines.map((line, i) => (
                      <p key={i} className="term-answer-line">
                        {line}
                      </p>
                    ))}

                    {card.explanation && (
                      <p className="term-note-line">
                        <strong>Giải thích:</strong> {card.explanation}
                      </p>
                    )}

                    {card.note && (
                      <p className="term-note-line">
                        <strong>Ghi chú:</strong> {card.note}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {remainingCount > 0 && (
        <div className="set-terms-pagination">
          <button
            type="button"
            className="btn"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          >
            Xem thêm {Math.min(PAGE_SIZE, remainingCount)} câu
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setVisibleCount(filteredCards.length)}
          >
            Hiển thị tất cả ({filteredCards.length})
          </button>
        </div>
      )}
    </section>
  );
}
