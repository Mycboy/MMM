import { useEffect, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { BUBBLE_TYPES } from '../../services/storyboardService';

export default function DialogueEditor({
  panel,
  characterBible,
  onClose,
  onSave,
}) {
  const [items, setItems] = useState(() =>
    (panel.dialogueItems || []).map((item) => ({ ...item })),
  );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `${panel.panelId}_dlg_${Date.now()}`,
        text: '',
        speakerCharacterId: 'unresolved',
        speakerName: 'Unresolved',
        panelId: panel.panelId,
        sourceReference: panel.sourceReference || panel.sourcePassage || 'Manual',
        bubbleType: 'normal speech',
      },
    ]);
  };

  const handleSpeakerChange = (index, selectedId) => {
    let speakerName = 'Unresolved';
    if (selectedId === 'narrator') {
      speakerName = 'Narrator';
    } else if (selectedId === 'sfx') {
      speakerName = 'SFX';
    } else if (selectedId !== 'unresolved') {
      const found = (characterBible || []).find(
        (c) => c.characterId === selectedId,
      );
      speakerName = found?.canonicalName || 'Unresolved';
    }

    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, speakerCharacterId: selectedId, speakerName }
          : item,
      ),
    );
  };

  const handleFieldChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleaned = items
      .filter((item) => item.text.trim() !== '')
      .map((item) => ({
        ...item,
        text: item.text.trim(),
        panelId: panel.panelId,
      }));

    onSave(panel.panelId, {
      dialogueItems: cleaned,
      dialogue: cleaned
        .filter(
          (d) =>
            d.bubbleType !== 'narration box' && d.bubbleType !== 'sound effect',
        )
        .map((d) => `${d.speakerName}: "${d.text}"`),
      narration: cleaned
        .filter((d) => d.bubbleType === 'narration box')
        .map((d) => d.text),
      soundEffects: cleaned
        .filter((d) => d.bubbleType === 'sound effect')
        .map((d) => d.text),
      generationStatus: 'edited',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialogue-editor-title"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg border border-[#292E39] bg-[#171B24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#292E39] px-5 py-4">
          <div>
            <h2
              id="dialogue-editor-title"
              className="text-base font-semibold text-[#F5F5F7]"
            >
              Edit Dialogue &amp; Bubble Placement — Panel #{panel.sequenceNumber}
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Assign speakers, bubble types, and captions without altering the original uploaded manuscript.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue editor"
            className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#11141B] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          {items.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#292E39] bg-[#11141B]/60 p-6 text-center text-xs text-[#9CA3AF]">
              No dialogue, narration, or SFX items assigned to this panel yet.
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="rounded-md border border-[#292E39] bg-[#11141B] p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={item.speakerCharacterId}
                        onChange={(e) =>
                          handleSpeakerChange(idx, e.target.value)
                        }
                        aria-label="Speaker"
                        className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                      >
                        <option value="unresolved">Unresolved Speaker</option>
                        <option value="narrator">Narrator</option>
                        <option value="sfx">Sound Effect (SFX)</option>
                        {(characterBible || []).map((c) => (
                          <option key={c.characterId} value={c.characterId}>
                            {c.canonicalName}
                          </option>
                        ))}
                      </select>

                      <select
                        value={item.bubbleType}
                        onChange={(e) =>
                          handleFieldChange(idx, 'bubbleType', e.target.value)
                        }
                        aria-label="Bubble type"
                        className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                      >
                        {BUBBLE_TYPES.map((bt) => (
                          <option key={bt} value={bt}>
                            {bt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      aria-label="Remove dialogue item"
                      className="rounded p-1 text-[#9CA3AF] hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={item.text}
                    onChange={(e) =>
                      handleFieldChange(idx, 'text', e.target.value)
                    }
                    placeholder="Exact dialogue, narration, or SFX text..."
                    className="w-full rounded border border-[#292E39] bg-[#0D0F14] p-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                  />

                  <input
                    type="text"
                    value={item.sourceReference || ''}
                    onChange={(e) =>
                      handleFieldChange(idx, 'sourceReference', e.target.value)
                    }
                    placeholder="Original source reference"
                    className="h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-[11px] text-[#9CA3AF] focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50"
          >
            <Plus className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span>Add Dialogue / Bubble</span>
          </button>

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
              <span>Save Dialogue</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
