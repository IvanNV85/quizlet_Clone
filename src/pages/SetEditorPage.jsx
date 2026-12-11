import { useEffect, useMemo, useState } from 'react';
import { normalizeDelimiter, parseDelimitedText } from '../utils/importExport';
import { CloseIcon, PlusIcon, TrashIcon, UploadIcon } from '../components/Icons';

function createBlankCard(index = 0) {
  return {
    id: `card-${Date.now()}-${index}`,
    q: '',
    o: ['', ''],
    a: [0],
    explanation: '',
    source: ['Tự tạo'],
  };
}

export default function SetEditorPage({ initialSet, onSave, onCancel }) {
  const [title, setTitle] = useState(initialSet?.title || '');
  const [description, setDescription] = useState(initialSet?.description || '');
  const [cards, setCards] = useState(() =>
    initialSet?.cards?.length ? initialSet.cards : [createBlankCard(0)]
  );
  const [error, setError] = useState('');

  // Custom Import Modal state
  const [importOpen, setImportOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [termSepType, setTermSepType] = useState('tab');
  const [customTermSep, setCustomTermSep] = useState(' - ');
  const [cardSepType, setCardSepType] = useState('newline');
  const [customCardSep, setCustomCardSep] = useState('\\n\\n');

  const resolvedTermSep =
    termSepType === 'tab' ? '\t' : termSepType === 'comma' ? ',' : customTermSep;
  const resolvedCardSep =
    cardSepType === 'newline' ? '\n' : cardSepType === 'semicolon' ? ';' : customCardSep;

  const parsedPreview = useMemo(
    () => parseDelimitedText(pasteText, resolvedTermSep, resolvedCardSep),
    [pasteText, resolvedTermSep, resolvedCardSep]
  );

  useEffect(() => {
    if (!importOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setImportOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [importOpen]);

  const placeholderText = useMemo(() => {
    const t = normalizeDelimiter(resolvedTermSep) === '\t' ? '    ' : normalizeDelimiter(resolvedTermSep) || ' ';
    const c = normalizeDelimiter(resolvedCardSep) === '\n' ? '\n' : `${normalizeDelimiter(resolvedCardSep) || '\n'} `;
    return `Từ 1${t}Định nghĩa 1${c}Từ 2${t}Định nghĩa 2${c}Từ 3${t}Định nghĩa 3`;
  }, [resolvedTermSep, resolvedCardSep]);

  const handleCardQuestionChange = (idx, value) => {
    setCards((prev) => prev.map((c, i) => (i === idx ? { ...c, q: value } : c)));
  };

  const handleCardExplanationChange = (idx, value) => {
    setCards((prev) => prev.map((c, i) => (i === idx ? { ...c, explanation: value } : c)));
  };

  const handleOptionChange = (cardIdx, optIdx, value) => {
    setCards((prev) =>
      prev.map((c, i) => {
        if (i !== cardIdx) return c;
        const nextO = c.o.map((opt, j) => (j === optIdx ? value : opt));
        return { ...c, o: nextO };
      })
    );
  };

  const handleToggleCorrectOption = (cardIdx, optIdx) => {
    setCards((prev) =>
      prev.map((c, i) => {
        if (i !== cardIdx) return c;
        const exists = c.a.includes(optIdx);
        let nextA = exists ? c.a.filter((x) => x !== optIdx) : [...c.a, optIdx];
        if (nextA.length === 0) nextA = [optIdx];
        return { ...c, a: nextA.sort((x, y) => x - y) };
      })
    );
  };

  const handleAddOption = (cardIdx) => {
    setCards((prev) =>
      prev.map((c, i) => (i === cardIdx ? { ...c, o: [...c.o, ''] } : c))
    );
  };

  const handleRemoveOption = (cardIdx, optIdx) => {
    setCards((prev) =>
      prev.map((c, i) => {
        if (i !== cardIdx || c.o.length <= 1) return c;
        const nextO = c.o.filter((_, j) => j !== optIdx);
        const nextA = c.a
          .filter((idx) => idx !== optIdx)
          .map((idx) => (idx > optIdx ? idx - 1 : idx));
        return { ...c, o: nextO, a: nextA.length > 0 ? nextA : [0] };
      })
    );
  };

  const handleAddCard = () => {
    setCards((prev) => [...prev, createBlankCard(prev.length)]);
  };

  const handleRemoveCard = (idx) => {
    setCards((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleAppendParsed = () => {
    if (parsedPreview.length === 0) return;
    setCards((prev) => {
      const nonEmpty = prev.filter((c) => c.q.trim() || c.o.some((o) => o.trim()));
      return [...nonEmpty, ...parsedPreview];
    });
    setPasteText('');
    setImportOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Vui lòng nhập tên bộ học phần.');
      return;
    }

    const cleanedCards = cards
      .map((c, idx) => {
        const cleanOptions = c.o.map((opt) => opt.trim()).filter(Boolean);
        if (!c.q.trim() || cleanOptions.length === 0) return null;

        const keptIndices = [];
        c.o.forEach((opt, origIdx) => {
          if (opt.trim()) keptIndices.push(origIdx);
        });
        const nextA = c.a
          .map((origIdx) => keptIndices.indexOf(origIdx))
          .filter((newIdx) => newIdx !== -1);

        return {
          ...c,
          id: c.id || `card-${Date.now()}-${idx}`,
          q: c.q.trim(),
          o: cleanOptions,
          a: nextA.length > 0 ? nextA : [0],
          explanation: (c.explanation || '').trim(),
          source: Array.isArray(c.source) && c.source.length ? c.source : ['Tự tạo'],
        };
      })
      .filter(Boolean);

    if (cleanedCards.length === 0) {
      setError('Cần ít nhất 1 thẻ có đầy đủ câu hỏi và đáp án.');
      return;
    }

    onSave({
      id: initialSet?.id || `set-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      isDefault: false,
      createdAt: initialSet?.createdAt || new Date().toISOString(),
      cards: cleanedCards,
    });
  };

  return (
    <>
      <form className="editor-view" onSubmit={handleSubmit}>
        <section className="card editor-meta">
          <div className="form-field">
            <label htmlFor="set-title">Tên bộ học phần *</label>
            <input
              id="set-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Từ vựng IELTS, Ôn tập SWR302..."
            />
          </div>

          <div className="form-field">
            <label htmlFor="set-desc">Mô tả</label>
            <input
              id="set-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn về nội dung bộ thẻ (tùy chọn)"
            />
          </div>
        </section>

        <div className="editor-toolbar">
          <span className="badge">Danh sách thẻ ({cards.length})</span>
          <button
            type="button"
            className="btn"
            onClick={() => setImportOpen(true)}
          >
            <UploadIcon size={16} />
            + Nhập dữ liệu (Word, Excel, Google Docs...)
          </button>
        </div>

        <div className="editor-cards-list">
          {cards.map((card, cardIdx) => (
            <section key={card.id} className="card editor-card-item">
              <div className="editor-card-head">
                <span className="badge">Thẻ #{cardIdx + 1}</span>
                <button
                  type="button"
                  className="icon-btn danger"
                  disabled={cards.length <= 1}
                  title="Xóa thẻ này"
                  aria-label={`Xóa thẻ ${cardIdx + 1}`}
                  onClick={() => handleRemoveCard(cardIdx)}
                >
                  <TrashIcon size={16} />
                </button>
              </div>

              <div className="form-field">
                <label htmlFor={`q-${card.id}`}>Câu hỏi / Mặt trước *</label>
                <textarea
                  id={`q-${card.id}`}
                  rows={2}
                  value={card.q}
                  onChange={(e) => handleCardQuestionChange(cardIdx, e.target.value)}
                  placeholder="Nhập câu hỏi hoặc thuật ngữ..."
                />
              </div>

              <div className="form-field">
                <span className="field-label">
                  Đáp án (tích chọn đáp án đúng; nếu chỉ có 1 ô thì dùng làm mặt sau thẻ ghi nhớ)
                </span>
                <div className="editor-options-list">
                  {card.o.map((opt, optIdx) => (
                    <div key={optIdx} className="editor-option-row">
                      <input
                        type="checkbox"
                        checked={card.a.includes(optIdx)}
                        onChange={() => handleToggleCorrectOption(cardIdx, optIdx)}
                        title="Đánh dấu là đáp án đúng"
                        aria-label={`Đáp án ${optIdx + 1} đúng`}
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(cardIdx, optIdx, e.target.value)}
                        placeholder={`Lựa chọn ${String.fromCharCode(65 + optIdx)}`}
                      />
                      {card.o.length > 1 && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Xóa lựa chọn"
                          aria-label="Xóa lựa chọn"
                          onClick={() => handleRemoveOption(cardIdx, optIdx)}
                        >
                          <TrashIcon size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost add-opt-btn"
                  onClick={() => handleAddOption(cardIdx)}
                >
                  <PlusIcon size={14} />
                  Thêm lựa chọn
                </button>
              </div>

              <div className="form-field">
                <label htmlFor={`exp-${card.id}`}>Giải thích (tùy chọn)</label>
                <input
                  id={`exp-${card.id}`}
                  type="text"
                  value={card.explanation || ''}
                  onChange={(e) => handleCardExplanationChange(cardIdx, e.target.value)}
                  placeholder="Giải thích ngắn gọn khi xem đáp án..."
                />
              </div>
            </section>
          ))}

          <button type="button" className="btn add-card-btn" onClick={handleAddCard}>
            <PlusIcon size={18} />
            Thêm thẻ mới
          </button>
        </div>

        {error && (
          <p className="feedback error" role="alert">
            {error}
          </p>
        )}

        <div className="editor-footer">
          <button type="button" className="btn" onClick={onCancel}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary">
            Lưu bộ học phần
          </button>
        </div>
      </form>

      {/* Quizlet-style Custom Import Data Modal */}
      {importOpen && (
        <div
          className="import-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
        >
          <div className="card import-modal">
            <div className="import-modal-head">
              <p id="import-modal-title" className="import-modal-title">
                <strong>Nhập dữ liệu.</strong> Chép và dán dữ liệu ở đây (từ Word, Excel, Google Docs, v.v.)
              </p>
              <button
                type="button"
                className="icon-btn"
                aria-label="Đóng hộp thoại nhập dữ liệu"
                onClick={() => setImportOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <textarea
              className="import-textarea"
              rows={7}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={placeholderText}
              aria-label="Nội dung dữ liệu cần nhập"
              autoFocus
            />

            <div className="delimiter-grid">
              <fieldset className="delimiter-group">
                <legend>Giữa thuật ngữ và định nghĩa</legend>
                <label className="delimiter-option">
                  <input
                    type="radio"
                    name="termSep"
                    checked={termSepType === 'tab'}
                    onChange={() => setTermSepType('tab')}
                  />
                  <span>Tab</span>
                </label>
                <label className="delimiter-option">
                  <input
                    type="radio"
                    name="termSep"
                    checked={termSepType === 'comma'}
                    onChange={() => setTermSepType('comma')}
                  />
                  <span>Phẩy</span>
                </label>
                <label className="delimiter-option">
                  <input
                    type="radio"
                    name="termSep"
                    checked={termSepType === 'custom'}
                    onChange={() => setTermSepType('custom')}
                  />
                  <input
                    type="text"
                    className="delimiter-custom-input"
                    value={customTermSep}
                    onFocus={() => setTermSepType('custom')}
                    onChange={(e) => {
                      setTermSepType('custom');
                      setCustomTermSep(e.target.value);
                    }}
                    placeholder="Tùy chỉnh (VD: -)"
                    aria-label="Dấu phân cách tùy chỉnh giữa thuật ngữ và định nghĩa"
                  />
                </label>
              </fieldset>

              <fieldset className="delimiter-group">
                <legend>Giữa các thẻ</legend>
                <label className="delimiter-option">
                  <input
                    type="radio"
                    name="cardSep"
                    checked={cardSepType === 'newline'}
                    onChange={() => setCardSepType('newline')}
                  />
                  <span>Dòng mới</span>
                </label>
                <label className="delimiter-option">
                  <input
                    type="radio"
                    name="cardSep"
                    checked={cardSepType === 'semicolon'}
                    onChange={() => setCardSepType('semicolon')}
                  />
                  <span>Chấm phẩy</span>
                </label>
                <label className="delimiter-option">
                  <input
                    type="radio"
                    name="cardSep"
                    checked={cardSepType === 'custom'}
                    onChange={() => setCardSepType('custom')}
                  />
                  <input
                    type="text"
                    className="delimiter-custom-input"
                    value={customCardSep}
                    onFocus={() => setCardSepType('custom')}
                    onChange={(e) => {
                      setCardSepType('custom');
                      setCustomCardSep(e.target.value);
                    }}
                    placeholder="Tùy chỉnh (VD: \n\n)"
                    aria-label="Dấu phân cách tùy chỉnh giữa các thẻ"
                  />
                </label>
              </fieldset>
            </div>

            <div className="import-preview-section">
              <h3 className="import-preview-title">
                Xem trước <span className="stat-pill">{parsedPreview.length} thẻ</span>
              </h3>
              {parsedPreview.length === 0 ? (
                <p className="import-preview-empty">Không có nội dung để xem trước</p>
              ) : (
                <div className="preview-cards-list">
                  {parsedPreview.map((card, i) => (
                    <div key={i} className="preview-card-row">
                      <span className="preview-card-num">{i + 1}</span>
                      <span className="preview-card-term">{card.q}</span>
                      <span className="preview-card-def">
                        {card.o[0]}
                        {card.explanation ? ` — ${card.explanation}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="import-modal-footer">
              <button type="button" className="btn" onClick={() => setImportOpen(false)}>
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={parsedPreview.length === 0}
                onClick={handleAppendParsed}
              >
                <PlusIcon size={17} />
                Nhập {parsedPreview.length} thẻ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
