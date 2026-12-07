import { useState, useRef, useEffect } from 'react';
import { Bell, Menu, Plus, Search, X } from 'lucide-react';

export default function Header({
  title,
  searchQuery,
  onSearchChange,
  onOpenModal,
  onOpenMobileMenu,
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationRef = useRef(null);

  useEffect(() => {
    if (!notificationsOpen) return;

    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#292E39] bg-[#0D0F14]/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile menu toggle + Page title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292E39] bg-[#171B24] text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:text-[#F5F5F7] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-[#F5F5F7] sm:text-xl">
            {title}
          </h1>
        </div>

        {/* Right: Search, Notifications, New Project */}
        <div className="flex flex-1 items-center justify-end gap-2.5 sm:gap-3">
          {/* Search field (desktop/tablet inline) */}
          <div className="relative hidden w-full max-w-xs sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search projects..."
              aria-label="Search projects"
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#171B24] pl-9 pr-8 text-sm text-[#F5F5F7] placeholder-[#9CA3AF] transition-colors focus:border-[#8B5CF6] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Notification bell */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292E39] bg-[#171B24] text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:text-[#F5F5F7]"
            >
              <Bell className="h-4 w-4" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-lg border border-[#292E39] bg-[#171B24] p-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-[#292E39] pb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                    Notifications
                  </span>
                  <span className="text-xs text-[#9CA3AF]">Studio UI</span>
                </div>
                <p className="pt-3 text-xs leading-relaxed text-[#9CA3AF]">
                  You&apos;re all caught up. Workspace alerts and render updates will appear here.
                </p>
              </div>
            )}
          </div>

          {/* Primary New Project CTA */}
          <button
            type="button"
            onClick={() => onOpenModal('manga')}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#8B5CF6] px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#7C3AED] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0F14]"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Mobile search row */}
      <div className="border-t border-[#292E39]/70 px-4 py-2.5 sm:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="h-9 w-full rounded-md border border-[#292E39] bg-[#171B24] pl-9 pr-8 text-sm text-[#F5F5F7] placeholder-[#9CA3AF] transition-colors focus:border-[#8B5CF6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
