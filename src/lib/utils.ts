import type { Item, ItemComment, ItemStatus, ItemType, HoldingType, MatchResult } from '../types';

const BT_ID_PATTERN = /^(24|25|26)BT(\d{3,4})$/;

/**
 * Accepts 24BT, 25BT, or 26BT followed by 3 or 4 digits (not all zeros).
 * Ignores spaces and case. Pads 3-digit suffixes to 4 digits so they match
 * the backend's 4-digit BT ID check cleanly.
 */
export function normalizeBtId(raw: string): string | null {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase();
  const match = cleaned.match(BT_ID_PATTERN);
  if (!match) return null;
  const [, year, digits] = match;
  if (/^0+$/.test(digits)) return null;
  return `${year}BT${digits.padStart(4, '0')}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  return trimmed === '' || /^\d{10}$/.test(trimmed);
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function getTodayDateInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function safeHttpUrl(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  try {
    const url = new URL(str);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function normalizeDateField(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function stripLeadingQuote(val: unknown): string {
  const str = String(val ?? '');
  return str.startsWith("'") ? str.slice(1) : str;
}

export function normalizeComment(raw: unknown): ItemComment {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const base: ItemComment = {
    id: String(obj.id ?? ''),
    name: stripLeadingQuote(obj.name).trim(),
    text: stripLeadingQuote(obj.text).trim(),
    createdAt: String(obj.createdAt ?? ''),
  };
  if (obj.studentId !== undefined && obj.studentId !== '') {
    base.studentId = stripLeadingQuote(obj.studentId).trim();
  }
  return base;
}

export function normalizeItem(raw: unknown): Item {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const typeVal = stripLeadingQuote(obj.type).toLowerCase();
  const statusVal = stripLeadingQuote(obj.status).toLowerCase();
  const holdingVal = stripLeadingQuote(obj.holding).toLowerCase();

  const item: Item = {
    id: String(obj.id ?? ''),
    type: (typeVal === 'found' ? 'found' : 'lost') as ItemType,
    title: stripLeadingQuote(obj.title).trim(),
    category: stripLeadingQuote(obj.category).trim() || 'Other',
    description: stripLeadingQuote(obj.description).trim(),
    location: stripLeadingQuote(obj.location).trim() || 'Other',
    date: normalizeDateField(obj.date),
    name: stripLeadingQuote(obj.name).trim(),
    email: stripLeadingQuote(obj.email).trim(),
    phone: stripLeadingQuote(obj.phone).trim(),
    holding: (holdingVal === 'with_me' || holdingVal === 'submitted' ? holdingVal : '') as HoldingType,
    place: stripLeadingQuote(obj.place).trim(),
    department: stripLeadingQuote(obj.department).trim(),
    photo: safeHttpUrl(obj.photo),
    status: (statusVal === 'returned' || statusVal === 'hidden' ? statusVal : 'open') as ItemStatus,
    createdAt: String(obj.createdAt ?? ''),
    likes: Number(obj.likes) || 0,
    liked: Boolean(obj.liked),
    comments: Array.isArray(obj.comments) ? obj.comments.map(normalizeComment) : [],
  };

  if (obj.studentId !== undefined && obj.studentId !== '') {
    item.studentId = stripLeadingQuote(obj.studentId).trim();
  }
  if (obj.flags !== undefined) {
    item.flags = Number(obj.flags) || 0;
  }
  return item;
}

export function formatTimeAgo(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: diffDay > 300 ? 'numeric' : undefined,
  });
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const normalized = normalizeDateField(dateStr);
  const parts = normalized.split('-');
  if (parts.length === 3) {
    const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  return dateStr;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with',
  'my', 'is', 'was', 'and', 'or', 'near', 'from', 'by', 'it',
]);

function tokenizeTitle(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

/**
 * Finds possible matches: opposite type, same category, status open.
 * Same location scores +2; each shared title word scores +1.
 * Returns top 3 matches with score > 0.
 */
export function findPossibleMatches(target: Item, allItems: Item[]): MatchResult[] {
  const targetType: ItemType = target.type === 'lost' ? 'found' : 'lost';
  const targetCategory = target.category.trim().toLowerCase();
  const targetLocation = target.location.trim().toLowerCase();
  const targetWords = tokenizeTitle(target.title);

  const scored: MatchResult[] = [];
  for (const candidate of allItems) {
    if (candidate.id === target.id) continue;
    if (candidate.status !== 'open') continue;
    if (candidate.type !== targetType) continue;
    if (candidate.category.trim().toLowerCase() !== targetCategory) continue;

    let score = 0;
    if (targetLocation && candidate.location.trim().toLowerCase() === targetLocation) {
      score += 2;
    }
    const candidateWords = tokenizeTitle(candidate.title);
    for (const word of targetWords) {
      if (candidateWords.has(word)) {
        score += 1;
      }
    }
    if (score > 0) {
      scored.push({ item: candidate, score });
    }
  }

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
    })
    .slice(0, 3);
}

/**
 * Resizes an image file to fit inside maxSize x maxSize and outputs a JPEG
 * base64 string (without data URL prefix) safely under 1.9M characters.
 */
export async function resizeImageToJpegBase64(
  file: File,
  maxSize = 800
): Promise<{ base64: string; previewUrl: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file is too large (max 15 MB before compression).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode this image. Try a JPG or PNG photo.'));
    image.src = dataUrl;
  });

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  if (!srcWidth || !srcHeight) {
    throw new Error('Selected image has invalid dimensions.');
  }

  const scale = Math.min(1, maxSize / Math.max(srcWidth, srcHeight));
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not process this photo.');
  }

  // Paint a clean white background so transparent PNGs convert smoothly to JPEG.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const qualities = [0.82, 0.72, 0.6, 0.48];
  let chosenUrl = '';
  for (const quality of qualities) {
    const candidate = canvas.toDataURL('image/jpeg', quality);
    const base64 = candidate.slice(candidate.indexOf(',') + 1);
    chosenUrl = candidate;
    if (base64.length <= 1_850_000) {
      return { base64, previewUrl: chosenUrl };
    }
  }

  const finalBase64 = chosenUrl.slice(chosenUrl.indexOf(',') + 1);
  if (finalBase64.length > 1_950_000) {
    throw new Error('Photo is still too large after resizing. Try a simpler image.');
  }
  return { base64: finalBase64, previewUrl: chosenUrl };
}

export function safeMailtoUrl(email: string, subject: string, body: string): string | null {
  if (!isValidEmail(email)) return null;
  const params = new URLSearchParams({ subject, body });
  return `mailto:${encodeURIComponent(email.trim())}?${params.toString().replace(/\+/g, '%20')}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildItemShareUrl(itemId: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#item-${encodeURIComponent(itemId)}`;
}

export async function shareItemLink(item: Item): Promise<'shared' | 'copied' | 'failed'> {
  const url = buildItemShareUrl(item.id);
  const label = item.type === 'lost' ? 'Lost' : 'Found';
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `${label}: ${item.title}`,
        text: `${label} item at ${item.location} — Campus Lost & Found`,
        url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'failed';
      }
      // Fall through to clipboard copy
    }
  }
  const copied = await copyToClipboard(url);
  return copied ? 'copied' : 'failed';
}

