import { useState, useEffect, useRef } from 'react';
import { BookOpenCheck, Check, ScrollText, X } from 'lucide-react';

const FORMAT_OPTIONS = [
  {
    value: 'manga',
    label: 'Manga',
    subtitle: 'Traditional Japanese-style B&W pages',
    icon: BookOpenCheck,
  },
  {
    value: 'manhwa',
    label: 'Manhwa',
    subtitle: 'Cinematic full-color vertical scroll',
    icon: ScrollText,
  },
];

function FormatIllustration({ format, isSelected }) {
  if (format === 'manga') {
    return (
      <div
        className={`grid h-10 w-10 shrink-0 grid-cols-2 grid-rows-2 gap-0.5 rounded border p-1 ${
          isSelected
            ? 'border-[#8B5CF6]/60 bg-[#F5F5F7]'
            : 'border-[#292E39] bg-[#E5E7EB]/85'
        }`}
        aria-hidden="true"
      >
        <div className="col-span-2 rounded-[1px] bg-[#11141B]" />
        <div className="rounded-[1px] bg-[#292E39]" />
        <div className="rounded-[1px] bg-[#11141B]" />
      </div>
    );
  }

  return (
    <div
      className={`flex h-10 w-10 shrink-0 flex-col gap-1 rounded border p-1 ${
        isSelected
          ? 'border-[#8B5CF6]/60 bg-[#1B1936]'
          : 'border-[#292E39] bg-[#121726]'
      }`}
      aria-hidden="true"
    >
      <div className="flex-1 rounded-[1px] bg-gradient-to-r from-[#4C1D95] to-[#0EA5E9]/70" />
      <div className="flex-1 rounded-[1px] bg-gradient-to-r from-[#312E81] to-[#8B5CF6]/70" />
    </div>
  );
}

export default function CreateProjectModal({
  initialFormat = 'manga',
  projectToEdit = null,
  existingProjects = [],
  onClose,
  onCreateProject,
  onUpdateProject,
}) {
  const isEditing = Boolean(projectToEdit);

  const [title, setTitle] = useState(() => projectToEdit?.title || '');
  const [description, setDescription] = useState(
    () => projectToEdit?.description || '',
  );
  const [format, setFormat] = useState(
    () =>
      projectToEdit?.format ||
      (initialFormat?.toLowerCase() === 'manhwa' ? 'manhwa' : 'manga'),
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inputRef = useRef(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleTitleChange = (event) => {
    setTitle(event.target.value);
    if (error) {
      setError('');
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submitLockRef.current) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Project title is required.');
      inputRef.current?.focus();
      return;
    }

    const duplicate = existingProjects.some(
      (item) =>
        item.id !== projectToEdit?.id &&
        item.title.trim().toLowerCase() === trimmedTitle.toLowerCase(),
    );

    if (duplicate) {
      setError('A project with this title already exists.');
      inputRef.current?.focus();
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim(),
        format,
      };

      if (isEditing && onUpdateProject) {
        onUpdateProject(projectToEdit.id, payload);
      } else if (onCreateProject) {
        onCreateProject(payload);
      }

      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save project.');
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Modal panel */}
      <div className="relative z-10 w-full max-w-lg rounded-lg border border-[#292E39] bg-[#171B24] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#292E39] px-5 py-4">
          <div>
            <h2
              id="create-project-title"
              className="text-base font-semibold text-[#F5F5F7]"
            >
              {isEditing ? 'Rename & Edit Project' : 'Create New Project'}
            </h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              {isEditing
                ? 'Update your project title, description, or format.'
                : 'Set up your project details to open a new studio workspace.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#11141B] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-5 p-5">
          {/* Project title */}
          <div className="space-y-1.5">
            <label
              htmlFor="project-title-input"
              className="flex items-center gap-1 text-sm font-medium text-[#F5F5F7]"
            >
              <span>Project Title</span>
              <span className="text-[#8B5CF6]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              ref={inputRef}
              id="project-title-input"
              type="text"
              value={title}
              onChange={handleTitleChange}
              placeholder="e.g., Chronicles of the Ash Blade"
              aria-required="true"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'project-title-error' : undefined}
              className={`h-10 w-full rounded-md border bg-[#0D0F14] px-3 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 transition-colors focus:outline-none ${
                error
                  ? 'border-red-500/80 focus:border-red-500'
                  : 'border-[#292E39] focus:border-[#8B5CF6]'
              }`}
            />
            {error && (
              <p
                id="project-title-error"
                role="alert"
                className="text-xs font-medium text-red-400"
              >
                {error}
              </p>
            )}
          </div>

          {/* Project description (optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="project-description-input"
              className="flex items-center justify-between text-sm font-medium text-[#F5F5F7]"
            >
              <span>Project Description</span>
              <span className="text-xs font-normal text-[#9CA3AF]">Optional</span>
            </label>
            <textarea
              id="project-description-input"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Brief premise, tone, or chapter notes..."
              className="w-full resize-none rounded-md border border-[#292E39] bg-[#0D0F14] px-3 py-2.5 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 transition-colors focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          {/* Format selector */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#F5F5F7]">
              Project Format
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FORMAT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = format === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormat(option.value)}
                    aria-pressed={isSelected}
                    className={`relative flex items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 ring-1 ring-[#8B5CF6]/40'
                        : 'border-[#292E39] bg-[#0D0F14] hover:border-[#3A4150]'
                    }`}
                  >
                    <FormatIllustration
                      format={option.value}
                      isSelected={isSelected}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isSelected ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
                          }`}
                        />
                        <span className="text-sm font-medium text-[#F5F5F7]">
                          {option.label}
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug text-[#9CA3AF]">
                        {option.subtitle}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#8B5CF6] text-white">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#292E39] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#292E39] bg-transparent px-4 py-2 text-sm font-medium text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:bg-[#11141B] hover:text-[#F5F5F7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              {isEditing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
