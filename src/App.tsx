import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, SearchX, WifiOff } from 'lucide-react';
import {
  ApiError,
  fetchItems,
  isApiConfigured,
  toggleLike,
} from './lib/api';
import { parseHashRoute, shareItemLink } from './lib/utils';
import type {
  FeedFilters,
  Item,
  ItemType,
  ToastMessage,
  ToastTone,
} from './types';
import { AdminPanel } from './components/AdminPanel';
import { BottomNav } from './components/BottomNav';
import { FeedCard } from './components/FeedCard';
import { ItemDetailModal } from './components/ItemDetailModal';
import { LatestStrip } from './components/LatestStrip';
import { LoginScreen } from './components/LoginScreen';
import { PhotoLightbox } from './components/PhotoLightbox';
import { ReportFormModal } from './components/ReportFormModal';
import { SetupScreen } from './components/SetupScreen';
import { FeedSkeletonGrid, LatestStripSkeleton } from './components/Skeletons';
import { StudentHeader } from './components/StudentHeader';
import { ToastStack } from './components/Toast';

const SESSION_KEY = 'clf_student_id';
const PAGE_SIZE = 10;

const INITIAL_FILTERS: FeedFilters = {
  query: '',
  type: 'all',
  category: '',
  date: '',
  location: '',
  status: 'all',
};