export function csvEscapeCell(value: unknown): string {
  let str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function exportAdminCsv(items: Item[]): void {
  const headers = [
    'ID',
    'Type',
    'Status',
    'Title',
    'Category',
    'Description',
    'Location',
    'Date',
    'Holding',
    'Place',
    'Department',
    'Poster Name',
    'Poster Email',
    'Poster Phone',
    'Student ID',
    'Flags',
    'Likes',
    'Comments',
    'Photo URL',
    'Created At',
  ];

  const rows = items.map((item) => [
    item.id,
    item.type,
    item.status,
    item.title,
    item.category,
    item.description,
    item.location,
    item.date,
    item.holding === 'with_me' ? 'With finder' : item.holding === 'submitted' ? 'Submitted' : '',
    item.place,
    item.department,
    item.name,
    item.email,
    item.phone,
    item.studentId ?? '',
    item.flags ?? 0,
    item.likes,
    item.comments.length,
    item.photo,
    item.createdAt,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(csvEscapeCell).join(','))
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `campus-lost-found-${getTodayDateInput()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseHashRoute(): { kind: 'home' } | { kind: 'admin' } | { kind: 'item'; id: string } {
  const raw = window.location.hash.replace(/^#/, '').trim();
  if (!raw) return { kind: 'home' };
  if (raw.toLowerCase() === 'admin') return { kind: 'admin' };
  if (raw.startsWith('item-')) {
    const encoded = raw.slice(5);
    if (!encoded) return { kind: 'home' };
    try {
      return { kind: 'item', id: decodeURIComponent(encoded) };
    } catch {
      return { kind: 'item', id: encoded };
    }
  }
  return { kind: 'home' };
}
