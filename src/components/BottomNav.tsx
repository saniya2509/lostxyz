import { CheckCircle2, Home, Plus } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'home' | 'returned';
  onHome: () => void;
  onReport: () => void;
  onReturned: () => void;
}

export function BottomNav({ activeTab, onHome, onReport, onReturned }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-bar border-t pb-safe"
    >
      <div className="grid grid-cols-3 items-center h-[64px] max-w-lg mx-auto px-2">
        <button
          type="button"
          onClick={onHome}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'home'
              ? 'text-[#4A6B8A] font-semibold'
              : 'text-[#506273] hover:text-[#1B2733] font-medium'
          }`}
          aria-current={activeTab === 'home' ? 'page' : undefined}
        >
          <Home className="h-[22px] w-[22px]" strokeWidth={activeTab === 'home' ? 2.4 : 1.9} aria-hidden="true" />
          <span className="text-[11px] leading-none">Home</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onReport}
            className="min-h-[48px] min-w-[64px] px-4 rounded-2xl bg-[#4A6B8A] hover:bg-[#3B5873] active:scale-[0.97] text-white shadow-md flex items-center justify-center transition-all cursor-pointer"
            aria-label="Report lost or found item"
          >
            <Plus className="h-6 w-6" strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onReturned}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'returned'
              ? 'text-[#277350] font-semibold'
              : 'text-[#506273] hover:text-[#1B2733] font-medium'
          }`}
          aria-current={activeTab === 'returned' ? 'page' : undefined}
        >
          <CheckCircle2
            className="h-[22px] w-[22px]"
            strokeWidth={activeTab === 'returned' ? 2.4 : 1.9}
            aria-hidden="true"
          />
          <span className="text-[11px] leading-none">Returned</span>
        </button>
      </div>
    </nav>
  );
}
