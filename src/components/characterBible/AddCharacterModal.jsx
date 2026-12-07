import { useEffect, useRef, useState } from 'react';
import { UserPlus, X } from 'lucide-react';

export default function AddCharacterModal({ onClose, onAddCharacter }) {
  const [canonicalName, setCanonicalName] = useState('');
  const [aliasesText, setAliasesText] = useState('');
  const [roleInStory, setRoleInStory] = useState('');
  const [firstAppearance, setFirstAppearance] = useState('');
  const [error, setError] = useState('');

  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = canonicalName.trim();
    if (!trimmed) {
      setError('Character name is required.');
      inputRef.current?.focus();
      return;
    }

    try {
      onAddCharacter({
        canonicalName: trimmed,
        aliases: aliasesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        roleInStory: roleInStory.trim(),
        firstAppearance: firstAppearance.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to add character.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-character-title"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#292E39] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#8B5CF6]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="add-character-title"
                className="text-base font-semibold text-[#F5F5F7]"
              >
                Add Character
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Create a new manual Character Bible profile.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#11141B] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label
              htmlFor="char-canonical-name"
              className="flex items-center gap-1 text-sm font-medium text-[#F5F5F7]"
            >
              <span>Canonical Name</span>
              <span className="text-[#8B5CF6]">*</span>
            </label>
            <input
              ref={inputRef}
              id="char-canonical-name"
              type="text"
              value={canonicalName}
              onChange={(e) => {
                setCanonicalName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Arin Vance"
              className={`h-10 w-full rounded-md border bg-[#0D0F14] px-3 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:outline-none ${
                error
                  ? 'border-red-500/80 focus:border-red-500'
                  : 'border-[#292E39] focus:border-[#8B5CF6]'
              }`}
            />
            {error && (
              <p role="alert" className="text-xs font-medium text-red-400">
                {error}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="char-aliases"
              className="block text-sm font-medium text-[#F5F5F7]"
            >
              Aliases (comma-separated)
            </label>
            <input
              id="char-aliases"
              type="text"
              value={aliasesText}
              onChange={(e) => setAliasesText(e.target.value)}
              placeholder="e.g., The Ghost, Silver Blade"
              className="h-10 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="char-role"
                className="block text-sm font-medium text-[#F5F5F7]"
              >
                Role
              </label>
              <input
                id="char-role"
                type="text"
                value={roleInStory}
                onChange={(e) => setRoleInStory(e.target.value)}
                placeholder="e.g., Protagonist"
                className="h-10 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="char-first-appearance"
                className="block text-sm font-medium text-[#F5F5F7]"
              >
                First Appearance
              </label>
              <input
                id="char-first-appearance"
                type="text"
                value={firstAppearance}
                onChange={(e) => setFirstAppearance(e.target.value)}
                placeholder="e.g., Chapter 1"
                className="h-10 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#292E39] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#292E39] px-4 py-2 text-sm font-medium text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white hover:bg-[#7C3AED]"
            >
              Add Character
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
