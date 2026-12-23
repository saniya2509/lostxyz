import { ChevronRight } from 'lucide-react';
import type { Item } from '../types';
import { ItemMedia } from './ItemMedia';

interface LatestStripProps {
  items: Item[];
  onSelect: (item: Item) => void;
  onViewAll: () => void;
}

export function LatestStrip({ items, onSelect, onViewAll }: LatestStripProps) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="latest-strip-heading" className="mt-6">
      <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
        <h2 id="latest-strip-heading" className="text-base sm:text-lg font-semibold text-[#1B2733]">
          Latest
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="min-h-[44px] px-3 -mr-2 rounded-xl text-sm font-medium text-[#4A6B8A] hover:bg-[#EBF1F6] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>View all</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="group shrink-0 w-[138px] sm:w-[156px] text-left rounded-[20px] focus-visible:outline-offset-2 cursor-pointer"
          >
            <div className="relative h-[96px] sm:h-[108px] w-full rounded-[18px] overflow-hidden shadow-sm">
              <ItemMedia
                src={item.photo}
                alt={item.title}
                category={item.category}
                type={item.type}
                compact
                className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <span
                className={`absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm ${
                  item.status === 'returned'
                    ? 'bg-[#277350]'
                    : item.type === 'lost'
                      ? 'bg-[#4A6B8A]'
                      : 'bg-[#C45B41]'
                }`}
              >
                {item.status === 'returned' ? 'Returned' : item.type === 'lost' ? 'Lost' : 'Found'}
              </span>
            </div>
            <p className="mt-2 px-0.5 text-[13px] font-medium text-[#1B2733] truncate">
              {item.title}
            </p>
            <p className="px-0.5 text-[11px] text-[#506273] truncate">{item.location}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
