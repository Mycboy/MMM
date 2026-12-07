import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MapPin,
  Pencil,
  Quote,
  Sparkles,
  X,
} from 'lucide-react';

function LocationCard({ location, onUpdate }) {
  const [showSource, setShowSource] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const startEditing = () => {
    setDraft({
      name: location.name,
      description: location.description,
      environment: location.environment || 'not specified',
      weather: location.weather || 'not specified',
      timeOfDay: location.timeOfDay || 'not specified',
      atmosphereAndMood: location.atmosphereAndMood || 'not specified',
      objectsText: (location.importantObjects || []).join(', '),
    });
    setIsEditing(true);
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!draft.name.trim()) return;

    onUpdate(location, {
      name: draft.name.trim(),
      description: draft.description.trim() || location.description,
      environment: draft.environment.trim() || 'not specified',
      weather: draft.weather.trim() || 'not specified',
      timeOfDay: draft.timeOfDay.trim() || 'not specified',
      atmosphereAndMood: draft.atmosphereAndMood.trim() || 'not specified',
      importantObjects: draft.objectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setIsEditing(false);
    setDraft(null);
  };

  const isMoodExplicit = location.moodBasis === 'explicit';

  return (
    <article className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-semibold text-[#F5F5F7]">
                {location.name}
              </h4>
              {location.chapterTitle && (
                <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                  {location.chapterTitle}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
              {location.description}
            </p>
          </div>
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
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Location Name
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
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
                Weather
              </label>
              <input
                type="text"
                value={draft.weather}
                onChange={(e) => setDraft({ ...draft, weather: e.target.value })}
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Time of Day
              </label>
              <input
                type="text"
                value={draft.timeOfDay}
                onChange={(e) =>
                  setDraft({ ...draft, timeOfDay: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Description
              </label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
                className="mt-1 w-full rounded border border-[#292E39] bg-[#0D0F14] p-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Atmosphere &amp; Mood
              </label>
              <input
                type="text"
                value={draft.atmosphereAndMood}
                onChange={(e) =>
                  setDraft({ ...draft, atmosphereAndMood: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Important Objects (comma-separated)
              </label>
              <input
                type="text"
                value={draft.objectsText}
                onChange={(e) =>
                  setDraft({ ...draft, objectsText: e.target.value })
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
          <dl className="grid grid-cols-2 gap-3 border-t border-[#292E39] pt-3 sm:grid-cols-3">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Environment
              </dt>
              <dd className="mt-0.5 text-xs text-[#F5F5F7]">
                {location.environment}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Weather
              </dt>
              <dd className="mt-0.5 text-xs text-[#F5F5F7]">
                {location.weather}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Time of Day
              </dt>
              <dd className="mt-0.5 text-xs text-[#F5F5F7]">
                {location.timeOfDay}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#292E39]/80 pt-3 text-xs">
            <span className="text-[#9CA3AF]">Atmosphere &amp; Mood:</span>
            <span className="text-[#F5F5F7]">
              {location.atmosphereAndMood}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                isMoodExplicit
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
              }`}
            >
              {!isMoodExplicit && <Sparkles className="h-2.5 w-2.5" />}
              <span>{isMoodExplicit ? 'Fact' : 'AI Interpretation'}</span>
            </span>
          </div>

          {(location.importantObjects?.length > 0 ||
            location.charactersPresent?.length > 0) && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#292E39]/80 pt-3 sm:grid-cols-2 text-xs">
              {location.importantObjects?.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                    Important Objects
                  </p>
                  <p className="mt-1 text-[#F5F5F7]">
                    {location.importantObjects.join(', ')}
                  </p>
                </div>
              )}
              {location.charactersPresent?.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                    Characters Present
                  </p>
                  <p className="mt-1 text-[#F5F5F7]">
                    {location.charactersPresent.join(', ')}
                  </p>
                </div>
              )}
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
                {location.sourcePassage}
              </blockquote>
            )}
          </div>
        </>
      )}
    </article>
  );
}

export default function LocationList({ locations, onUpdateLocation }) {
  if (!locations || locations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#11141B]/60 px-6 py-12 text-center">
        <MapPin className="h-6 w-6 text-[#9CA3AF]" />
        <p className="mt-3 text-sm font-medium text-[#F5F5F7]">
          No locations extracted yet
        </p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Run Story Analysis to extract settings, weather, and mood details.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {locations.map((location, idx) => (
        <LocationCard
          key={`${location.chapterId}-${location.id || location.name}-${idx}`}
          location={location}
          onUpdate={onUpdateLocation}
        />
      ))}
    </div>
  );
}
