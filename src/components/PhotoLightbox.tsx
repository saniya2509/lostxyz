import { useEffect } from 'react';
import { X } from 'lucide-react';

interface PhotoLightboxProps {
  src: string | null;
  alt: string;
  onClose: () => void;
}

export function PhotoLightbox({ src, alt, onClose }: PhotoLightboxProps) {
  useEffect(() => {
    if (!src) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#101820]/90 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Zoomed photo of ${alt}`}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed top-4 right-4 min-h-[48px] min-w-[48px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
        aria-label="Close zoomed photo"
      >
        <X className="h-6 w-6" aria-hidden="true" />
      </button>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88svh] max-w-[94vw] rounded-2xl object-contain shadow-2xl"
      />
    </div>
  );
}
