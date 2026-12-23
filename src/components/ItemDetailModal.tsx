import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BellRing,
  Building2,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Share2,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  ApiError,
  addComment,
  notifyPoster,
  reportItem,
  resolveItem,
} from '../lib/api';
import {
  findPossibleMatches,
  formatDisplayDate,
  formatTimeAgo,
  isValidEmail,
  isValidPin,
  safeMailtoUrl,
} from '../lib/utils';
import type { Item, ToastTone } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { ItemMedia } from './ItemMedia';

interface ItemDetailModalProps {
  item: Item;
  allItems: Item[];
  studentId: string;
  focusCommentOnOpen?: boolean;
  liking: boolean;
  onClose: () => void;
  onLike: (item: Item) => void;
  onShare: (item: Item) => void;
  onSelectItem: (item: Item) => void;
  onRefresh: () => Promise<void>;
  onToast: (message: string, tone: ToastTone) => void;
  onZoomPhoto: (src: string, alt: string) => void;
}

export function ItemDetailModal({
  item,
  allItems,
  studentId,
  focusCommentOnOpen = false,
  liking,
  onClose,
  onLike,
  onShare,
  onSelectItem,
  onRefresh,
  onToast,
  onZoomPhoto,
}: ItemDetailModalProps) {
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);

  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const [activeDrawer, setActiveDrawer] = useState<'none' | 'notify' | 'resolve'>('none');

  const [notifyName, setNotifyName] = useState('');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyText, setNotifyText] = useState('');
  const [notifyError, setNotifyError] = useState('');
  const [sendingNotify, setSendingNotify] = useState(false);

  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState('');
  const [resolving, setResolving] = useState(false);

  const [confirmReportOpen, setConfirmReportOpen] = useState(false);
  const [reporting, setReporting] = useState(false);

  const matches = useMemo(() => findPossibleMatches(item, allItems), [item, allItems]);

  const mailtoHref = useMemo(
    () =>
      safeMailtoUrl(
        item.email,
        `Campus Lost & Found: ${item.title}`,
        `Hi ${item.name || 'there'},\n\nI saw your ${item.type} post for "${item.title}" (${item.location}).\n`
      ),
    [item.email, item.name, item.title, item.type, item.location]
  );

  // Focus comment box if opened from Comment button
  useEffect(() => {
    if (focusCommentOnOpen) {
      const timer = window.setTimeout(() => {
        commentInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        commentInputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [focusCommentOnOpen, item.id]);

  // Close on Escape (when no nested confirm dialog is open)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !confirmReportOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmReportOpen, onClose]);

  // Prevent background page scrolling while modal is open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  async function handleCommentSubmit(event: FormEvent) {
    event.preventDefault();
    if (postingComment) return;
    setCommentError('');

    const cleanName = commentName.trim();
    const cleanText = commentText.trim();
    if (!cleanName || !cleanText) {
      setCommentError('Enter your name and comment.');
      return;
    }

    setPostingComment(true);
    try {
      await addComment(studentId, item.id, cleanName, cleanText);
      setCommentText('');
      onToast('Comment posted.', 'success');
      await onRefresh();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not post comment.';
      setCommentError(msg);
      onToast(msg, 'error');
    } finally {
      setPostingComment(false);
    }
  }

  async function handleNotifySubmit(event: FormEvent) {
    event.preventDefault();
    if (sendingNotify) return;
    setNotifyError('');

    const cleanName = notifyName.trim();
    const cleanEmail = notifyEmail.trim();
    const cleanText = notifyText.trim();
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setNotifyError('Enter a valid email address so the poster can reply.');
      return;
    }
    if (!cleanText) {
      setNotifyError('Write a short message for the poster.');
      return;
    }

    setSendingNotify(true);
    try {
      await notifyPoster(studentId, item.id, cleanName || 'A student', cleanEmail, cleanText);
      setNotifyText('');
      setActiveDrawer('none');
      onToast('Notification email sent to the poster.', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not send notification.';
      setNotifyError(msg);
      onToast(msg, 'error');
    } finally {
      setSendingNotify(false);
    }
  }

  async function handleResolveSubmit(event: FormEvent) {
    event.preventDefault();
    if (resolving) return;
    setPinError('');

    if (!isValidPin(pinValue)) {
      setPinError('Enter the 4-digit PIN used when this post was created.');
      return;
    }

    setResolving(true);
    try {
      await resolveItem(studentId, item.id, pinValue.trim());
      setPinValue('');
      setActiveDrawer('none');
      onToast('Item marked as returned.', 'success');
      await onRefresh();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not mark item as returned.';
      setPinError(msg);
      onToast(msg, 'error');
    } finally {
      setResolving(false);
    }
  }

  async function handleConfirmReport() {
    if (reporting) return;
    setReporting(true);
    try {
      await reportItem(studentId, item.id);
      setConfirmReportOpen(false);
      onToast('Post reported for admin review.', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not report this post.';
      onToast(msg, 'error');
      setConfirmReportOpen(false);
    } finally {
      setReporting(false);
    }
  }

  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2733]/50 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      onClick={onClose}
    >
      <div
        className="glass-modal animate-modal-rise w-full max-w-2xl max-h-[94svh] sm:max-h-[90svh] rounded-t-[28px] sm:rounded-[28px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E6ECF2] bg-white/90 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold text-white whitespace-nowrap ${
                isLost ? 'bg-[#4A6B8A]' : 'bg-[#C45B41]'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            {isReturned && (
              <span className="rounded-full bg-[#277350] px-3 py-1 text-xs font-semibold text-white whitespace-nowrap">
                Returned
              </span>
            )}
            <span className="text-xs text-[#506273] truncate">{item.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#506273] hover:bg-[#EBF1F6] hover:text-[#1B2733] transition-colors cursor-pointer"
            aria-label="Close item details"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <ItemMedia
            src={item.photo}
            alt={item.title}
            category={item.category}
            type={item.type}
            zoomable={Boolean(item.photo)}
            onZoom={() => onZoomPhoto(item.photo, item.title)}
            className="aspect-[16/10] w-full"
          />

          <div className="p-5 sm:p-6 space-y-6">
            {/* Title & meta */}
            <div>
              <h2
                id="item-detail-title"
                className="text-xl sm:text-2xl font-bold text-[#1B2733] leading-tight break-words"
              >
                {item.title}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[#506273]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#4A6B8A]" aria-hidden="true" />
                  <span>{item.location}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#4A6B8A]" aria-hidden="true" />
                  <span>{formatDisplayDate(item.date)}</span>
                </span>
                {item.createdAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Posted {formatTimeAgo(item.createdAt)}</span>
                  </>
                )}
              </div>

              {item.description && (
                <p className="mt-4 text-[15px] text-[#2A3947] leading-relaxed whitespace-pre-wrap break-words">
                  {item.description}
                </p>
              )}
            </div>

            {/* Found item holding details */}
            {item.type === 'found' && (
              <div className="rounded-2xl bg-[#FDF0EC] p-4 flex items-start gap-3">
                <Building2 className="h-5 w-5 text-[#C45B41] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-[#1B2733]">Where the item is now</p>
                  {item.holding === 'submitted' ? (
                    <p className="mt-0.5 text-[#506273] break-words">
                      Submitted at <strong className="text-[#1B2733]">{item.place || '—'}</strong>
                      {item.department ? (
                        <>
                          {' '}
                          · Department: <strong className="text-[#1B2733]">{item.department}</strong>
                        </>
                      ) : null}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[#506273]">With finder</p>
                  )}
                </div>
              </div>
            )}

            {/* Poster contact info */}
            <div className="rounded-2xl bg-[#F4F7FA] p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#1B2733]">Posted by</h3>
              <div className="space-y-1.5 text-sm text-[#354656]">
                <p className="flex items-center gap-2 min-w-0">
                  <User className="h-4 w-4 text-[#4A6B8A] shrink-0" aria-hidden="true" />
                  <span className="truncate font-medium">{item.name || 'Student'}</span>
                </p>
                {item.email && (
                  <p className="flex items-center gap-2 min-w-0">
                    <Mail className="h-4 w-4 text-[#4A6B8A] shrink-0" aria-hidden="true" />
                    <span className="break-all">{item.email}</span>
                  </p>
                )}
                {item.phone && (
                  <p className="flex items-center gap-2 min-w-0">
                    <Phone className="h-4 w-4 text-[#4A6B8A] shrink-0" aria-hidden="true" />
                    <a
                      href={`tel:${item.phone}`}
                      className="text-[#4A6B8A] font-medium hover:underline tabular-nums"
                    >
                      {item.phone}
                    </a>
                  </p>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className="min-h-[44px] px-3 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Email</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setActiveDrawer(activeDrawer === 'notify' ? 'none' : 'notify')}
                aria-expanded={activeDrawer === 'notify'}
                className={`min-h-[44px] px-3 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  activeDrawer === 'notify'
                    ? 'bg-[#C45B41] text-white'
                    : 'bg-[#FDF0EC] text-[#C45B41] hover:bg-[#F9E3DC]'
                }`}
              >
                <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Notify</span>
              </button>

              <button
                type="button"
                onClick={() => onShare(item)}
                className="min-h-[44px] px-3 rounded-2xl bg-[#EBF1F6] hover:bg-[#DCE6F0] text-[#1B2733] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4 shrink-0 text-[#4A6B8A]" aria-hidden="true" />
                <span>Share</span>
              </button>

              <button
                type="button"
                disabled={liking}
                onClick={() => onLike(item)}
                aria-pressed={item.liked}
                className={`min-h-[44px] px-3 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                  item.liked
                    ? 'bg-[#FDF0EC] text-[#C45B41]'
                    : 'bg-[#EEF2F6] text-[#1B2733] hover:bg-[#E2E8EE]'
                }`}
              >
                <Heart
                  className="h-4 w-4 shrink-0"
                  fill={item.liked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {item.liked ? 'Liked' : 'Like'} ({item.likes})
                </span>
              </button>

              {!isReturned && (
                <button
                  type="button"
                  onClick={() => setActiveDrawer(activeDrawer === 'resolve' ? 'none' : 'resolve')}
                  aria-expanded={activeDrawer === 'resolve'}
                  className={`min-h-[44px] px-3 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    activeDrawer === 'resolve'
                      ? 'bg-[#277350] text-white'
                      : 'bg-[#E9F5EF] text-[#277350] hover:bg-[#D8EDE2]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Mark returned</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmReportOpen(true)}
                className="min-h-[44px] px-3 rounded-2xl bg-[#F4F6F9] hover:bg-[#FDF0EC] text-[#506273] hover:text-[#9E3524] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Report post</span>
              </button>
            </div>

            {/* Notify poster inline drawer */}
            {activeDrawer === 'notify' && (
              <form
                onSubmit={handleNotifySubmit}
                className="rounded-2xl bg-[#FFF9F7] border border-[#F0D6CE] p-4 space-y-3"
                noValidate
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1B2733]">Send email alert to poster</h3>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('none')}
                    className="min-h-[36px] px-2 text-xs text-[#506273] hover:text-[#1B2733] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Your name"
                    value={notifyName}
                    onChange={(e) => setNotifyName(e.target.value)}
                    disabled={sendingNotify}
                    className="min-h-[44px] rounded-xl border border-[#D8E2EB] bg-white px-3.5 text-sm text-[#1B2733]"
                  />
                  <input
                    type="email"
                    placeholder="Your email (required)"
                    value={notifyEmail}
                    onChange={(e) => {
                      setNotifyEmail(e.target.value);
                      if (notifyError) setNotifyError('');
                    }}
                    disabled={sendingNotify}
                    className="min-h-[44px] rounded-xl border border-[#D8E2EB] bg-white px-3.5 text-sm text-[#1B2733]"
                  />
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Write where/when you can meet or details about the item..."
                  value={notifyText}
                  onChange={(e) => {
                    setNotifyText(e.target.value);
                    if (notifyError) setNotifyError('');
                  }}
                  disabled={sendingNotify}
                  className="w-full rounded-xl border border-[#D8E2EB] bg-white px-3.5 py-2.5 text-sm text-[#1B2733] resize-y"
                />
                {notifyError && (
                  <p role="alert" className="text-xs font-medium text-[#9E3524]">
                    {notifyError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sendingNotify}
                  className="min-h-[44px] px-5 rounded-xl bg-[#C45B41] hover:bg-[#AA4D36] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {sendingNotify ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{sendingNotify ? 'Sending...' : 'Send notification'}</span>
                </button>
              </form>
            )}

            {/* Resolve with PIN inline drawer */}
            {activeDrawer === 'resolve' && !isReturned && (
              <form
                onSubmit={handleResolveSubmit}
                className="rounded-2xl bg-[#F3FAF6] border border-[#CFE5DA] p-4 space-y-3"
                noValidate
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1B2733] inline-flex items-center gap-1.5">
                    <KeyRound className="h-4 w-4 text-[#277350]" aria-hidden="true" />
                    <span>Mark as returned</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('none')}
                    className="min-h-[36px] px-2 text-xs text-[#506273] hover:text-[#1B2733] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs text-[#506273]">
                  Enter the 4-digit PIN set when filing this report.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="4-digit PIN"
                    value={pinValue}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setPinValue(digitsOnly);
                      if (pinError) setPinError('');
                    }}
                    disabled={resolving}
                    className="min-h-[44px] sm:w-40 rounded-xl border border-[#C6DFD2] bg-white px-3.5 text-sm tracking-[0.2em] text-[#1B2733] tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={resolving}
                    className="min-h-[44px] px-5 rounded-xl bg-[#277350] hover:bg-[#1F5E41] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {resolving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{resolving ? 'Updating...' : 'Confirm returned'}</span>
                  </button>
                </div>
                {pinError && (
                  <p role="alert" className="text-xs font-medium text-[#9E3524]">
                    {pinError}
                  </p>
                )}
              </form>
            )}

            {/* Possible Matches */}
            {matches.length > 0 && (
              <section aria-labelledby="possible-matches-heading" className="pt-2 border-t border-[#E6ECF2]">
                <h3
                  id="possible-matches-heading"
                  className="text-sm font-semibold text-[#1B2733] inline-flex items-center gap-1.5 mb-3"
                >
                  <Sparkles className="h-4 w-4 text-[#C45B41]" aria-hidden="true" />
                  <span>Possible matches</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {matches.map(({ item: match, score }) => (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => onSelectItem(match)}
                      className="group text-left rounded-2xl border border-[#E6ECF2] bg-white p-2 hover:border-[#4A6B8A]/40 transition-colors cursor-pointer flex sm:flex-col gap-3 sm:gap-2"
                    >
                      <ItemMedia
                        src={match.photo}
                        alt={match.title}
                        category={match.category}
                        type={match.type}
                        compact
                        className="h-16 w-20 sm:h-24 sm:w-full rounded-xl shrink-0"
                      />
                      <div className="min-w-0 flex-1 py-0.5">
                        <p className="text-xs font-semibold text-[#1B2733] truncate">{match.title}</p>
                        <p className="text-[11px] text-[#506273] truncate mt-0.5">{match.location}</p>
                        <p className="text-[11px] font-medium text-[#4A6B8A] mt-1 tabular-nums">
                          {match.type === 'lost' ? 'Lost' : 'Found'} · Score {score}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Comments */}
            <section aria-labelledby="comments-heading" className="pt-2 border-t border-[#E6ECF2]">
              <h3
                id="comments-heading"
                className="text-sm font-semibold text-[#1B2733] inline-flex items-center gap-1.5 mb-3"
              >
                <MessageCircle className="h-4 w-4 text-[#4A6B8A]" aria-hidden="true" />
                <span className="tabular-nums">Comments ({item.comments.length})</span>
              </h3>

              {item.comments.length === 0 ? (
                <p className="text-sm text-[#647587] mb-4">
                  No comments yet. Share a helpful clue or ask a quick question.
                </p>
              ) : (
                <ul className="space-y-2.5 mb-4">
                  {item.comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="rounded-2xl bg-[#F4F7FA] px-4 py-3 text-sm"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#1B2733] truncate">
                          {comment.name || 'Student'}
                        </span>
                        <span className="text-[11px] text-[#647587] whitespace-nowrap shrink-0">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[#2A3947] leading-relaxed whitespace-pre-wrap break-words">
                        {comment.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleCommentSubmit} className="space-y-2.5" noValidate>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="Your name"
                  value={commentName}
                  onChange={(e) => {
                    setCommentName(e.target.value);
                    if (commentError) setCommentError('');
                  }}
                  disabled={postingComment}
                  className="w-full min-h-[44px] rounded-2xl border border-[#D8E2EB] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] focus:bg-white"
                />
                <textarea
                  ref={commentInputRef}
                  rows={2}
                  maxLength={500}
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => {
                    setCommentText(e.target.value);
                    if (commentError) setCommentError('');
                  }}
                  disabled={postingComment}
                  className="w-full rounded-2xl border border-[#D8E2EB] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1B2733] focus:bg-white resize-y"
                />
                {commentError && (
                  <p role="alert" className="text-xs font-medium text-[#9E3524]">
                    {commentError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={postingComment}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {postingComment ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{postingComment ? 'Posting...' : 'Post comment'}</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReportOpen}
        title="Report this post?"
        description="This flags the post for campus admin review. Use this only for spam, inappropriate content, or misleading listings."
        confirmLabel="Report post"
        tone="danger"
        busy={reporting}
        onConfirm={handleConfirmReport}
        onCancel={() => setConfirmReportOpen(false)}
      />
    </div>
  );
}
