import {
  CloseIcon,
  FolderIcon,
  HomeIcon,
  PlusIcon,
} from './Icons';

export default function Sidebar({
  isOpen,
  activeView,
  homeSection,
  sets,
  activeSetId,
  onCloseMobile,
  onNavigateHome,
  onSelectSet,
  onCreateSet,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop${isOpen ? ' is-visible' : ''}`}
        aria-hidden="true"
        onClick={onCloseMobile}
      />

      <aside
        className={`app-sidebar${isOpen ? ' is-open' : ' is-collapsed'}`}
        aria-label="Thanh điều hướng chính"
      >
        <div className="sidebar-mobile-head">
          <span className="sidebar-group-title">Menu</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Đóng menu"
            onClick={onCloseMobile}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <nav className="sidebar-group">
          <button
            type="button"
            className={`sidebar-item${activeView === 'library' && homeSection === 'home' ? ' is-active' : ''}`}
            onClick={() => onNavigateHome('home')}
          >
            <HomeIcon size={18} />
            <span>Trang chủ</span>
          </button>
          <button
            type="button"
            className={`sidebar-item${activeView === 'library' && homeSection === 'library' ? ' is-active' : ''}`}
            onClick={() => onNavigateHome('library')}
          >
            <FolderIcon size={18} />
            <span>Thư viện của bạn</span>
          </button>
        </nav>

        <div className="sidebar-divider" />

        <div className="sidebar-group">
          <p className="sidebar-group-title">Bộ học phần của bạn</p>
          <div className="sidebar-sets-list">
            {sets.map((set) => (
              <button
                key={set.id}
                type="button"
                className={`sidebar-item${(activeView === 'study' || activeView === 'set-overview') && activeSetId === set.id ? ' is-active' : ''}`}
                onClick={() => onSelectSet(set.id)}
                title={set.title}
              >
                <FolderIcon size={16} />
                <span className="sidebar-item-truncate">{set.title}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`sidebar-item sidebar-create-item${activeView === 'editor' ? ' is-active' : ''}`}
            onClick={onCreateSet}
          >
            <PlusIcon size={17} />
            <span>Tạo bộ thẻ mới</span>
          </button>
        </div>
      </aside>
    </>
  );
}
