import { useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  CreditCard,
  KeyRound,
  Package,
  Shirt,
  Smartphone,
  Wallet,
  ZoomIn,
} from 'lucide-react';
import type { ItemType } from '../types';

interface ItemMediaProps {
  src: string;
  alt: string;
  category: string;
  type: ItemType;
  className?: string;
  compact?: boolean;
  zoomable?: boolean;
  onZoom?: () => void;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Electronics':
      return Smartphone;
    case 'ID Card':
      return CreditCard;
    case 'Keys':
      return KeyRound;
    case 'Wallet':
      return Wallet;
    case 'Books':
      return BookOpen;
    case 'Clothing':
      return Shirt;
    case 'Bag':
      return Briefcase;
    default:
      return Package;
  }
}

export function ItemMedia({
  src,
  alt,
  category,
  type,
  className = '',
  compact = false,
  zoomable = false,
  onZoom,
}: ItemMediaProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showPlaceholder = !src || failed;
  const Icon = getCategoryIcon(category);

  if (showPlaceholder) {
    const bgClass =
      type === 'lost'
        ? 'bg-gradient-to-br from-[#EBF1F6] via-[#E1EAF2] to-[#D4E2EE] text-[#4A6B8A]'
        : 'bg-gradient-to-br from-[#FDF0EC] via-[#F9E4DD] to-[#F3D5CA] text-[#C45B41]';

    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 select-none ${bgClass} ${className}`}
        role="img"
        aria-label={`${alt} (no photo provided)`}
      >
        <div
          className={`flex items-center justify-center rounded-2xl bg-white/75 shadow-sm ${
            compact ? 'h-10 w-10' : 'h-14 w-14'
          }`}
        >
          <Icon className={compact ? 'h-5 w-5' : 'h-7 w-7'} aria-hidden="true" />
        </div>
        {!compact && (
          <span className="text-xs font-medium tracking-tight opacity-85 px-3 text-center">
            {category} · No photo
          </span>
        )}
      </div>
    );
  }

  if (zoomable && onZoom) {
    return (
      <button
        type="button"
        onClick={onZoom}
        className={`group relative block overflow-hidden bg-[#E9EEF3] cursor-zoom-in ${className}`}
        aria-label={`Zoom photo of ${alt}`}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#1B2733]/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          Zoom
        </span>
      </button>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#E9EEF3] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
