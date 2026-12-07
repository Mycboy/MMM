import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Pencil, Trash2 } from 'lucide-react';

export default function ProjectMenu({ projectTitle, onRename, onDelete }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = (event) => {
    event.stopPropagation();
    setOpen((prev) => !prev);
  };

  const handleAction = (event, action) => {
    event.stopPropagation();
    setOpen(false);
    action();
  };

  return (
    <div
      className="relative"
      ref={menuRef}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Project options for ${projectTitle}`}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-[#9CA3AF] transition-colors hover:border-[#292E39] hover:bg-[#11141B] hover:text-[#F5F5F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1.5 w-40 rounded-md border border-[#292E39] bg-[#11141B] py-1 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={(event) => handleAction(event, onRename)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-[#F5F5F7] transition-colors hover:bg-[#171B24]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#9CA3AF]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={(event) => handleAction(event, onDelete)}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}
