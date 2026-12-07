import {
  LayoutDashboard,
  FolderKanban,
  Users,
  BookOpen,
  LayoutTemplate,
  Settings,
  UserCog,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'characters', label: 'Characters', icon: Users },
  { id: 'library', label: 'Story Library', icon: BookOpen },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function PanelForgeLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#8B5CF6]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="3"
            width="8"
            height="10"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="13"
            y="3"
            width="8"
            height="6"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="3"
            y="15"
            width="8"
            height="6"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="13"
            y="11"
            width="8"
            height="10"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.3"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="text-[15px] font-semibold tracking-tight text-[#F5F5F7]">
          PanelForge
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
          Studio
        </span>
      </div>
    </div>
  );
}

export default function Sidebar({
  activeNav,
  onSelectNav,
  isOpen,
  onClose,
}) {
  const handleSelect = (id) => {
    onSelectNav(id);
    if (onClose) onClose();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#11141B] border-r border-[#292E39]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-[#292E39] px-5">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-md"
        >
          <PanelForgeLogo />
        </button>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#171B24] hover:text-[#F5F5F7] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]/70">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#8B5CF6]/15 text-[#F5F5F7] border border-[#8B5CF6]/30'
                  : 'text-[#9CA3AF] border border-transparent hover:bg-[#171B24] hover:text-[#F5F5F7]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom user profile & account settings */}
      <div className="border-t border-[#292E39] p-3 space-y-1">
        <div className="flex items-center gap-3 rounded-md px-3 py-2.5 bg-[#171B24]/60 border border-[#292E39]/70">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 text-xs font-semibold text-[#F5F5F7]">
            AK
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#F5F5F7]">
              Studio Creator
            </p>
            <p className="truncate text-xs text-[#9CA3AF]">
              creator@panelforge.local
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('account')}
          aria-current={activeNav === 'account' ? 'page' : undefined}
          className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            activeNav === 'account'
              ? 'bg-[#8B5CF6]/15 text-[#F5F5F7] border border-[#8B5CF6]/30'
              : 'text-[#9CA3AF] border border-transparent hover:bg-[#171B24] hover:text-[#F5F5F7]'
          }`}
        >
          <UserCog
            className={`h-4 w-4 shrink-0 ${
              activeNav === 'account' ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
            }`}
          />
          <span>Account settings</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onClose}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
