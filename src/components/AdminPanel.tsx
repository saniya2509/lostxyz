import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Flag,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApiError,
  adminDeleteComment,
  adminDeleteItem,
  adminFetchItems,
  adminUpdateStatus,
} from '../lib/api';
import {
  copyToClipboard,
  exportAdminCsv,
  formatDisplayDate,
  formatTimeAgo,
} from '../lib/utils';
import type { Item, ItemStatus, ItemType, ToastTone } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { ItemMedia } from './ItemMedia';
import { PhotoLightbox } from './PhotoLightbox';
import { Wordmark } from './Wordmark';

type StatFilter = 'total' | 'reported' | 'open' | 'returned' | 'hidden' | 'comments';
type SortOption = 'reported' | 'newest' | 'oldest' | 'comments';

interface AdminPanelProps {
  adminKey: string;
  initialItems: Item[];
  isOnline: boolean;
  onLogout: () => void;
  onToast: (message: string, tone: ToastTone) => void;
}

export function AdminPanel({
  adminKey,
  initialItems,
  isOnline,
  onLogout,
  onToast,
}: AdminPanelProps) {
  const [items, setItems] = useState<Item[]>(initialItems);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<number>(() => Date.now());

  const [statFilter, setStatFilter] = useState<StatFilter>('total');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('reported');
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; alt: string } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'item'; id: string; title: string }
    | { kind: 'comment'; id: string; author: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const requestSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const refreshItems = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestSeqRef.current;

      try {
        const fresh = await adminFetchItems(adminKey, controller.signal);
        if (reqId !== requestSeqRef.current) return;
        setItems(fresh);
        setError('');
        setLastUpdated(Date.now());
      } catch (err) {
        if (err instanceof ApiError && err.isAborted) return;
        if (reqId !== requestSeqRef.current) return;
        const msg = err instanceof ApiError ? err.message : 'Failed to refresh admin items.';
        setError(msg);
        if (!silent) onToast(msg, 'error');
      } finally {
        if (reqId === requestSeqRef.current && !silent) {
          setRefreshing(false);
        }
      }
    },
    [adminKey, onToast]
  );

  // 30-second auto-refresh while tab is visible
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void refreshItems(true);
      }
    }, 30_000);
    return () => {
      window.clearInterval(interval);
      abortRef.current?.abort();
    };
  }, [refreshItems]);

  const stats = useMemo(() => {
    let reported = 0;
    let open = 0;
    let returned = 0;
    let hidden = 0;
    let comments = 0;

    for (const item of items) {
      if ((item.flags ?? 0) > 0) reported += 1;
      if (item.status === 'open') open += 1;
      else if (item.status === 'returned') returned += 1;
      else if (item.status === 'hidden') hidden += 1;
      comments += item.comments.length;
    }

    return {
      total: items.length,
      reported,
      open,
      returned,
      hidden,
      comments,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (statFilter === 'reported' && (item.flags ?? 0) <= 0) return false;
      if (statFilter === 'open' && item.status !== 'open') return false;
      if (statFilter === 'returned' && item.status !== 'returned') return false;
      if (statFilter === 'hidden' && item.status !== 'hidden') return false;
      if (statFilter === 'comments' && item.comments.length === 0) return false;

      if (typeFilter !== 'all' && item.type !== typeFilter) return false;

      if (q) {
        const haystack = [
          item.title,
          item.description,
          item.category,
          item.location,
          item.name,
          item.email,
          item.phone,
          item.studentId ?? '',
          item.place,
          item.department,
          ...item.comments.map((c) => `${c.name} ${c.text} ${c.studentId ?? ''}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'reported') {
        const flagDiff = (b.flags ?? 0) - (a.flags ?? 0);
        if (flagDiff !== 0) return flagDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'comments') {
        const diff = b.comments.length - a.comments.length;
        if (diff !== 0) return diff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, statFilter, typeFilter, search, sortBy]);

  async function handleCopyId(id: string, token: string) {
    const ok = await copyToClipboard(id);
    if (ok) {
      setCopiedToken(token);
      onToast(`Copied ${id}`, 'success');
      window.setTimeout(() => {
        setCopiedToken((prev) => (prev === token ? null : prev));
      }, 1800);
    } else {
      onToast('Could not copy to clipboard.', 'error');
    }
  }

  async function handleStatusChange(item: Item, nextStatus: ItemStatus) {
    if (item.status === nextStatus || busyItemId === item.id) return;
    setBusyItemId(item.id);
    try {
      await adminUpdateStatus(adminKey, item.id, nextStatus);
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
      );
      onToast(`Status updated to ${nextStatus}.`, 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Could not update status.', 'error');
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'item') {
        await adminDeleteItem(adminKey, deleteTarget.id);
        setItems((prev) => prev.filter((row) => row.id !== deleteTarget.id));
        onToast('Post deleted.', 'success');
      } else {
        await adminDeleteComment(adminKey, deleteTarget.id);
        setItems((prev) =>
          prev.map((row) => ({
            ...row,
            comments: row.comments.filter((c) => c.id !== deleteTarget.id),
          }))
        );
        onToast('Comment deleted.', 'success');
      }
      setDeleteTarget(null);
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Delete failed. Please try again.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  function handleExportCsv() {
    if (filteredItems.length === 0) {
      onToast('No items to export for the current filter.', 'info');
      return;
    }
    exportAdminCsv(filteredItems);
    onToast(`Exported ${filteredItems.length} item(s) to CSV.`, 'success');
  }

  const statCards: Array<{ key: StatFilter; label: string; value: number; accent: string }> = [
    { key: 'total', label: 'Total', value: stats.total, accent: 'text-[#1B2733]' },
    { key: 'reported', label: 'Reported', value: stats.reported, accent: 'text-[#9E3524]' },
    { key: 'open', label: 'Open', value: stats.open, accent: 'text-[#4A6B8A]' },
    { key: 'returned', label: 'Returned', value: stats.returned, accent: 'text-[#277350]' },
    { key: 'hidden', label: 'Hidden', value: stats.hidden, accent: 'text-[#506273]' },
    { key: 'comments', label: 'Comments', value: stats.comments, accent: 'text-[#C45B41]' },
  ];

  return (
    <div className="min-h-[100svh] bg-[#F4F6F9] pb-12">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-40 glass-bar border-b">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-[68px] flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Wordmark size="sm" />
            <span className="h-6 w-px bg-[#D4DFE9] hidden sm:inline-block" aria-hidden="true" />
            <h1 className="text-sm sm:text-base font-semibold text-[#1B2733] truncate hidden sm:block">
              Admin Panel
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void refreshItems(false)}
              className="min-h-[44px] min-w-[44px] sm:px-4 rounded-2xl bg-white border border-[#D8E2EB] hover:bg-[#F4F6F9] text-[#1B2733] text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              aria-label="Refresh admin list"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#4A6B8A] ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              aria-label="Export CSV"
              className="min-h-[44px] min-w-[44px] sm:px-4 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="min-h-[44px] min-w-[44px] sm:px-4 rounded-2xl bg-[#EEF2F6] hover:bg-[#E1E8EF] text-[#1B2733] text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {!isOnline && (
          <div role="alert" className="rounded-2xl bg-[#FDF0EC] px-4 py-3 text-sm font-medium text-[#9E3524]">
            You are offline. Changes and live refresh will resume when your connection returns.
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-2xl bg-[#FDF0EC] px-4 py-3 text-sm font-medium text-[#9E3524] flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refreshItems(false)}
              className="min-h-[36px] px-3 rounded-xl bg-white text-[#9E3524] text-xs font-semibold shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Clickable Stat Cards */}
        <section aria-label="Moderation summary filters" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {statCards.map((card) => {
            const active = statFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setStatFilter(card.key)}
                aria-pressed={active}
                className={`soft-card p-4 text-left transition-all cursor-pointer min-h-[84px] ${
                  active ? 'ring-2 ring-[#4A6B8A] bg-[#F7FAFC]' : 'hover:bg-white'
                }`}
              >
                <span className="block text-xs font-medium text-[#506273]">{card.label}</span>
                <span className={`mt-1 block text-2xl font-bold tabular-nums ${card.accent}`}>
                  {card.value}
                </span>
              </button>
            );
          })}
        </section>

        {/* Search & Filters */}
        <section className="soft-card p-4 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#506273]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, email, student ID, location, comments..."
              aria-label="Search admin items"
              className="w-full min-h-[44px] rounded-2xl border border-[#D8E2EB] bg-[#F8FAFC] pl-10 pr-10 text-sm text-[#1B2733] focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#506273] hover:text-[#1B2733] cursor-pointer"
                aria-label="Clear admin search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ItemType)}
              aria-label="Filter by type"
              className="min-h-[44px] rounded-2xl border border-[#D8E2EB] bg-white px-3 text-sm text-[#1B2733] flex-1 sm:flex-initial"
            >
              <option value="all">All types</option>
              <option value="lost">Lost</option>
              <option value="found">Found</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort items"
              className="min-h-[44px] rounded-2xl border border-[#D8E2EB] bg-white px-3 text-sm text-[#1B2733] flex-1 sm:flex-initial"
            >
              <option value="reported">Reported first</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="comments">Most commented</option>
            </select>
          </div>
        </section>

        <div className="flex items-center justify-between gap-3 px-1 text-xs text-[#506273]">
          <span className="tabular-nums">
            Showing {filteredItems.length} of {items.length} posts
          </span>
          <span>
            Updated {formatTimeAgo(new Date(lastUpdated).toISOString())} · Auto-refreshes every 30s
          </span>
        </div>

        {/* Items list */}
        {filteredItems.length === 0 ? (
          <div className="soft-card p-10 text-center">
            <p className="text-base font-semibold text-[#1B2733]">No matching posts</p>
            <p className="mt-1 text-sm text-[#506273]">
              Try changing your search query or clicking a different stat card.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatFilter('total');
                setTypeFilter('all');
                setSearch('');
              }}
              className="mt-4 min-h-[44px] px-5 rounded-2xl bg-[#EBF1F6] text-[#4A6B8A] text-sm font-medium hover:bg-[#DCE6F0] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => {
              const isFlagged = (item.flags ?? 0) > 0;
              const isExpanded = expandedCommentsId === item.id;
              const postIdCopyKey = `post-${item.id}`;
              const isBusy = busyItemId === item.id;

              return (
                <article
                  key={item.id}
                  className={`soft-card p-4 sm:p-5 space-y-4 ${
                    isFlagged ? 'ring-1 ring-[#D96F56]/60' : ''
                  }`}
                >
                  <div className="flex flex-col md:flex-row gap-4">
                    <ItemMedia
                      src={item.photo}
                      alt={item.title}
                      category={item.category}
                      type={item.type}
                      zoomable={Boolean(item.photo)}
                      onZoom={() => setZoomPhoto({ src: item.photo, alt: item.title })}
                      compact={!item.photo}
                      className="w-full md:w-44 aspect-[4/3] md:aspect-square rounded-2xl shrink-0"
                    />

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${
                            item.type === 'lost' ? 'bg-[#4A6B8A]' : 'bg-[#C45B41]'
                          }`}
                        >
                          {item.type === 'lost' ? 'Lost' : 'Found'}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === 'returned'
                              ? 'bg-[#E9F5EF] text-[#277350]'
                              : item.status === 'hidden'
                                ? 'bg-[#E6ECF2] text-[#3E5061]'
                                : 'bg-[#EBF1F6] text-[#4A6B8A]'
                          }`}
                        >
                          {item.status === 'returned'
                            ? 'Returned'
                            : item.status === 'hidden'
                              ? 'Hidden'
                              : 'Open'}
                        </span>
                        {isFlagged && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF0EC] px-2.5 py-0.5 text-xs font-semibold text-[#9E3524] tabular-nums">
                            <Flag className="h-3 w-3" aria-hidden="true" />
                            {item.flags} report{item.flags === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg font-semibold text-[#1B2733] leading-snug break-words">
                        {item.title}
                      </h2>

                      <p className="text-xs sm:text-sm text-[#506273] break-words">
                        {item.category} · {item.location} · {formatDisplayDate(item.date)}
                        {item.createdAt ? ` · Posted ${formatTimeAgo(item.createdAt)}` : ''}
                      </p>

                      {item.description && (
                        <p className="text-sm text-[#2A3947] leading-relaxed whitespace-pre-wrap break-words">
                          {item.description}
                        </p>
                      )}

                      {item.type === 'found' && (
                        <p className="text-xs text-[#506273]">
                          Holding:{' '}
                          <span className="font-medium text-[#1B2733]">
                            {item.holding === 'submitted'
                              ? `Submitted at ${item.place || '—'}${item.department ? ` (${item.department})` : ''}`
                              : 'With finder'}
                          </span>
                        </p>
                      )}

                      <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#314252]">
                        <span>
                          Poster: <strong>{item.name || '—'}</strong> · {item.email || '—'}
                          {item.phone ? ` · ${item.phone}` : ''}
                        </span>

                        {item.studentId && (
                          <button
                            type="button"
                            onClick={() => void handleCopyId(item.studentId!, postIdCopyKey)}
                            className="min-h-[36px] px-2.5 rounded-xl bg-[#EBF1F6] hover:bg-[#DCE6F0] text-[#1B2733] font-mono text-xs inline-flex items-center gap-1.5 cursor-pointer"
                            aria-label={`Copy student ID ${item.studentId}`}
                          >
                            <span>{item.studentId}</span>
                            {copiedToken === postIdCopyKey ? (
                              <Check className="h-3.5 w-3.5 text-[#277350]" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#4A6B8A]" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="pt-3 border-t border-[#EDF1F5] flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`status-${item.id}`} className="text-xs font-medium text-[#506273]">
                        Status
                      </label>
                      <select
                        id={`status-${item.id}`}
                        disabled={isBusy}
                        value={item.status}
                        onChange={(e) =>
                          void handleStatusChange(item, e.target.value as ItemStatus)
                        }
                        className="min-h-[44px] rounded-2xl border border-[#D8E2EB] bg-white px-3 text-sm font-medium text-[#1B2733] cursor-pointer disabled:opacity-60"
                      >
                        <option value="open">Open</option>
                        <option value="returned">Returned</option>
                        <option value="hidden">Hidden</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setExpandedCommentsId(isExpanded ? null : item.id)}
                        aria-expanded={isExpanded}
                        className="min-h-[44px] px-3.5 rounded-2xl bg-[#F4F6F9] hover:bg-[#E7EDF3] text-[#1B2733] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <MessageSquare className="h-4 w-4 text-[#4A6B8A]" aria-hidden="true" />
                        <span>Comments ({item.comments.length})</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({ kind: 'item', id: item.id, title: item.title })
                      }
                      className="min-h-[44px] px-4 rounded-2xl bg-[#FDF0EC] hover:bg-[#F7DCD3] text-[#9E3524] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete post</span>
                    </button>
                  </div>

                  {/* Expanded Comments with Student IDs + Delete */}
                  {isExpanded && (
                    <div className="pt-3 border-t border-[#EDF1F5] space-y-2">
                      {item.comments.length === 0 ? (
                        <p className="text-xs text-[#647587]">No comments on this post.</p>
                      ) : (
                        item.comments.map((comment) => {
                          const commentCopyKey = `comment-${comment.id}`;
                          return (
                            <div
                              key={comment.id}
                              className="rounded-2xl bg-[#F4F7FA] p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-semibold text-[#1B2733]">
                                    {comment.name || 'Student'}
                                  </span>
                                  {comment.createdAt && (
                                    <span className="text-[#647587]">
                                      {formatTimeAgo(comment.createdAt)}
                                    </span>
                                  )}
                                  {comment.studentId && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopyId(comment.studentId!, commentCopyKey)
                                      }
                                      className="min-h-[32px] px-2 rounded-lg bg-white hover:bg-[#EBF1F6] text-[#1B2733] font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer border border-[#E0E7EE]"
                                      aria-label={`Copy commenter student ID ${comment.studentId}`}
                                    >
                                      <span>{comment.studentId}</span>
                                      {copiedToken === commentCopyKey ? (
                                        <Check className="h-3 w-3 text-[#277350]" aria-hidden="true" />
                                      ) : (
                                        <Copy className="h-3 w-3 text-[#4A6B8A]" aria-hidden="true" />
                                      )}
                                    </button>
                                  )}
                                </div>
                                <p className="text-sm text-[#2A3947] whitespace-pre-wrap break-words">
                                  {comment.text}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: 'comment',
                                    id: comment.id,
                                    author: comment.name || 'this user',
                                  })
                                }
                                className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#9E3524] hover:bg-[#FDF0EC] inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-start"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'comment'
            ? 'Delete this comment?'
            : 'Delete this post permanently?'
        }
        description={
          deleteTarget?.kind === 'comment'
            ? `This removes the comment by ${deleteTarget.author}. This action cannot be undone.`
            : `This permanently deletes "${deleteTarget?.title ?? ''}", its photo, and all of its comments.`
        }
        confirmLabel={deleteTarget?.kind === 'comment' ? 'Delete comment' : 'Delete post'}
        tone="danger"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <PhotoLightbox
        src={zoomPhoto?.src ?? null}
        alt={zoomPhoto?.alt ?? ''}
        onClose={() => setZoomPhoto(null)}
      />
    </div>
  );
}
