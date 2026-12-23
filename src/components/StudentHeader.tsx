import { useState } from 'react';
import {
  HandHelping,
  LogOut,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CATEGORIES, LOCATIONS, type FeedFilters, type ItemType } from '../types';
import { Wordmark } from './Wordmark';

interface StudentHeaderProps {
  filters: FeedFilters;
  scrolled: boolean;
  activeNav: 'home' | 'returned';
  onFiltersChange: (patch: Partial<FeedFilters>) => void;
  onResetFilters: () => void;
  onOpenReport: (type: ItemType) => void;
  onNavigate: (tab: 'home' | 'returned') => void;
  onLogout: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StudentHeader({
  filters,
  scrolled,
  activeNav,
  onFiltersChange,
  onResetFilters,
  onOpenReport,
  onNavigate,
  onLogout,
}: StudentHeaderProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount = [
    filters.type !== 'all',
    filters.category !== '',
    filters.date !== '',
    filters.location !== '',
    filters.status !== 'all',
  ].filter(Boolean).length;

  return (
    <>
      {/* Desktop Top Bar */}
      <header className="hidden md:block sticky top-0 z-40 glass-bar border-b">
        <div className="max-w-7xl mx-auto px-6 h-[72px] flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left cursor-pointer whitespace-nowrap shrink-0 rounded-xl py-1"
            aria-label="Go to Lost & Found home"
          >
            <Wordmark size="sm" />
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-[#506273]" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeNav === 'home'
                  ? 'text-[#1B2733] font-semibold underline decoration-[#4A6B8A] decoration-2 underline-offset-8'
                  : 'hover:text-[#1B2733]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('returned')}
              className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeNav === 'returned'
                  ? 'text-[#277350] font-semibold underline decoration-[#277350] decoration-2 underline-offset-8'
                  : 'hover:text-[#1B2733]'
              }`}
            >
              Returned
            </button>
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              className="min-h-[44px] px-1 whitespace-nowrap shrink-0 hover:text-[#4A6B8A] transition-colors cursor-pointer"
            >
              Report Lost
            </button>
            <button
              type="button"
              onClick={() => onOpenReport('found')}
              className="min-h-[44px] px-1 whitespace-nowrap shrink-0 hover:text-[#C45B41] transition-colors cursor-pointer"
            >
              Report Found
            </button>
          </nav>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-4 rounded-2xl bg-[#EEF2F6] hover:bg-[#E1E8EF] text-[#1B2733] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Rounded Blue Hero Header */}
      <div className="max-w-7xl mx-auto md:px-6 md:pt-5">
        <section className="hero-blue relative overflow-hidden text-white px-4 pt-5 pb-6 sm:px-6 sm:pt-7 sm:pb-7 rounded-b-[28px] md:rounded-[28px] shadow-lg">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-1/4 h-44 w-44 rounded-full bg-[#E07A5F]/18"
          />

          <div className="relative z-10 flex items-center justify-between gap-3 md:hidden mb-4">
            <Wordmark tone="light" size="sm" />
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-3.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>

          <div className="relative z-10 md:flex md:items-end md:justify-between md:gap-8">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium text-white/80">
                {getGreeting()}
              </p>
              <h1 className="mt-0.5 text-[24px] sm:text-[30px] font-bold leading-tight tracking-[-0.02em] [text-wrap:balance]">
                {activeNav === 'returned' ? 'Returned items' : 'Find what matters'}
              </h1>
            </div>

            <div className="mt-4 md:mt-0 w-full md:max-w-md relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#506273]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.query}
                onChange={(e) => onFiltersChange({ query: e.target.value })}
                placeholder="Search title, location, or description..."
                aria-label="Search lost and found items"
                className="w-full min-h-[48px] rounded-2xl bg-white pl-11 pr-11 text-sm text-[#1B2733] placeholder:text-[#6B7E8F] shadow-sm border border-transparent focus:border-[#E07A5F]"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => onFiltersChange({ query: '' })}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#506273] hover:text-[#1B2733] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Category chips */}
          <div className="relative z-10 mt-4 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-0.5">
            <button
              type="button"
              onClick={() => onFiltersChange({ category: '' })}
              className={`min-h-[40px] px-4 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filters.category === ''
                  ? 'bg-white text-[#1B2733] shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((category) => {
              const active = filters.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onFiltersChange({ category: active ? '' : category })}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#1B2733] shadow-sm'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* Side-by-side "I Lost" and "I Found" cards (shrink smoothly on scroll via transform/opacity) */}
        <div className="px-4 md:px-0 mt-4">
          <div
            className={`grid grid-cols-2 gap-3 sm:gap-4 origin-top transition-all duration-200 ${
              scrolled ? 'scale-[0.96] opacity-90' : 'scale-100 opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              className="soft-card soft-card-hover min-h-[96px] sm:min-h-[112px] p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer group"
            >
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-[#EBF1F6] text-[#4A6B8A] transition-transform duration-200 group-hover:scale-105">
                <SearchX className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </div>
              <div className="mt-2.5">
                <span className="block text-[15px] sm:text-lg font-semibold text-[#1B2733] leading-tight">
                  I Lost
                </span>
                <span className="block text-[11px] sm:text-xs text-[#506273] mt-0.5 leading-snug">
                  Post a missing item
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenReport('found')}
              className="soft-card soft-card-hover min-h-[96px] sm:min-h-[112px] p-4 sm:p-5 text-left flex flex-col justify-between cursor-pointer group"
            >
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-[#FDF0EC] text-[#C45B41] transition-transform duration-200 group-hover:scale-105">
                <HandHelping className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </div>
              <div className="mt-2.5">
                <span className="block text-[15px] sm:text-lg font-semibold text-[#1B2733] leading-tight">
                  I Found
                </span>
                <span className="block text-[11px] sm:text-xs text-[#506273] mt-0.5 leading-snug">
                  Help return it safely
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Glass Filter Bar */}
      <div
        className={`sticky top-0 md:top-[72px] z-30 mt-4 transition-shadow duration-200 ${
          scrolled ? 'glass-bar border-b shadow-sm' : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-2">
          <div className="flex items-center justify-between gap-2">
            {/* Segmented Type Filter */}
            <div
              className="inline-flex items-center p-1 rounded-2xl bg-[#E7EDF3] shrink-0"
              role="group"
              aria-label="Filter by item type"
            >
              {(['all', 'lost', 'found'] as const).map((typeOption) => {
                const active = filters.type === typeOption;
                const label = typeOption === 'all' ? 'All' : typeOption === 'lost' ? 'Lost' : 'Found';
                const activeStyle =
                  typeOption === 'lost'
                    ? 'bg-[#4A6B8A] text-white shadow-sm'
                    : typeOption === 'found'
                      ? 'bg-[#C45B41] text-white shadow-sm'
                      : 'bg-white text-[#1B2733] shadow-sm';
                return (
                  <button
                    key={typeOption}
                    type="button"
                    onClick={() => onFiltersChange({ type: typeOption })}
                    aria-pressed={active}
                    className={`min-h-[38px] px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active ? activeStyle : 'text-[#506273] hover:text-[#1B2733]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Mobile Filters Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="lg:hidden min-h-[44px] px-3.5 rounded-2xl bg-white border border-[#D8E2EB] text-[#1B2733] text-xs font-medium inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#4A6B8A]" aria-hidden="true" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            {/* Desktop Inline Filter Controls */}
            <div className="hidden lg:flex items-center gap-2 min-w-0">
              <select
                value={filters.category}
                onChange={(e) => onFiltersChange({ category: e.target.value })}
                aria-label="Filter by category"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] cursor-pointer"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={filters.location}
                onChange={(e) => onFiltersChange({ location: e.target.value })}
                aria-label="Filter by location"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] cursor-pointer"
              >
                <option value="">All locations</option>
                {LOCATIONS.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={filters.date}
                onChange={(e) => onFiltersChange({ date: e.target.value })}
                aria-label="Filter by date"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733]"
              />

              <select
                value={filters.status}
                onChange={(e) =>
                  onFiltersChange({ status: e.target.value as FeedFilters['status'] })
                }
                aria-label="Filter by status"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] cursor-pointer"
              >
                <option value="all">Any status</option>
                <option value="open">Open</option>
                <option value="returned">Returned</option>
              </select>

              {(activeFilterCount > 0 || filters.query) && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="min-h-[44px] px-3 rounded-2xl text-xs font-medium text-[#C45B41] hover:bg-[#FDF0EC] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Mobile Expandable Filter Panel */}
          {mobileFiltersOpen && (
            <div className="lg:hidden mt-2.5 pt-2.5 border-t border-[#E2E8EE] grid grid-cols-2 gap-2.5">
              <select
                value={filters.category}
                onChange={(e) => onFiltersChange({ category: e.target.value })}
                aria-label="Filter by category"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] w-full"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={filters.location}
                onChange={(e) => onFiltersChange({ location: e.target.value })}
                aria-label="Filter by location"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] w-full"
              >
                <option value="">All locations</option>
                {LOCATIONS.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={filters.date}
                onChange={(e) => onFiltersChange({ date: e.target.value })}
                aria-label="Filter by date"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] w-full min-w-0"
              />

              <select
                value={filters.status}
                onChange={(e) =>
                  onFiltersChange({ status: e.target.value as FeedFilters['status'] })
                }
                aria-label="Filter by status"
                className="min-h-[44px] rounded-2xl bg-white border border-[#D8E2EB] px-3 text-sm text-[#1B2733] w-full"
              >
                <option value="all">Any status</option>
                <option value="open">Open</option>
                <option value="returned">Returned</option>
              </select>

              {(activeFilterCount > 0 || filters.query) && (
                <button
                  type="button"
                  onClick={() => {
                    onResetFilters();
                    setMobileFiltersOpen(false);
                  }}
                  className="col-span-2 min-h-[44px] rounded-2xl bg-[#FDF0EC] text-[#C45B41] text-sm font-medium cursor-pointer"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
