import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { SHOT_TYPES } from '../../services/storyboardService';

export default function PanelEditor({ panel, onClose, onSave }) {
  const [draft, setDraft] = useState(() => ({
    storyEvent: panel.storyEvent || '',
    visualDescription: panel.visualDescription || '',
    shotType: panel.shotType || 'medium shot',
    cameraAngle: panel.cameraAngle || 'eye-level',
    composition: panel.composition || '',
    environmentAndBackground: panel.environmentAndBackground || '',
    lightingAndAtmosphere: panel.lightingAndAtmosphere || '',
    transitionToNext: panel.transitionToNext || '',
    charactersPresent: (panel.charactersPresent || []).map((c) => ({ ...c })),
  }));
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCharacterChange = (index, field, value) => {
    setDraft((prev) => ({
      ...prev,
      charactersPresent: prev.charactersPresent.map((c, idx) =>
        idx === index ? { ...c, [field]: value } : c,
      ),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!draft.storyEvent.trim() || !draft.visualDescription.trim()) {
      setError('Story event and visual description are required.');
      return;
    }

    onSave(panel.panelId, {
      storyEvent: draft.storyEvent.trim(),
      visualDescription: draft.visualDescription.trim(),
      shotType: draft.shotType,
      cameraAngle: draft.cameraAngle.trim() || 'Not established',
      composition: draft.composition.trim() || 'Not established',
      environmentAndBackground:
        draft.environmentAndBackground.trim() || 'Not established',
      lightingAndAtmosphere:
        draft.lightingAndAtmosphere.trim() || 'Not established',
      transitionToNext: draft.transitionToNext.trim() || 'Not established',
      charactersPresent: draft.charactersPresent,
      characterActions: draft.charactersPresent.map(
        (c) => `${c.canonicalName}: ${c.action}`,
      ),
      facialExpressions: draft.charactersPresent.map(
        (c) => `${c.canonicalName}: ${c.facialExpression}`,
      ),
      bodyPoses: draft.charactersPresent.map(
        (c) => `${c.canonicalName}: ${c.bodyPose}`,
      ),
      generationStatus: 'edited',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="panel-editor-title"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg border border-[#292E39] bg-[#171B24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#292E39] px-5 py-4">
          <div>
            <h2
              id="panel-editor-title"
              className="text-base font-semibold text-[#F5F5F7]"
            >
              Edit Panel #{panel.sequenceNumber}
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Panel ID: {panel.panelId} • Original source text remains unchanged
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel editor"
            className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#11141B] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#F5F5F7]">
              Story Event Depicted
            </label>
            <input
              type="text"
              value={draft.storyEvent}
              onChange={(e) =>
                setDraft({ ...draft, storyEvent: e.target.value })
              }
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#F5F5F7]">
              Visual Description
            </label>
            <textarea
              rows={3}
              value={draft.visualDescription}
              onChange={(e) =>
                setDraft({ ...draft, visualDescription: e.target.value })
              }
              className="w-full resize-y rounded-md border border-[#292E39] bg-[#0D0F14] p-3 text-xs leading-relaxed text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#F5F5F7]">
                Shot Type
              </label>
              <select
                value={draft.shotType}
                onChange={(e) =>
                  setDraft({ ...draft, shotType: e.target.value })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              >
                {SHOT_TYPES.map((shot) => (
                  <option key={shot} value={shot}>
                    {shot}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#F5F5F7]">
                Camera Angle
              </label>
              <input
                type="text"
                value={draft.cameraAngle}
                onChange={(e) =>
                  setDraft({ ...draft, cameraAngle: e.target.value })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#F5F5F7]">
                Composition
              </label>
              <input
                type="text"
                value={draft.composition}
                onChange={(e) =>
                  setDraft({ ...draft, composition: e.target.value })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#F5F5F7]">
                Lighting &amp; Atmosphere
              </label>
              <input
                type="text"
                value={draft.lightingAndAtmosphere}
                onChange={(e) =>
                  setDraft({ ...draft, lightingAndAtmosphere: e.target.value })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-[#F5F5F7]">
                Environment &amp; Background
              </label>
              <input
                type="text"
                value={draft.environmentAndBackground}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    environmentAndBackground: e.target.value,
                  })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-[#F5F5F7]">
                Transition to Next Panel
              </label>
              <input
                type="text"
                value={draft.transitionToNext}
                onChange={(e) =>
                  setDraft({ ...draft, transitionToNext: e.target.value })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>

          {draft.charactersPresent.length > 0 && (
            <div className="space-y-3 border-t border-[#292E39] pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Scene-Specific Character Actions, Expressions &amp; Poses
              </h4>
              {draft.charactersPresent.map((charRef, idx) => (
                <div
                  key={`${charRef.characterId}-${idx}`}
                  className="rounded-md border border-[#292E39] bg-[#11141B] p-3 space-y-2"
                >
                  <p className="text-xs font-semibold text-[#F5F5F7]">
                    {charRef.canonicalName}{' '}
                    <span className="font-normal text-[#9CA3AF]">
                      ({charRef.characterId})
                    </span>
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={charRef.action}
                      onChange={(e) =>
                        handleCharacterChange(idx, 'action', e.target.value)
                      }
                      placeholder="Action"
                      className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={charRef.facialExpression}
                      onChange={(e) =>
                        handleCharacterChange(
                          idx,
                          'facialExpression',
                          e.target.value,
                        )
                      }
                      placeholder="Facial expression"
                      className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={charRef.bodyPose}
                      onChange={(e) =>
                        handleCharacterChange(idx, 'bodyPose', e.target.value)
                      }
                      placeholder="Body pose"
                      className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={charRef.outfitOverride}
                      onChange={(e) =>
                        handleCharacterChange(
                          idx,
                          'outfitOverride',
                          e.target.value,
                        )
                      }
                      placeholder="Outfit ('default' or override)"
                      className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#292E39] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#292E39] px-3.5 py-2 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-4 py-2 text-xs font-medium text-white hover:bg-[#7C3AED]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Panel Edits</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
