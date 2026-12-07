import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDeleteModal({
  project,
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Modal panel */}
      <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#292E39] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500/30 bg-red-500/10 text-red-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2
              id="confirm-delete-title"
              className="text-base font-semibold text-[#F5F5F7]"
            >
              Delete Project
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#11141B] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-5">
          <p className="text-sm leading-relaxed text-[#F5F5F7]">
            Are you sure you want to delete{' '}
            <span className="font-semibold">&ldquo;{project.title}&rdquo;</span>?
          </p>
          <p className="text-xs leading-relaxed text-[#9CA3AF]">
            This action will permanently remove the project and its metadata from your browser&apos;s local storage.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#292E39] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#292E39] bg-transparent px-4 py-2 text-sm font-medium text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:bg-[#11141B] hover:text-[#F5F5F7]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(project.id)}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            Delete Project
          </button>
        </div>
      </div>
    </div>
  );
}
