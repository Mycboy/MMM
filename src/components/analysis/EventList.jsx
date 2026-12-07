import { useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Quote,
  Sparkles,
  X,
} from 'lucide-react';

const IMPORTANCE_STYLES = {
  high: 'border-red-500/30 bg-red-500/10 text-red-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  low: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
};

function EventCard({ eventItem, index, onUpdate }) {
  const [showSource, setShowSource] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const startEditing = () => {
    setDraft({
      description: eventItem.description,
      action: eventItem.action,
      location: eventItem.location || 'not specified',
      emotionalSignificance: eventItem.emotionalSignificance || 'not specified',
      importanceLevel: eventItem.importanceLevel || 'medium',
      charactersText: (eventItem.charactersInvolved || []).join(', '),
    });
    setIsEditing(true);
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!draft.description.trim()) return;

    onUpdate(eventItem, {
      description: draft.description.trim(),
      action: draft.action.trim() || eventItem.action,
      location: draft.location.trim() || 'not specified',
      emotionalSignificance:
        draft.emotionalSignificance.trim() || 'not specified',
      importanceLevel: draft.importanceLevel,
      charactersInvolved: draft.charactersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setIsEditing(false);
    setDraft(null);
  };

  const importanceClasses =
    IMPORTANCE_STYLES[eventItem.importanceLevel] || IMPORTANCE_STYLES.medium;
  const isSigExplicit = eventItem.significanceBasis === 'explicit';

  return (
    <article className="rounded-lg border border-[#292E39] bg-[#171B24] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] font-semibold text-[#F5F5F7]">
              #{index + 1}
            </span>
            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${importanceClasses}`}
            >
              {eventItem.importanceLevel} importance
            </span>
            {eventItem.chapterTitle && (
              <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[10px] text-[#9CA3AF]">
                {eventItem.chapterTitle}
              </span>
            )}
          </div>
          <h4 className="text-sm font-semibold text-[#F5F5F7]">
            {eventItem.description}
          </h4>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex items-center gap-1 rounded-md border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-xs font-medium text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]"
          >
            <Pencil className="h-3 w-3" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {isEditing && draft ? (
        <form onSubmit={handleSave} className="space-y-3 border-t border-[#292E39] pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Event Description
              </label>
              <input
                type="text"
                value={draft.description}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Action
              </label>
              <input
                type="text"
                value={draft.action}
                onChange={(e) => setDraft({ ...draft, action: e.target.value })}
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Location
              </label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) =>
                  setDraft({ ...draft, location: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Characters Involved (comma-separated)
              </label>
              <input
                type="text"
                value={draft.charactersText}
                onChange={(e) =>
                  setDraft({ ...draft, charactersText: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Importance
              </label>
              <select
                value={draft.importanceLevel}
                onChange={(e) =>
                  setDraft({ ...draft, importanceLevel: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Emotional Significance
              </label>
              <input
                type="text"
                value={draft.emotionalSignificance}
                onChange={(e) =>
                  setDraft({ ...draft, emotionalSignificance: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setDraft(null);
              }}
              className="inline-flex items-center gap-1 rounded border border-[#292E39] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7C3AED]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Apply Edit</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 border-t border-[#292E39] pt-3">
            <div>
              <span className="text-[#9CA3AF]">Action: </span>
              <span className="text-[#F5F5F7]">{eventItem.action}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">Location: </span>
              <span className="text-[#F5F5F7]">{eventItem.location}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">Characters: </span>
              <span className="text-[#F5F5F7]">
                {eventItem.charactersInvolved?.length > 0
                  ? eventItem.charactersInvolved.join(', ')
                  : 'not specified'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#9CA3AF]">Emotional Significance:</span>
            <span className="text-[#F5F5F7]">
              {eventItem.emotionalSignificance}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                isSigExplicit
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
              }`}
            >
              {!isSigExplicit && <Sparkles className="h-2.5 w-2.5" />}
              <span>{isSigExplicit ? 'Fact' : 'AI Interpretation'}</span>
            </span>
          </div>

          <div className="border-t border-[#292E39]/80 pt-2.5">
            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <Quote className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>
                {showSource ? 'Hide source reference' : 'Inspect source reference'}
              </span>
              {showSource ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            {showSource && (
              <blockquote className="mt-2 rounded-md border border-[#292E39] bg-[#0D0F14] p-3 text-xs leading-relaxed text-[#9CA3AF] whitespace-pre-line">
                {eventItem.sourceReference}
              </blockquote>
            )}
          </div>
        </>
      )}
    </article>
  );
}

export default function EventList({ events, onUpdateEvent }) {
  if (!events || events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#11141B]/60 px-6 py-12 text-center">
        <Activity className="h-6 w-6 text-[#9CA3AF]" />
        <p className="mt-3 text-sm font-medium text-[#F5F5F7]">
          No chronological events extracted yet
        </p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Run Story Analysis to extract narrative events in chronological order.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {events.map((eventItem, idx) => (
        <EventCard
          key={`${eventItem.chapterId}-${eventItem.id || idx}-${idx}`}
          eventItem={eventItem}
          index={idx}
          onUpdate={onUpdateEvent}
        />
      ))}
    </div>
  );
}
