import AuthModal from '../components/AuthModal';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';

export default function MainLayout({
  activeView,
  title,
  subtitle,
  mode,
  searchQuery,
  sidebarOpen,
  homeSection,
  sets,
  activeSetId,
  syncNotice,
  authOpen,
  onToggleSidebar,
  onCloseMobileSidebar,
  onSearchChange,
  onNavigateHome,
  onBackToLibrary,
  onBackToOverview,
  onModeChange,
  onSelectSet,
  onCreateSet,
  onCloseAuth,
  children,
}) {
  return (
    <div className="app-shell">
      <Header
        activeView={activeView}
        title={title}
        subtitle={subtitle}
        mode={mode}
        searchQuery={searchQuery}
        onToggleSidebar={onToggleSidebar}
        onSearchChange={onSearchChange}
        onBackToLibrary={onBackToLibrary}
        onBackToOverview={onBackToOverview}
        onModeChange={onModeChange}
        onCreateSet={onCreateSet}
      />

      <div className="app-body">
        <Sidebar
          isOpen={sidebarOpen}
          activeView={activeView}
          homeSection={homeSection}
          sets={sets}
          activeSetId={activeSetId}
          onCloseMobile={onCloseMobileSidebar}
          onNavigateHome={onNavigateHome}
          onSelectSet={onSelectSet}
          onCreateSet={onCreateSet}
        />

        <main className="main-content">
          {syncNotice && (
            <p className="sync-banner" role="status">
              {syncNotice}
            </p>
          )}
          {children}
        </main>
      </div>

      {authOpen && <AuthModal onClose={onCloseAuth} />}
    </div>
  );
}
