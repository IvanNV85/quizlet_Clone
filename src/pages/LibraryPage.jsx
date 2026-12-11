import { useRef, useState } from 'react';
import BentoHighlights from '../components/BentoHighlights';
import {
  ChevronRightIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
  UploadIcon,
} from '../components/Icons';

const FILTER_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'inProgress', label: 'Đang học dở' },
  { id: 'default', label: 'Mặc định' },
  { id: 'custom', label: 'Tự tạo' },
];

export default function LibraryPage({
  homeSection,
  searchQuery,
  sets,
  progressSummary,
  onSelectSet,
  onCreateSet,
  onEditSet,
  onDeleteSet,
  onExportSet,
  onImportJsonFile,
  onClearSearch,
}) {
  const [filterTab, setFilterTab] = useState('all');
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSets = sets.filter((set) => {
    const summary = progressSummary[set.id];
    if (filterTab === 'inProgress' && !summary?.inProgress) return false;
    if (filterTab === 'default' && !set.isDefault) return false;
    if (filterTab === 'custom' && set.isDefault) return false;

    if (!normalizedQuery) return true;
    return (
      set.title.toLowerCase().includes(normalizedQuery) ||
      (set.description || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const defaultSet = sets.find((s) => s.isDefault) || sets[0] || null;
  const continueSets = sets.filter((s) => progressSummary[s.id]?.inProgress);
  const featuredContinue = continueSets.length > 0 ? continueSets : (defaultSet ? [defaultSet] : []);
  const resumeSet = featuredContinue[0] || null;

  const totalCards = sets.reduce((sum, s) => sum + s.cards.length, 0);
  const totalMastered = Object.values(progressSummary).reduce(
    (sum, item) => sum + (item.masteredCount || 0),
    0
  );
  const totalStarred = Object.values(progressSummary).reduce(
    (sum, item) => sum + (item.starredCount || 0),
    0
  );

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

  const triggerImport = () => fileInputRef.current?.click();
  const showHomeSections = homeSection === 'home' && !normalizedQuery;

  return (
    <div className="library-view">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleFileChange}
      />

      {importError && (
        <p className="feedback error library-error" role="alert">
          {importError}
        </p>
      )}

      {/* Continue Learning Section (Quizlet "Học tiếp" structure) */}
      {showHomeSections && featuredContinue.length > 0 && (
        <section id="home-continue" className="continue-section" aria-label="Học tiếp">
          <div className="section-head">
            <h2 className="library-section-title">Học tiếp</h2>
            <button type="button" className="btn btn-ghost" onClick={triggerImport}>
              <UploadIcon size={15} />
              Import .json
            </button>
          </div>

          <div className="continue-grid">
            {featuredContinue.slice(0, 2).map((set) => {
              const summary = progressSummary[set.id] || {
                masteredCount: 0,
                starredCount: 0,
                inProgress: false,
              };
              const total = set.cards.length;
              const percent = total > 0 ? Math.round((summary.masteredCount / total) * 100) : 0;

              return (
                <article key={set.id} className="card continue-card">
                  <div className="continue-card-main">
                    <div className="set-badges">
                      <span className="badge">{total} thuật ngữ</span>
                      {summary.inProgress && <span className="stat-pill">Đang học dở</span>}
                    </div>
                    <h3 className="continue-card-title">{set.title}</h3>
                    <p className="set-card-desc">
                      Đã thuộc {summary.masteredCount}/{total} ({percent}%)
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onSelectSet(set.id)}
                    >
                      {summary.inProgress ? 'Tiếp tục' : 'Bắt đầu học'}
                      <ChevronRightIcon size={17} />
                    </button>
                  </div>

                  <div className="continue-card-art" aria-hidden="true">
                    <span className="continue-art-percent">{percent}%</span>
                    <span className="continue-art-label">Hoàn thành</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Library / Recent Sets Section */}
      <section id="home-library" aria-label="Thư viện bộ học phần">
        <div className="library-toolbar">
          <div className="library-title-wrap">
            <h2 className="library-section-title">
              {normalizedQuery
                ? `Kết quả cho "${searchQuery.trim()}" (${filteredSets.length})`
                : homeSection === 'home'
                  ? `Gần đây (${filteredSets.length})`
                  : `Thư viện của bạn (${filteredSets.length})`}
            </h2>
            {normalizedQuery && (
              <button type="button" className="btn btn-ghost" onClick={onClearSearch}>
                Xóa tìm kiếm
              </button>
            )}
          </div>

          <div className="library-toolbar-right">
            <div className="filter-tabs" role="tablist" aria-label="Lọc bộ học phần">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  className={`filter-tab${filterTab === tab.id ? ' is-active' : ''}`}
                  aria-selected={filterTab === tab.id}
                  onClick={() => setFilterTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {!showHomeSections && (
              <button type="button" className="btn btn-ghost" onClick={triggerImport}>
                <UploadIcon size={15} />
                Import .json
              </button>
            )}
          </div>
        </div>

        {filteredSets.length === 0 ? (
          <div className="card empty-state">
            <h3>Không tìm thấy bộ học phần phù hợp</h3>
            <p>Thử đổi bộ lọc, nhập từ khóa khác hoặc tạo bộ thẻ mới của riêng bạn.</p>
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

                  <h3 className="set-card-title">{set.title}</h3>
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

      {showHomeSections && (
        <BentoHighlights
          totalCards={totalCards}
          totalMastered={totalMastered}
          totalStarred={totalStarred}
          resumeSet={resumeSet}
          onSelectSet={onSelectSet}
          onCreateSet={onCreateSet}
          onTriggerImport={triggerImport}
        />
      )}
    </div>
  );
}
