import { AppView } from '../types';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewSession: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'play', label: 'Play' },
  { id: 'rules', label: 'How to Play' },
  { id: 'bank', label: 'Word Bank' },
  { id: 'history', label: 'History' },
];

export function TopBar({ activeView, onNavigate, onNewSession }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DFE2DC] bg-[#F5F6F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('play')}
          className="font-display text-lg font-semibold tracking-tight text-[#181A1B] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
        >
          Gemini Word Challenge
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (item.id === 'play' && activeView === 'summary');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#181A1B]'
                    : 'text-[#5A6165] hover:text-[#181A1B]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#14532D]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewSession}
            className="rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0F3F22]"
          >
            New Session
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-[#DFE2DC]/70 px-4 py-2 text-xs font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeView === item.id || (item.id === 'play' && activeView === 'summary');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                isActive
                  ? 'border-b-2 border-[#14532D] text-[#181A1B]'
                  : 'text-[#5A6165]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
