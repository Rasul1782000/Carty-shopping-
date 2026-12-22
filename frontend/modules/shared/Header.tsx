import React from 'react';
import { ShoppingBag, X } from 'lucide-react';

export type AppView = 'catalog' | 'concierge' | 'metrics' | 'architecture';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
  showSaleBanner: boolean;
  onDismissBanner: () => void;
  onApplyChristmasOffer: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'catalog', label: 'Catalog' },
  { id: 'concierge', label: 'Concierge' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'architecture', label: 'Architecture' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  showSaleBanner,
  onDismissBanner,
  onApplyChristmasOffer,
}) => {
  return (
    <div className="sticky top-0 z-40">
      {/* Slim dismissible Christmas Utsav Sale top banner (<= 38px) */}
      {showSaleBanner && (
        <div className="flex h-9 items-center justify-between gap-4 bg-[#1B4D3E] px-4 text-[#FAF7F2] sm:px-6">
          <div className="mx-auto flex items-center gap-3 overflow-hidden text-xs">
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-[#E5B85B]"
            >
              <path
                d="M8 1L9.8 6.2L15 8L9.8 9.8L8 15L6.2 9.8L1 8L6.2 6.2L8 1Z"
                fill="currentColor"
              />
            </svg>
            <p className="truncate whitespace-nowrap">
              Christmas Utsav Sale · Extra 15% off with <span className="font-mono font-semibold text-[#F6D98B]">XMAS15</span> · Free pan-India delivery above ₹9,999
            </p>
            <button
              type="button"
              onClick={onApplyChristmasOffer}
              className="hidden sm:inline-block underline underline-offset-2 text-[#F6D98B] hover:text-white whitespace-nowrap shrink-0 cursor-pointer font-medium"
            >
              Apply offer
            </button>
          </div>
          <button
            type="button"
            onClick={onDismissBanner}
            aria-label="Dismiss sale banner"
            className="shrink-0 rounded p-1 text-[#FAF7F2]/80 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Clean 3-zone Top Bar Contract */}
      <header className="h-16 border-b border-[#E6DED3] bg-[#FAF7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="font-display text-xl font-semibold tracking-tight text-[#1C1414] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E2D] focus-visible:ring-offset-2 rounded-sm"
          >
            Carty Shopping
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E2D] rounded-sm ${
                    isActive ? 'text-[#1C1414]' : 'text-[#5C524E] hover:text-[#1C1414]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-[-21px] left-0 right-0 h-[2px] bg-[#8B1E2D]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 rounded-md bg-[#8B1E2D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#6E1622] whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E2D] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cart ({cartCount})</span>
          </button>
        </div>
      </header>
    </div>
  );
};
