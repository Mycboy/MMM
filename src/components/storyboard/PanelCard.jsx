import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Combine,
  Image as ImageIcon,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Quote,
  RefreshCw,
  Scissors,
  Trash2,
} from 'lucide-react';
import { compileCharacterVisualPromptSpec } from '../../services/storyboardService';

const STATUS_BADGE = {
  generated: 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]',
  edited: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  regenerated: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
};

const BUBBLE_BADGE = {
  'normal speech': 'border-[#292E39] bg-[#171B24] text-[#F5F5F7]',
  thought: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  shout: 'border-red-500/30 bg-red-500/10 text-red-300',
  whisper: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  'narration box': 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  'sound effect': 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]',
};

export default function PanelCard({
  panel,
  index,
  totalInScene,
  characterBible,
  isRegenerating,
  onMoveUp,
  onMoveDown,
  onEditPanel,
  onEditDialogue,
  onSplitPanel,
  onCombineWithNext,
  onRegeneratePanel,
  onGenerateArtwork,
  onRemovePanel,
}) {
  const [showSource, setShowSource] = useState(false);

  const statusClasses =
    STATUS_BADGE[panel.generationStatus] || STATUS_BADGE.generated;

  const dialogueItems = panel.dialogueItems || [];

  return (
    <article className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      {/* Header & Reorder / Action Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#292E39] pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-2.5 py-0.5 text-xs font-semibold text-[#F5F5F7]">
              Panel #{panel.sequenceNumber}
            </span>
            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${statusClasses}`}
            >
              {panel.generationStatus}
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] font-medium text-[#F5F5F7]">
              <Camera className="h-3 w-3 text-[#8B5CF6]" />
              <span>{panel.shotType}</span>
            </span>
            <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
              {panel.cameraAngle}
            </span>
          </div>
          <h4 className="text-sm font-semibold text-[#F5F5F7]">
            {panel.storyEvent}
          </h4>
        </div>

        {/* Panel Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0 || isRegenerating}
            aria-label={`Move Panel ${panel.sequenceNumber} up`}
            className="rounded border border-[#292E39] bg-[#11141B] p-1.5 text-[#9CA3AF] hover:text-[#F5F5F7] disabled:opacity-35"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index >= totalInScene - 1 || isRegenerating}
            aria-label={`Move Panel ${panel.sequenceNumber} down`}
            className="rounded border border-[#292E39] bg-[#11141B] p-1.5 text-[#9CA3AF] hover:text-[#F5F5F7] disabled:opacity-35"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onEditPanel(panel)}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F7] hover:border-[#3A4150]"
          >
            <Pencil className="h-3 w-3 text-[#9CA3AF]" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onEditDialogue(panel)}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F7] hover:border-[#3A4150]"
          >
            <MessageSquareQuote className="h-3 w-3 text-[#8B5CF6]" />
            <span>Dialogue</span>
          </button>

          <button
            type="button"
            onClick={() => onSplitPanel(panel.panelId)}
            disabled={isRegenerating}
            title="Split this panel into two panels"
            className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
          >
            <Scissors className="h-3 w-3" />
            <span>Split</span>
          </button>

          {index < totalInScene - 1 && (
            <button
              type="button"
              onClick={() => onCombineWithNext(panel.panelId)}
              disabled={isRegenerating}
              title="Combine with the next panel"
              className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <Combine className="h-3 w-3" />
              <span>Combine</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onRegeneratePanel(panel)}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1 rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-2.5 py-1 text-[11px] font-medium text-[#C4B5FD] hover:bg-[#8B5CF6]/20 disabled:opacity-50"
          >
            {isRegenerating ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            <span>{isRegenerating ? 'Regenerating...' : 'Regenerate'}</span>
          </button>

          {onGenerateArtwork && (
            <button
              type="button"
              onClick={() => onGenerateArtwork(panel)}
              disabled={isRegenerating}
              className="inline-flex items-center gap-1 rounded bg-[#8B5CF6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#7C3AED] disabled:opacity-50"
            >
              <ImageIcon className="h-3 w-3" />
              <span>Generate Artwork</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onRemovePanel(panel)}
            disabled={isRegenerating}
            aria-label={`Remove Panel ${panel.sequenceNumber}`}
            className="rounded border border-[#292E39] bg-[#11141B] p-1.5 text-[#9CA3AF] hover:border-red-500/40 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Visual Description */}
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
          Visual Direction
        </p>
        <p className="text-sm leading-relaxed text-[#E5E7EB] whitespace-pre-line">
          {panel.visualDescription}
        </p>
      </div>

      {/* Technical Framing Grid */}
      <dl className="grid grid-cols-1 gap-3 rounded-md border border-[#292E39]/80 bg-[#11141B]/70 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
            Environment
          </dt>
          <dd className="mt-0.5 text-[#F5F5F7]">
            {panel.environmentAndBackground}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
            Composition
          </dt>
          <dd className="mt-0.5 text-[#F5F5F7]">{panel.composition}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
            Lighting &amp; Mood
          </dt>
          <dd className="mt-0.5 text-[#F5F5F7]">
            {panel.lightingAndAtmosphere}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
            Transition to Next
          </dt>
          <dd className="mt-0.5 text-[#F5F5F7]">{panel.transitionToNext}</dd>
        </div>
      </dl>

      {/* Characters Present with Character Bible Consistency */}
      {panel.charactersPresent?.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
            Characters &amp; Consistency
          </p>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {panel.charactersPresent.map((charRef, idx) => {
              const spec = compileCharacterVisualPromptSpec(
                charRef,
                characterBible,
              );

              return (
                <div
                  key={`${charRef.characterId}-${idx}`}
                  className="rounded-md border border-[#292E39] bg-[#11141B] p-3 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-semibold text-[#F5F5F7]">
                      {spec.canonicalName}{' '}
                      <span className="font-normal text-[#9CA3AF]">
                        ({spec.characterId})
                      </span>
                    </span>

                    {!spec.approved && (
                      <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        <span>Profile unapproved</span>
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-[#9CA3AF]">
                    Bible Identity: {spec.permanentVisualSummary}
                  </p>
                  <p className="text-[11px] text-[#9CA3AF]">
                    Outfit: {spec.outfitUsed}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[#E5E7EB]">
                    <span>Action: {spec.sceneAction}</span>
                    <span>•</span>
                    <span>Expression: {spec.sceneExpression}</span>
                    <span>•</span>
                    <span>Pose: {spec.scenePose}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dialogue, Narration, and Sound Effects */}
      {dialogueItems.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
            Dialogue, Narration &amp; SFX
          </p>
          <ul className="space-y-1.5">
            {dialogueItems.map((item, idx) => {
              const bubbleClasses =
                BUBBLE_BADGE[item.bubbleType] || BUBBLE_BADGE['normal speech'];
              const isUnresolved = item.speakerCharacterId === 'unresolved';

              return (
                <li
                  key={item.id || idx}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-[#292E39]/80 bg-[#0D0F14] px-3 py-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-semibold ${
                          isUnresolved ? 'text-amber-300' : 'text-[#C4B5FD]'
                        }`}
                      >
                        {item.speakerName}
                        {isUnresolved ? ' (unresolved)' : ''}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] ${bubbleClasses}`}
                      >
                        {item.bubbleType}
                      </span>
                    </div>
                    <p className="text-[#F5F5F7]">
                      {item.bubbleType === 'sound effect' ||
                      item.bubbleType === 'narration box'
                        ? item.text
                        : `"${item.text}"`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Source story passage */}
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
          <span className="text-[11px] text-[#9CA3AF]/70">
            ({panel.sourceReference})
          </span>
          {showSource ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showSource && (
          <blockquote className="mt-2 rounded-md border border-[#292E39] bg-[#0D0F14] p-3 text-xs leading-relaxed text-[#9CA3AF] whitespace-pre-line">
            {panel.sourcePassage}
          </blockquote>
        )}
      </div>
    </article>
  );
}
