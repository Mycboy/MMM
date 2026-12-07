import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
  Pencil,
  Quote,
  X,
} from 'lucide-react';

function DialogueCard({ item, onUpdate }) {
  const [showSource, setShowSource] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftSpeaker, setDraftSpeaker] = useState('');
  const [draftDialogue, setDraftDialogue] = useState('');

  const startEditing = () => {
    setDraftSpeaker(item.speaker);
    setDraftDialogue(item.dialogue);
    setIsEditing(true);
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!draftSpeaker.trim() || !draftDialogue.trim()) return;
    onUpdate(item, {
      speaker: draftSpeaker.trim(),
      dialogue: draftDialogue,
    });
    setIsEditing(false);
  };

  return (
    <article className="rounded-lg border border-[#292E39] bg-[#171B24] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#C4B5FD]">
            {item.speaker}
          </span>
          {item.chapterTitle && (
            <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[10px] text-[#9CA3AF]">
              {item.chapterTitle}
            </span>
          )}
          {item.sceneId && item.sceneId !== 'not specified' && (
            <span className="rounded border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2 py-0.5 text-[10px] text-[#C4B5FD]">
              {item.sceneId}
            </span>
          )}
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex items-center gap-1 rounded-md border border-[#292E39] bg-[#11141B] px-2 py-1 text-[11px] font-medium text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]"
          >
            <Pencil className="h-3 w-3" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="space-y-2.5 border-t border-[#292E39] pt-3">
          <div>
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Speaker
            </label>
            <input
              type="text"
              value={draftSpeaker}
              onChange={(e) => setDraftSpeaker(e.target.value)}
              className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Dialogue
            </label>
            <textarea
              rows={2}
              value={draftDialogue}
              onChange={(e) => setDraftDialogue(e.target.value)}
              className="mt-1 w-full rounded border border-[#292E39] bg-[#0D0F14] p-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1 rounded border border-[#292E39] px-2.5 py-1 text-xs text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <X className="h-3 w-3" />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded bg-[#8B5CF6] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#7C3AED]"
            >
              <Check className="h-3 w-3" />
              <span>Apply Edit</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="rounded-md border border-[#292E39]/80 bg-[#0D0F14]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F7]">
            &ldquo;{item.dialogue}&rdquo;
          </p>

          <div>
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
                {item.sourceReference}
              </blockquote>
            )}
          </div>
        </>
      )}
    </article>
  );
}

export default function DialogueList({ dialogues, onUpdateDialogue }) {
  if (!dialogues || dialogues.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#11141B]/60 px-6 py-12 text-center">
        <MessageSquareQuote className="h-6 w-6 text-[#9CA3AF]" />
        <p className="mt-3 text-sm font-medium text-[#F5F5F7]">
          No dialogue lines extracted yet
        </p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Run Story Analysis to extract verbatim dialogue and speaker attributions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {dialogues.map((item, idx) => (
        <DialogueCard
          key={`${item.chapterId}-${item.id || idx}-${idx}`}
          item={item}
          onUpdate={onUpdateDialogue}
        />
      ))}
    </div>
  );
}
