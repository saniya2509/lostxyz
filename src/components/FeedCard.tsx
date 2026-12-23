import { ArrowUpRight, Heart, MapPin, MessageCircle, Share2 } from 'lucide-react';
import type { Item } from '../types';
import { formatTimeAgo } from '../lib/utils';
import { ItemMedia } from './ItemMedia';

interface FeedCardProps {
  item: Item;
  liking: boolean;
  onLike: (item: Item) => void;
  onComment: (item: Item) => void;
  onShare: (item: Item) => void;
  onDetails: (item: Item) => void;
}

export function FeedCard({
  item,
  liking,
  onLike,
  onComment,
  onShare,
  onDetails,
}: FeedCardProps) {
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';
  const timeAgo = formatTimeAgo(item.createdAt);

  return (
    <article className="soft-card soft-card-hover overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => onDetails(item)}
        className="relative block w-full text-left cursor-pointer focus-visible:outline-offset-[-3px]"
        aria-label={`View details for ${item.title}`}
      >
        <ItemMedia
          src={item.photo}
          alt={item.title}
          category={item.category}
          type={item.type}
          className="aspect-[4/3] w-full"
        />
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm ${
              isLost ? 'bg-[#4A6B8A]' : 'bg-[#C45B41]'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>
          {isReturned && (
            <span className="rounded-full bg-[#277350] px-3 py-1 text-xs font-semibold text-white shadow-sm">
              Returned
            </span>
          )}
        </div>
      </button>

      <div className="p-4 flex flex-col flex-1">
        <button
          type="button"
          onClick={() => onDetails(item)}
          className="text-left cursor-pointer rounded-lg"
        >
          <h3 className="text-[17px] font-semibold text-[#1B2733] leading-snug line-clamp-2 break-words">
            {item.title}
          </h3>
        </button>

        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#506273] min-w-0">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4A6B8A]" aria-hidden="true" />
          <span className="truncate">{item.location}</span>
          {timeAgo && (
            <>
              <span aria-hidden="true" className="shrink-0">·</span>
              <span className="whitespace-nowrap shrink-0">{timeAgo}</span>
            </>
          )}
        </div>

        <p className="mt-1 text-xs text-[#647587] truncate">
          {item.category}
        </p>

        <div className="mt-auto pt-4">
          <div className="pt-3 border-t border-[#EDF1F5] grid grid-cols-4 gap-1">
            <button
              type="button"
              disabled={liking}
              onClick={() => onLike(item)}
              aria-pressed={item.liked}
              aria-label={item.liked ? `Unlike ${item.title}` : `Like ${item.title}`}
              className={`min-h-[44px] px-1 rounded-2xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                item.liked
                  ? 'bg-[#FDF0EC] text-[#C45B41]'
                  : 'text-[#506273] hover:bg-[#F2F5F8] hover:text-[#1B2733]'
              }`}
            >
              <Heart
                className="h-[16px] w-[16px] sm:h-[17px] sm:w-[17px] shrink-0"
                fill={item.liked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span className="tabular-nums">{item.likes > 0 ? item.likes : 'Like'}</span>
            </button>

            <button
              type="button"
              onClick={() => onComment(item)}
              aria-label={`Comment on ${item.title}`}
              className="min-h-[44px] px-1 rounded-2xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-medium text-[#506273] hover:bg-[#F2F5F8] hover:text-[#1B2733] transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="h-[16px] w-[16px] sm:h-[17px] sm:w-[17px] shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {item.comments.length > 0 ? item.comments.length : 'Reply'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onShare(item)}
              aria-label={`Share ${item.title}`}
              className="min-h-[44px] px-1 rounded-2xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-medium text-[#506273] hover:bg-[#F2F5F8] hover:text-[#1B2733] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="h-[16px] w-[16px] sm:h-[17px] sm:w-[17px] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={() => onDetails(item)}
              aria-label={`Open details for ${item.title}`}
              className="min-h-[44px] px-1 rounded-2xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold text-[#4A6B8A] bg-[#EBF1F6] hover:bg-[#DFEAf2] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Details</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 hidden sm:inline" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
