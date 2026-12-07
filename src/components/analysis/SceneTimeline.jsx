import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Film,
  MapPin,
  Pencil,
  Quote,
  Sparkles,
  X,
} from 'lucide-react';

function SceneCard({ scene, index, onUpdate }) {
  const [showSource, setShowSource] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const startEditing = () => {
    setDraft({
      sceneTitle: scene.sceneTitle,
      location: scene.location || 'not specified',
      time: scene.time || 'not specified',
      environment: scene.environment || 'not specified',
      emotionalTone: scene.emotionalTone || 'not specified',
      charactersText: (scene.charactersPresent || []).join(', '),
      eventsText: (scene.events || []).join('\n'),
    });
    setIsEditing(true);
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!draft.sceneTitle.trim()) return;

    onUpdate(scene, {
      sceneTitle: draft.sceneTitle.trim(),
      location: draft.location.trim() || 'not specified',
      time: draft.time.trim() || 'not specified',
      environment: draft.environment.trim() || 'not specified',
      emotionalTone: draft.emotionalTone.trim() || 'not specified',
      charactersPresent: draft.charactersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      events: draft.eventsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setIsEditing(false);
    setDraft(null);
  };

  const isToneExplicit = scene.toneBasis === 'explicit';

  return (
    <article className="relative rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-0.5 text-[11px] font-semibold text-[#C4B5FD]">
              Scene {index + 1} • {scene.sceneId}
            </span>
            {scene.chapterTitle && (
              <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                {scene.chapterTitle}
              </span>
            )}
            <span className="text-[11px] text-[#9CA3AF]">
              Chars {scene.startPosition}–{scene.endPosition}
            </span>
          </div>
          <h4 className="text-base font-semibold text-[#F5F5F7]">
            {scene.sceneTitle}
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
        <form onSubmit={handleSave} className="space-y-3 border-t border-[#292E39] pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Scene Title
              </label>
              <input
                type="text"
                value={draft.sceneTitle}
                onChange={(e) =>
                  setDraft({ ...draft, sceneTitle: e.target.value })
                }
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
                Time
              </label>
              <input
                type="text"
                value={draft.time}
                onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Environment
              </label>
              <input
                type="text"
                value={draft.environment}
                onChange={(e) =>
                  setDraft({ ...draft, environment: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Emotional Tone
              </label>
              <input
                type="text"
                value={draft.emotionalTone}
                onChange={(e) =>
                  setDraft({ ...draft, emotionalTone: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Characters Present (comma-separated)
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
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Events (one per line)
              </label>
              <textarea
                rows={3}
                value={draft.eventsText}
                onChange={(e) =>
                  setDraft({ ...draft, eventsText: e.target.value })
                }
                className="mt-1 w-full rounded border border-[#292E39] bg-[#0D0F14] p-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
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
          <div className="flex flex-wrap items-center gap-4 border-t border-[#292E39] pt-3 text-xs text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span className="text-[#F5F5F7]">{scene.location}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>{scene.time}</span>
            </span>
            <span>Environment: {scene.environment}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#9CA3AF]">Emotional Tone:</span>
            <span className="text-[#F5F5F7]">{scene.emotionalTone}</span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                isToneExplicit
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
              }`}
            >
              {!isToneExplicit && <Sparkles className="h-2.5 w-2.5" />}
              <span>{isToneExplicit ? 'Fact' : 'AI Interpretation'}</span>
            </span>
          </div>

          {scene.charactersPresent?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[#9CA3AF]">Characters:</span>
              {scene.charactersPresent.map((name, idx) => (
                <span
                  key={idx}
                  className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] text-[#F5F5F7]"
                >
                  {name}
                </span>
              ))}
            </div>
          )}

          {scene.events?.length > 0 && (
            <div className="space-y-1 border-t border-[#292E39]/80 pt-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Key Beats in Scene
              </p>
              <ul className="space-y-1 text-xs text-[#E5E7EB]">
                {scene.events.map((ev, idx) => (
                  <li key={idx}>• {ev}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-[#292E39]/80 pt-3">
            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <Quote className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>
                {showSource ? 'Hide source passage' : 'Inspect source passage'}
              </span>
              {showSource ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            {showSource && (
              <blockquote className="mt-2 rounded-md border border-[#292E39] bg-[#0D0F14] p-3 text-xs leading-relaxed text-[#9CA3AF] whitespace-pre-line">
                {scene.sourcePassage}
              </blockquote>
            )}
          </div>
        </>
      )}
    </article>
  );
}

export default function SceneTimeline({ scenes, onUpdateScene }) {
  if (!scenes || scenes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#11141B]/60 px-6 py-12 text-center">
        <Film className="h-6 w-6 text-[#9CA3AF]" />
        <p className="mt-3 text-sm font-medium text-[#F5F5F7]">
          No visual scenes detected yet
        </p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Run Story Analysis to segment chapters into chronological visual scenes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {scenes.map((scene, idx) => (
        <SceneCard
          key={`${scene.chapterId}-${scene.sceneId}-${idx}`}
          scene={scene}
          index={idx}
          onUpdate={onUpdateScene}
        />
      ))}
    </div>
  );
}
