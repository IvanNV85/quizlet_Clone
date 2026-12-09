import { useRef, useState } from 'react';
import {
  ChevronRightIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';

export default function LibraryView({
  sets,
  progressSummary,
  onSelectSet,
  onCreateSet,
  onEditSet,
  onDeleteSet,
  onExportSet,
  onImportJsonFile,
}) {
  const [query, setQuery] = useState('');
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSets = sets.filter((set) => {
    if (!normalizedQuery) return true;
    return (
      set.title.toLowerCase().includes(normalizedQuery) ||
      (set.description || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImportError('');
    try {
      const text = await file.text();
      onImportJsonFile(text, file.name.replace(/\.json$/i, ''));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Không thể đọc file JSON.');
    }
  };

  return (
    <section className="library-view" aria-label="Thư viện bộ học phần">
      <div className="library-toolbar">
        <div className="search-box">
          <SearchIcon size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm bộ học phần..."
            aria-label="Tìm kiếm bộ học phần"
          />
        </div>

        <div className="library-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon size={16} />
            Import .json
          </button>
          <button type="button" className="btn btn-primary" onClick={onCreateSet}>
            <PlusIcon size={18} />
            Tạo bộ thẻ
          </button>
        </div>
      </div>

      {importError && (
        <p className="feedback error library-error" role="alert">
          {importError}
        </p>
      )}

      {filteredSets.length === 0 ? (
        <div className="card empty-state">
          <h2>Không tìm thấy bộ học phần phù hợp</h2>
          <p>Thử từ khóa khác hoặc tạo bộ thẻ mới của riêng bạn.</p>
          <button type="button" className="btn btn-primary" onClick={onCreateSet}>
            <PlusIcon size={18} />
            Tạo bộ thẻ mới
          </button>
        </div>
      ) : (
        <div className="library-grid">
          {filteredSets.map((set) => {
            const summary = progressSummary[set.id] || {
              masteredCount: 0,
              starredCount: 0,
              inProgress: false,
            };
            const total = set.cards.length;
            const percent = total > 0 ? Math.round((summary.masteredCount / total) * 100) : 0;

            return (
              <article key={set.id} className="card set-card">
                <div className="set-card-top">
                  <div className="set-badges">
                    <span className={`badge${set.isDefault ? '' : ' answer'}`}>
                      {set.isDefault ? 'Mặc định' : 'Tự tạo'}
                    </span>
                    <span className="stat-pill">{total} thẻ</span>
                    {summary.inProgress && (
                      <span className="stat-pill">Đang học dở</span>
                    )}
                  </div>

                  <div className="set-card-tools">
                    <button
                      type="button"
                      className="icon-btn"
                      title="Xuất ra file .json"
                      aria-label={`Xuất ${set.title} ra JSON`}
                      onClick={() => onExportSet(set)}
                    >
                      <DownloadIcon size={16} />
                    </button>
                    {!set.isDefault && (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Chỉnh sửa bộ thẻ"
                          aria-label={`Chỉnh sửa ${set.title}`}
                          onClick={() => onEditSet(set)}
                        >
                          <EditIcon size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Xóa bộ thẻ"
                          aria-label={`Xóa ${set.title}`}
                          onClick={() => {
                            if (window.confirm(`Bạn có chắc muốn xóa bộ "${set.title}"?`)) {
                              onDeleteSet(set.id);
                            }
                          }}
                        >
                          <TrashIcon size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <h2 className="set-card-title">{set.title}</h2>
                <p className="set-card-desc">
                  {set.description || 'Chưa có mô tả cho bộ học phần này.'}
                </p>

                <div className="set-card-stats">
                  <span className="stat-pill correct">
                    Đã thuộc {summary.masteredCount}/{total}
                  </span>
                  <span className="stat-pill star">
                    <StarIcon size={13} filled={summary.starredCount > 0} />
                    {summary.starredCount} gắn sao
                  </span>
                </div>

                <div className="progress-track" aria-hidden="true">
                  <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>

                <div className="set-card-footer">
                  <button
                    type="button"
                    className="btn btn-primary set-study-btn"
                    onClick={() => onSelectSet(set.id)}
                  >
                    {summary.inProgress ? 'Học tiếp' : 'Bắt đầu học'}
                    <ChevronRightIcon size={17} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
