import { useMemo, useState } from 'react';
import { parseDelimitedText } from '../utils/importExport';
import { PlusIcon, TrashIcon, UploadIcon } from './Icons';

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

export default function SetEditor({ initialSet, onSave, onCancel }) {
  const [title, setTitle] = useState(initialSet?.title || '');
  const [description, setDescription] = useState(initialSet?.description || '');
  const [cards, setCards] = useState(() =>
    initialSet?.cards?.length ? initialSet.cards : [createBlankCard(0)]
  );
  const [activeTab, setActiveTab] = useState('manual');
  const [pasteText, setPasteText] = useState('');
  const [fieldSeparator, setFieldSeparator] = useState('\t');
  const [error, setError] = useState('');

  const parsedPreview = useMemo(
    () => parseDelimitedText(pasteText, fieldSeparator, '\n'),
    [pasteText, fieldSeparator]
  );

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
    setActiveTab('manual');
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

        // Re-map answer indices against non-empty options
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

      <div className="editor-tabs-bar">
        <div className="mode-tabs" role="tablist" aria-label="Phương thức nhập thẻ">
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={activeTab === 'manual'}
            aria-pressed={activeTab === 'manual'}
            onClick={() => setActiveTab('manual')}
          >
            Nhập từng thẻ ({cards.length})
          </button>
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={activeTab === 'paste'}
            aria-pressed={activeTab === 'paste'}
            onClick={() => setActiveTab('paste')}
          >
            <UploadIcon size={16} />
            Dán từ Excel / Quizlet
          </button>
        </div>
      </div>

      {activeTab === 'paste' ? (
        <section className="card paste-panel">
          <h2>Dán nhanh dữ liệu từ Excel hoặc Quizlet</h2>
          <p className="setup-desc">
            Mỗi dòng là 1 thẻ. Dùng dấu phân cách giữa <strong>Câu hỏi</strong> và{' '}
            <strong>Đáp án</strong> (có thể thêm cột thứ 3 cho giải thích).
          </p>

          <div className="form-field">
            <label htmlFor="field-sep">Dấu phân cách giữa câu hỏi và đáp án</label>
            <select
              id="field-sep"
              className="jump-select"
              value={fieldSeparator}
              onChange={(e) => setFieldSeparator(e.target.value)}
            >
              <option value={'\t'}>Tab (mặc định khi copy từ Excel / Quizlet)</option>
              <option value=" - ">Dấu gạch ngang ( - )</option>
              <option value=",">Dấu phẩy (,)</option>
              <option value=";">Dấu chấm phẩy (;)</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="paste-area">Nội dung dán vào</label>
            <textarea
              id="paste-area"
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Ví dụ:\nWork Breakdown Structure\tPhân rã công việc thành các gói nhỏ\nCritical Path\tĐường găng của dự án`}
            />
          </div>

          <div className="paste-preview">
            <p className="stat-pill">
              Nhận diện được: <strong>{parsedPreview.length}</strong> thẻ hợp lệ
            </p>
            {parsedPreview.length > 0 && (
              <ul className="preview-list">
                {parsedPreview.slice(0, 5).map((card, i) => (
                  <li key={i}>
                    <strong>{card.q}</strong> → {card.o[0]}
                  </li>
                ))}
                {parsedPreview.length > 5 && (
                  <li className="preview-more">...và {parsedPreview.length - 5} thẻ nữa</li>
                )}
              </ul>
            )}
          </div>

          <div className="actions-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={parsedPreview.length === 0}
              onClick={handleAppendParsed}
            >
              <PlusIcon size={17} />
              Thêm {parsedPreview.length} thẻ vào danh sách
            </button>
          </div>
        </section>
      ) : (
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
      )}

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
  );
}