function readStoredStudentId(): string | null {
  try {
    const value = window.sessionStorage.getItem(SESSION_KEY);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function writeStoredStudentId(studentId: string | null) {
  try {
    if (studentId) {
      window.sessionStorage.setItem(SESSION_KEY, studentId);
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // sessionStorage unavailable
  }
}

export default function App() {
  const initialRoute = useMemo(() => parseHashRoute(), []);

  const [studentId, setStudentId] = useState<string | null>(() => readStoredStudentId());
  const [adminKey, setAdminKey] = useState<string | null>(null);
  const [adminInitialItems, setAdminInitialItems] = useState<Item[]>([]);
  const [showAdminLogin, setShowAdminLogin] = useState(initialRoute.kind === 'admin');
  const [pendingItemId, setPendingItemId] = useState<string | null>(
    initialRoute.kind === 'item' ? initialRoute.id : null
  );

  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const [filters, setFilters] = useState<FeedFilters>(INITIAL_FILTERS);
  const [activeNav, setActiveNav] = useState<'home' | 'returned'>('home');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [scrolled, setScrolled] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [focusComment, setFocusComment] = useState(false);
  const [reportModalType, setReportModalType] = useState<ItemType | null>(null);
  const [likingIds, setLikingIds] = useState<Record<string, boolean>>({});
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; alt: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const feedRef = useRef<HTMLElement | null>(null);
  const requestSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const addToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Online / offline listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Track scroll for compact cards + sticky bar glass shadow
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Hash routing listener (#admin and #item-ID)
  useEffect(() => {
    const onHashChange = () => {
      const route = parseHashRoute();
      if (route.kind === 'admin') {
        if (!adminKey) {
          setShowAdminLogin(true);
        }
      } else if (route.kind === 'item') {
        setShowAdminLogin(false);
        if (studentId) {
          setSelectedItemId(route.id);
          setFocusComment(false);
        } else {
          setPendingItemId(route.id);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [adminKey, studentId]);

  const loadStudentItems = useCallback(
    async (sid: string, options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      if (!silent) {
        setLoading(true);
        setLoadError('');
      }
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestSeqRef.current;

      try {
        const fetched = await fetchItems(sid, controller.signal);
        if (reqId !== requestSeqRef.current) return;
        setItems(fetched);
        setLoadError('');
        setHasLoadedOnce(true);
      } catch (err) {
        if (err instanceof ApiError && err.isAborted) return;
        if (reqId !== requestSeqRef.current) return;
        const msg = err instanceof ApiError ? err.message : 'Unable to load items right now.';
        setLoadError(msg);
        if (!silent) {
          addToast(msg, 'error');
        }
      } finally {
        if (reqId === requestSeqRef.current && !silent) {
          setLoading(false);
        }
      }
    },
    [addToast]
  );

  // Initial student load & visibility-aware 30-second refresh
  useEffect(() => {
    if (!isApiConfigured || !studentId || adminKey || showAdminLogin) return;

    void loadStudentItems(studentId, { silent: hasLoadedOnce });

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void loadStudentItems(studentId, { silent: true });
      }
    }, 30_000);

    return () => {
      window.clearInterval(interval);
      abortRef.current?.abort();
    };
    // Intentionally omit hasLoadedOnce so switching loaded state doesn't reset the 30s interval
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, adminKey, showAdminLogin, loadStudentItems]);

  // Open deep-linked #item-ID once items are loaded
  useEffect(() => {
    if (!studentId || !pendingItemId || !hasLoadedOnce) return;
    const match = items.find((item) => item.id === pendingItemId);
    if (match) {
      setSelectedItemId(match.id);
      setFocusComment(false);
    } else {
      addToast('That shared item could not be found or is no longer visible.', 'info');
    }
    setPendingItemId(null);
  }, [studentId, pendingItemId, hasLoadedOnce, items, addToast]);

  const selectedItem = useMemo(
    () => (selectedItemId ? items.find((i) => i.id === selectedItemId) ?? null : null),
    [items, selectedItemId]
  );

  const latestItems = useMemo(() => items.slice(0, 8), [items]);

  const filteredItems = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return items.filter((item) => {
      if (filters.type !== 'all' && item.type !== filters.type) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.location && item.location !== filters.location) return false;
      if (filters.date && item.date !== filters.date) return false;
      if (filters.status !== 'all' && item.status !== filters.status) return false;
      if (q) {
        const text = `${item.title} ${item.description} ${item.category} ${item.location} ${item.name} ${item.place} ${item.department}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [items, filters]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  function handleFiltersChange(patch: Partial<FeedFilters>) {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      if (patch.status !== undefined) {
        setActiveNav(patch.status === 'returned' ? 'returned' : 'home');
      }
      return next;
    });
    setVisibleCount(PAGE_SIZE);
  }

  function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
    setActiveNav('home');
    setVisibleCount(PAGE_SIZE);
  }

  function handleNavigate(tab: 'home' | 'returned') {
    setActiveNav(tab);
    setFilters((prev) => ({
      ...prev,
      status: tab === 'returned' ? 'returned' : 'all',
    }));
    setVisibleCount(PAGE_SIZE);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenItem(item: Item, focusOnComment = false) {
    setSelectedItemId(item.id);
    setFocusComment(focusOnComment);
    try {
      window.history.replaceState(null, '', `#item-${encodeURIComponent(item.id)}`);
    } catch {
      // ignore
    }
  }

  function handleCloseItem() {
    setSelectedItemId(null);
    setFocusComment(false);
    if (window.location.hash.startsWith('#item-')) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore
      }
    }
  }

  async function handleLike(item: Item) {
    if (!studentId || likingIds[item.id]) return;

    const prevLiked = item.liked;
    const prevLikes = item.likes;

    setLikingIds((prev) => ({ ...prev, [item.id]: true }));
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              liked: !prevLiked,
              likes: Math.max(0, prevLikes + (prevLiked ? -1 : 1)),
            }
          : row
      )
    );

    try {
      await toggleLike(studentId, item.id);
    } catch (err) {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, liked: prevLiked, likes: prevLikes } : row
        )
      );
      addToast(err instanceof ApiError ? err.message : 'Could not update like.', 'error');
    } finally {
      setLikingIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  }

  async function handleShare(item: Item) {
    const result = await shareItemLink(item);
    if (result === 'copied') {
      addToast('Link copied to clipboard.', 'success');
    } else if (result === 'shared') {
      addToast('Share sheet opened.', 'info');
    }
  }

  function handleStudentLogin(sid: string) {
    writeStoredStudentId(sid);
    setStudentId(sid);
    setShowAdminLogin(false);
    setHasLoadedOnce(false);
  }

  function handleAdminLogin(key: string, adminItems: Item[]) {
    setAdminKey(key);
    setAdminInitialItems(adminItems);
    setShowAdminLogin(false);
    try {
      window.history.replaceState(null, '', '#admin');
    } catch {
      // ignore
    }
  }

  function handleAdminLogout() {
    setAdminKey(null);
    setAdminInitialItems([]);
    setShowAdminLogin(false);
    if (window.location.hash.toLowerCase() === '#admin') {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore
      }
    }
  }

  function handleStudentLogout() {
    abortRef.current?.abort();
    writeStoredStudentId(null);
    setStudentId(null);
    setItems([]);
    setHasLoadedOnce(false);
    setSelectedItemId(null);
    setReportModalType(null);
    setFilters(INITIAL_FILTERS);
    setActiveNav('home');
    setPendingItemId(null);
    setShowAdminLogin(false);
    if (window.location.hash) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore
      }
    }
  }

  function handleExitAdminMode() {
    setShowAdminLogin(false);
    if (window.location.hash.toLowerCase() === '#admin') {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore
      }
    }
  }

  if (!isApiConfigured) {
    return <SetupScreen />;
  }

  if (adminKey) {
    return (
      <>
        <AdminPanel
          adminKey={adminKey}
          initialItems={adminInitialItems}
          isOnline={isOnline}
          onLogout={handleAdminLogout}
          onToast={addToast}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (!studentId || showAdminLogin) {
    return (
      <>
        <LoginScreen
          initialAdminMode={showAdminLogin}
          hasPendingItem={Boolean(pendingItemId)}
          onStudentLogin={handleStudentLogin}
          onAdminLogin={handleAdminLogin}
          onExitAdminMode={handleExitAdminMode}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const hasActiveFilter =
    Boolean(filters.query) ||
    filters.type !== 'all' ||
    Boolean(filters.category) ||
    Boolean(filters.location) ||
    Boolean(filters.date) ||
    filters.status !== 'all';

  return (
    <div className="min-h-[100svh] bg-[#F4F6F9] pb-24 md:pb-12">
      <StudentHeader
        filters={filters}
        scrolled={scrolled}
        activeNav={activeNav}
        onFiltersChange={handleFiltersChange}
        onResetFilters={handleResetFilters}
        onOpenReport={(type) => setReportModalType(type)}
        onNavigate={handleNavigate}
        onLogout={handleStudentLogout}
      />

      <main className="max-w-7xl mx-auto px-4 md:px-6">
        {!isOnline && (
          <div
            role="alert"
            className="mt-4 rounded-2xl bg-[#FDF0EC] px-4 py-3 text-sm font-medium text-[#9E3524] flex items-center gap-2.5"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>You are offline. Showing the last loaded items until you reconnect.</span>
          </div>
        )}

        {/* Latest Strip */}
        {activeNav === 'home' && !hasActiveFilter && (
          loading && !hasLoadedOnce ? (
            <div className="mt-6">
              <div className="h-5 w-20 rounded bg-[#E6ECF2] skeleton-pulse mb-3" />
              <LatestStripSkeleton />
            </div>
          ) : (
            <LatestStrip
              items={latestItems}
              onSelect={(item) => handleOpenItem(item)}
              onViewAll={() => {
                handleResetFilters();
                feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          )
        )}

        {/* Feed Section */}
        <section ref={feedRef} aria-labelledby="feed-heading" className="mt-6 scroll-mt-24">
          <div className="flex items-center justify-between gap-3 mb-4 px-0.5">
            <div className="min-w-0">
              <h2 id="feed-heading" className="text-base sm:text-lg font-semibold text-[#1B2733]">
                {activeNav === 'returned' ? 'Returned items' : 'Campus feed'}
              </h2>
              {hasLoadedOnce && (
                <p className="text-xs text-[#506273] tabular-nums">
                  {filteredItems.length} {filteredItems.length === 1 ? 'post' : 'posts'}
                  {hasActiveFilter ? ' matching your filters' : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void loadStudentItems(studentId)}
              className="min-h-[44px] px-3.5 rounded-2xl bg-white border border-[#D8E2EB] hover:bg-[#F4F6F9] text-[#1B2733] text-xs font-medium inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              aria-label="Refresh feed"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#4A6B8A] ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>

          {loading && !hasLoadedOnce ? (
            <FeedSkeletonGrid />
          ) : loadError && !hasLoadedOnce ? (
            <div className="soft-card p-8 sm:p-10 text-center max-w-lg mx-auto">
              <p className="text-base font-semibold text-[#1B2733]">Couldn&apos;t load items</p>
              <p className="mt-1.5 text-sm text-[#506273] leading-relaxed">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadStudentItems(studentId)}
                className="mt-5 min-h-[48px] px-6 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-semibold cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="soft-card p-8 sm:p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF1F6] text-[#4A6B8A]">
                <SearchX className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-[#1B2733]">
                {hasActiveFilter ? 'No matching items found' : 'No items posted yet'}
              </h3>
              <p className="mt-1 text-sm text-[#506273] max-w-sm mx-auto">
                {hasActiveFilter
                  ? 'Try broadening your search or clearing the active filters.'
                  : 'Lost or found something on campus? File the first report so students can help.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                {hasActiveFilter ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[44px] px-5 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-medium cursor-pointer"
                  >
                    Clear filters
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setReportModalType('lost')}
                      className="min-h-[44px] px-5 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-medium cursor-pointer"
                    >
                      Report lost item
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportModalType('found')}
                      className="min-h-[44px] px-5 rounded-2xl bg-[#C45B41] hover:bg-[#AA4D36] text-white text-sm font-medium cursor-pointer"
                    >
                      Report found item
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {displayedItems.map((item) => (
                  <FeedCard
                    key={item.id}
                    item={item}
                    liking={Boolean(likingIds[item.id])}
                    onLike={(target) => void handleLike(target)}
                    onComment={(target) => handleOpenItem(target, true)}
                    onShare={(target) => void handleShare(target)}
                    onDetails={(target) => handleOpenItem(target, false)}
                  />
                ))}
              </div>

              {filteredItems.length > visibleCount && (
                <div className="mt-7 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="min-h-[48px] px-7 rounded-2xl bg-white hover:bg-[#EBF1F6] text-[#1B2733] text-sm font-semibold shadow-sm border border-[#D8E2EB] transition-colors cursor-pointer tabular-nums"
                  >
                    Show more ({filteredItems.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <BottomNav
        activeTab={activeNav}
        onHome={() => handleNavigate('home')}
        onReport={() => setReportModalType('lost')}
        onReturned={() => handleNavigate('returned')}
      />

      {selectedItem && (
        <ItemDetailModal
          key={selectedItem.id}
          item={selectedItem}
          allItems={items}
          studentId={studentId}
          focusCommentOnOpen={focusComment}
          liking={Boolean(likingIds[selectedItem.id])}
          onClose={handleCloseItem}
          onLike={(target) => void handleLike(target)}
          onShare={(target) => void handleShare(target)}
          onSelectItem={(target) => handleOpenItem(target, false)}
          onRefresh={() => loadStudentItems(studentId, { silent: true })}
          onToast={addToast}
          onZoomPhoto={(src, alt) => setZoomPhoto({ src, alt })}
        />
      )}

      {reportModalType && (
        <ReportFormModal
          initialType={reportModalType}
          studentId={studentId}
          onClose={() => setReportModalType(null)}
          onCreated={async () => {
            if (activeNav === 'returned') {
              setActiveNav('home');
              setFilters((prev) => ({ ...prev, status: 'all' }));
            }
            await loadStudentItems(studentId, { silent: true });
          }}
          onToast={addToast}
        />
      )}

      <PhotoLightbox
        src={zoomPhoto?.src ?? null}
        alt={zoomPhoto?.alt ?? ''}
        onClose={() => setZoomPhoto(null)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
