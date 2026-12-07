import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookText,
  CheckCircle2,
  Code2,
  Image,
  Plus,
  RotateCcw,
  Save,
  Shirt,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import {
  APPROVAL_STATUSES,
  NOT_ESTABLISHED,
  buildCharacterConsistencyData,
  getCharacterCompletion,
  hasPendingConflicts,
  isEstablishedValue,
} from '../../services/characterBibleService';
import ReferenceImagesPanel from './ReferenceImagesPanel';

const PROFILE_SECTIONS = [
  { id: 'identity', label: 'Basic Identity', icon: User },
  { id: 'physical', label: 'Physical Appearance', icon: UserCheck },
  { id: 'clothing', label: 'Clothing & Accessories', icon: Shirt },
  { id: 'personality', label: 'Personality & Behaviour', icon: Sparkles },
  { id: 'story', label: 'Story Information', icon: BookText },
  { id: 'references', label: 'Reference Images', icon: Image },
  { id: 'consistency', label: 'Consistency Data', icon: Code2 },
];

const APPROVAL_STYLES = {
  [APPROVAL_STATUSES.APPROVED]: {
    label: 'Approved',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  [APPROVAL_STATUSES.NEEDS_REVIEW]: {
    label: 'Needs Review',
    classes: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  [APPROVAL_STATUSES.DRAFT]: {
    label: 'Draft',
    classes: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  },
};

function formatDisplayForEdit(val) {
  if (Array.isArray(val)) {
    return val.join(', ');
  }
  if (!val || val === NOT_ESTABLISHED) {
    return '';
  }
  return val;
}

function formatAiPreview(val) {
  if (Array.isArray(val)) {
    if (val.length === 0) return NOT_ESTABLISHED;
    if (typeof val[0] === 'object') {
      return val.map((r) => `${r.characterName}: ${r.relationship}`).join('; ');
    }
    return val.join(', ');
  }
  return isEstablishedValue(val) ? val : NOT_ESTABLISHED;
}

function TrackedField({
  label,
  fieldKey,
  fieldMeta,
  draftValue,
  onChange,
  onResolveConflict,
  onResetToAi,
  multiline = false,
  hint,
  required = false,
}) {
  const source = fieldMeta?.source || 'manual';
  const aiExtracted = fieldMeta?.aiExtractedValue;
  const conflict = fieldMeta?.pendingConflict;
  const hasAiBaseline = isEstablishedValue(aiExtracted);

  return (
    <div className="space-y-1.5 rounded-md border border-[#292E39]/80 bg-[#11141B]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`field-${fieldKey}`}
          className="text-xs font-medium text-[#F5F5F7]"
        >
          {label}
          {required && <span className="ml-1 text-[#8B5CF6]">*</span>}
        </label>

        <div className="flex items-center gap-1.5">
          <span
            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
              source === 'ai'
                ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
            }`}
          >
            {source === 'ai' ? 'Story Analysis' : 'Manual Edit'}
          </span>

          {fieldMeta?.manuallyEdited && hasAiBaseline && (
            <button
              type="button"
              onClick={() => onResetToAi(fieldKey)}
              title={`Reset to AI-extracted value: ${formatAiPreview(aiExtracted)}`}
              className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#171B24] px-1.5 py-0.5 text-[10px] text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Reset to AI</span>
            </button>
          )}
        </div>
      </div>

      {multiline ? (
        <textarea
          id={`field-${fieldKey}`}
          rows={3}
          value={draftValue}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          placeholder={NOT_ESTABLISHED}
          className="w-full resize-y rounded-md border border-[#292E39] bg-[#0D0F14] px-3 py-2 text-xs leading-relaxed text-[#F5F5F7] placeholder-[#9CA3AF]/50 focus:border-[#8B5CF6] focus:outline-none"
        />
      ) : (
        <input
          id={`field-${fieldKey}`}
          type="text"
          value={draftValue}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          placeholder={NOT_ESTABLISHED}
          className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] placeholder-[#9CA3AF]/50 focus:border-[#8B5CF6] focus:outline-none"
        />
      )}

      {hint && <p className="text-[11px] text-[#9CA3AF]/80">{hint}</p>}

      {fieldMeta?.manuallyEdited && hasAiBaseline && (
        <p className="text-[11px] text-[#9CA3AF]">
          Original AI value:{' '}
          <span className="text-[#E5E7EB]">{formatAiPreview(aiExtracted)}</span>
        </p>
      )}

      {conflict && (
        <div className="mt-2 rounded border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-2">
          <div className="flex items-start gap-2 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <div>
              <p className="font-medium">New Story Analysis Conflict</p>
              <p className="mt-0.5 text-[11px] text-amber-100/90">
                Reanalysis extracted:{' '}
                <span className="font-semibold">
                  {formatAiPreview(conflict.aiValue)}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onResolveConflict(fieldKey, 'keep')}
              className="rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F7] hover:border-[#3A4150]"
            >
              Keep My Value
            </button>
            <button
              type="button"
              onClick={() => onResolveConflict(fieldKey, 'accept_ai')}
              className="rounded bg-[#8B5CF6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#7C3AED]"
            >
              Accept AI Value
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function buildInitialDraft(character) {
  const fields = character.fields;
  return {
    canonicalName: formatDisplayForEdit(fields.canonicalName.value),
    aliases: formatDisplayForEdit(fields.aliases.value),
    gender: formatDisplayForEdit(fields.gender.value),
    age: formatDisplayForEdit(fields.age.value),
    roleInStory: formatDisplayForEdit(fields.roleInStory.value),
    firstAppearance: formatDisplayForEdit(fields.firstAppearance.value),
    relationships: fields.relationships.value || [],

    faceShape: formatDisplayForEdit(fields.faceShape.value),
    skinTone: formatDisplayForEdit(fields.skinTone.value),
    eyeShapeAndColor: formatDisplayForEdit(fields.eyeShapeAndColor.value),
    hairColor: formatDisplayForEdit(fields.hairColor.value),
    hairLengthAndStyle: formatDisplayForEdit(fields.hairLengthAndStyle.value),
    bodyTypeAndHeight: formatDisplayForEdit(fields.bodyTypeAndHeight.value),
    distinctiveFeatures: formatDisplayForEdit(fields.distinctiveFeatures.value),
    scarsMarksAccessories: formatDisplayForEdit(
      fields.scarsMarksAccessories.value,
    ),

    defaultOutfit: formatDisplayForEdit(fields.defaultOutfit.value),
    upperBodyClothing: formatDisplayForEdit(fields.upperBodyClothing.value),
    lowerBodyClothing: formatDisplayForEdit(fields.lowerBodyClothing.value),
    footwear: formatDisplayForEdit(fields.footwear.value),
    accessories: formatDisplayForEdit(fields.accessories.value),
    alternativeOutfits: formatDisplayForEdit(fields.alternativeOutfits.value),

    personalityTraits: formatDisplayForEdit(fields.personalityTraits.value),
    behaviourPatterns: formatDisplayForEdit(fields.behaviourPatterns.value),
    strengths: formatDisplayForEdit(fields.strengths.value),
    weaknesses: formatDisplayForEdit(fields.weaknesses.value),
    abilitiesAndPowers: formatDisplayForEdit(fields.abilitiesAndPowers.value),
    motivations: formatDisplayForEdit(fields.motivations.value),

    background: formatDisplayForEdit(fields.background.value),
    importantEvents: (fields.importantEvents.value || []).join('\n'),
    characterDevelopment: formatDisplayForEdit(
      fields.characterDevelopment.value,
    ),
    importantDialogue: (fields.importantDialogue.value || []).join('\n'),
  };
}

const COMMA_ARRAY_KEYS = new Set([
  'aliases',
  'distinctiveFeatures',
  'scarsMarksAccessories',
  'accessories',
  'alternativeOutfits',
  'personalityTraits',
  'behaviourPatterns',
  'strengths',
  'weaknesses',
  'abilitiesAndPowers',
  'motivations',
]);

const LINE_ARRAY_KEYS = new Set(['importantEvents', 'importantDialogue']);

export default function CharacterProfileEditor({
  projectId,
  storyId = null,
  format = 'Manga',
  character,
  initialSection = 'identity',
  onBack,
  onSaveProfile,
  onResolveConflict,
  onResetToAi,
  onSetApproval,
  onDeleteCharacter,
  onAddImageMeta,
  onUpdateImageMeta,
  onRemoveImage,
  onRecordDesignVersions,
  onApproveDesignVersion,
  onRejectDesignVersion,
  onSetPrimaryApprovedReference,
}) {
  const [activeSection, setActiveSection] = useState(
    () => initialSection || 'identity',
  );
  const [draft, setDraft] = useState(() => buildInitialDraft(character));
  const [isDirty, setIsDirty] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const [newRelName, setNewRelName] = useState('');
  const [newRelType, setNewRelType] = useState('');

  const completion = getCharacterCompletion(character);
  const approvalInfo =
    APPROVAL_STYLES[character.approvalStatus] ||
    APPROVAL_STYLES[APPROVAL_STATUSES.DRAFT];
  const hasConflict = hasPendingConflicts(character);
  const consistencyPayload = useMemo(
    () => buildCharacterConsistencyData(character),
    [character],
  );

  const handleFieldChange = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setSaveError('');
    setSaveNotice('');
  };

  const handleAddRelationship = () => {
    const name = newRelName.trim();
    const rel = newRelType.trim();
    if (!name || !rel) return;

    setDraft((prev) => ({
      ...prev,
      relationships: [
        ...prev.relationships,
        { characterName: name, relationship: rel },
      ],
    }));
    setNewRelName('');
    setNewRelType('');
    setIsDirty(true);
    setSaveNotice('');
  };

  const handleRemoveRelationship = (index) => {
    setDraft((prev) => ({
      ...prev,
      relationships: prev.relationships.filter((_, idx) => idx !== index),
    }));
    setIsDirty(true);
    setSaveNotice('');
  };

  const handleSave = (event) => {
    event?.preventDefault();
    setSaveError('');
    setSaveNotice('');

    if (!draft.canonicalName.trim()) {
      setSaveError('Canonical name is required.');
      setActiveSection('identity');
      return;
    }

    const payload = {};
    for (const [key, val] of Object.entries(draft)) {
      if (key === 'relationships') {
        payload.relationships = val;
      } else if (COMMA_ARRAY_KEYS.has(key)) {
        payload[key] = String(val)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (LINE_ARRAY_KEYS.has(key)) {
        payload[key] = String(val)
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      } else {
        payload[key] = val;
      }
    }

    try {
      onSaveProfile(character.id, payload);
      setIsDirty(false);
      setSaveNotice('Character profile saved.');
    } catch (err) {
      setSaveError(err?.message || 'Failed to save character profile.');
    }
  };

  const handleResolveAndSyncDraft = (fieldKey, resolution) => {
    const updated = onResolveConflict(character.id, fieldKey, resolution);
    if (updated) {
      setDraft(buildInitialDraft(updated));
      setIsDirty(false);
    }
  };

  const handleResetAndSyncDraft = (fieldKey) => {
    const updated = onResetToAi(character.id, fieldKey);
    if (updated) {
      setDraft(buildInitialDraft(updated));
      setIsDirty(false);
    }
  };

  const isApproved = character.approvalStatus === APPROVAL_STATUSES.APPROVED;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292E39] bg-[#171B24] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#3A4150]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#9CA3AF]" />
            <span>All Characters</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-[#F5F5F7]">
                {character.canonicalName}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${approvalInfo.classes}`}
              >
                {isApproved && <CheckCircle2 className="h-3 w-3" />}
                <span>{approvalInfo.label}</span>
              </span>
              {isDirty && (
                <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                  Unsaved changes
                </span>
              )}
            </div>
            <p className="text-xs text-[#9CA3AF]">
              Profile completion: {completion.label} ({completion.percent}%)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('references')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:bg-[#8B5CF6]/25"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span>Generate Character Design</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onSetApproval(
                character.id,
                isApproved
                  ? APPROVAL_STATUSES.DRAFT
                  : APPROVAL_STATUSES.APPROVED,
              )
            }
            disabled={hasConflict && !isApproved}
            title={
              hasConflict && !isApproved
                ? 'Resolve pending conflicts before approving'
                : undefined
            }
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isApproved
                ? 'border-[#292E39] bg-[#11141B] text-[#F5F5F7] hover:border-[#3A4150]'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isApproved ? 'Unapprove Profile' : 'Approve Profile'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Profile</span>
          </button>

          <button
            type="button"
            onClick={() => onDeleteCharacter(character)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-red-400 hover:border-red-500/40 hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Notices & Errors */}
      {hasConflict && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            New story analysis detected differences with manually edited or previously approved fields. Review the highlighted conflicts below before re-approving.
          </span>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300"
        >
          {saveError}
        </div>
      )}

      {saveNotice && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {saveNotice}
        </div>
      )}

      {/* Section Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#292E39] pb-3">
        {PROFILE_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F5F5F7]'
                  : 'border-transparent bg-[#171B24] text-[#9CA3AF] hover:border-[#292E39] hover:text-[#F5F5F7]'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${
                  isActive ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
                }`}
              />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* Section Body */}
      <div className="rounded-lg border border-[#292E39] bg-[#171B24] p-5">
        {activeSection === 'identity' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TrackedField
                label="Canonical Name"
                fieldKey="canonicalName"
                fieldMeta={character.fields.canonicalName}
                draftValue={draft.canonicalName}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                required
              />
              <TrackedField
                label="Aliases"
                fieldKey="aliases"
                fieldMeta={character.fields.aliases}
                draftValue={draft.aliases}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                hint="Comma-separated aliases or titles"
              />
              <TrackedField
                label="Gender (only if established)"
                fieldKey="gender"
                fieldMeta={character.fields.gender}
                draftValue={draft.gender}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
              />
              <TrackedField
                label="Age / Age Range (only if established)"
                fieldKey="age"
                fieldMeta={character.fields.age}
                draftValue={draft.age}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
              />
              <TrackedField
                label="Character Role"
                fieldKey="roleInStory"
                fieldMeta={character.fields.roleInStory}
                draftValue={draft.roleInStory}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
              />
              <TrackedField
                label="First Appearance"
                fieldKey="firstAppearance"
                fieldMeta={character.fields.firstAppearance}
                draftValue={draft.firstAppearance}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
              />
            </div>

            {/* Relationships */}
            <div className="space-y-3 rounded-md border border-[#292E39]/80 bg-[#11141B]/70 p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                  Relationships with Other Characters
                </h4>
                <span className="text-[11px] text-[#9CA3AF]">
                  {draft.relationships.length} listed
                </span>
              </div>

              {draft.relationships.length > 0 ? (
                <ul className="space-y-1.5">
                  {draft.relationships.map((rel, idx) => (
                    <li
                      key={`${rel.characterName}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded border border-[#292E39] bg-[#0D0F14] px-3 py-1.5 text-xs"
                    >
                      <span>
                        <strong className="text-[#F5F5F7]">
                          {rel.characterName}
                        </strong>
                        <span className="text-[#9CA3AF]"> — {rel.relationship}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRelationship(idx)}
                        aria-label={`Remove relationship with ${rel.characterName}`}
                        className="text-[#9CA3AF] hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs italic text-[#9CA3AF]/70">
                  {NOT_ESTABLISHED}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newRelName}
                  onChange={(e) => setNewRelName(e.target.value)}
                  placeholder="Character name"
                  className="h-8 flex-1 min-w-[140px] rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                />
                <input
                  type="text"
                  value={newRelType}
                  onChange={(e) => setNewRelType(e.target.value)}
                  placeholder="Relationship (e.g., Sister, Rival)"
                  className="h-8 flex-1 min-w-[160px] rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddRelationship}
                  className="inline-flex h-8 items-center gap-1 rounded border border-[#292E39] bg-[#171B24] px-3 text-xs font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50"
                >
                  <Plus className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'physical' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TrackedField
              label="Face Shape"
              fieldKey="faceShape"
              fieldMeta={character.fields.faceShape}
              draftValue={draft.faceShape}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Skin Tone (only if established)"
              fieldKey="skinTone"
              fieldMeta={character.fields.skinTone}
              draftValue={draft.skinTone}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Eye Shape & Colour"
              fieldKey="eyeShapeAndColor"
              fieldMeta={character.fields.eyeShapeAndColor}
              draftValue={draft.eyeShapeAndColor}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Hair Colour"
              fieldKey="hairColor"
              fieldMeta={character.fields.hairColor}
              draftValue={draft.hairColor}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Hair Length & Hairstyle"
              fieldKey="hairLengthAndStyle"
              fieldMeta={character.fields.hairLengthAndStyle}
              draftValue={draft.hairLengthAndStyle}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Body Type & Height (only if established)"
              fieldKey="bodyTypeAndHeight"
              fieldMeta={character.fields.bodyTypeAndHeight}
              draftValue={draft.bodyTypeAndHeight}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Distinctive Physical Features"
              fieldKey="distinctiveFeatures"
              fieldMeta={character.fields.distinctiveFeatures}
              draftValue={draft.distinctiveFeatures}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated permanent physical features (no scene-specific poses or lighting)"
            />
            <TrackedField
              label="Scars, Marks & Physical Accessories"
              fieldKey="scarsMarksAccessories"
              fieldMeta={character.fields.scarsMarksAccessories}
              draftValue={draft.scarsMarksAccessories}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated (e.g., scar over left brow, birthmark)"
            />
          </div>
        )}

        {activeSection === 'clothing' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <TrackedField
                label="Default Outfit"
                fieldKey="defaultOutfit"
                fieldMeta={character.fields.defaultOutfit}
                draftValue={draft.defaultOutfit}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                multiline
              />
            </div>
            <TrackedField
              label="Upper-Body Clothing"
              fieldKey="upperBodyClothing"
              fieldMeta={character.fields.upperBodyClothing}
              draftValue={draft.upperBodyClothing}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Lower-Body Clothing"
              fieldKey="lowerBodyClothing"
              fieldMeta={character.fields.lowerBodyClothing}
              draftValue={draft.lowerBodyClothing}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Footwear"
              fieldKey="footwear"
              fieldMeta={character.fields.footwear}
              draftValue={draft.footwear}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
            />
            <TrackedField
              label="Accessories"
              fieldKey="accessories"
              fieldMeta={character.fields.accessories}
              draftValue={draft.accessories}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
            <div className="md:col-span-2">
              <TrackedField
                label="Alternative Outfits"
                fieldKey="alternativeOutfits"
                fieldMeta={character.fields.alternativeOutfits}
                draftValue={draft.alternativeOutfits}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                hint="Comma-separated"
              />
            </div>
          </div>
        )}

        {activeSection === 'personality' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TrackedField
              label="Personality Traits"
              fieldKey="personalityTraits"
              fieldMeta={character.fields.personalityTraits}
              draftValue={draft.personalityTraits}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
            <TrackedField
              label="Behaviour Patterns"
              fieldKey="behaviourPatterns"
              fieldMeta={character.fields.behaviourPatterns}
              draftValue={draft.behaviourPatterns}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
            <TrackedField
              label="Strengths"
              fieldKey="strengths"
              fieldMeta={character.fields.strengths}
              draftValue={draft.strengths}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
            <TrackedField
              label="Weaknesses"
              fieldKey="weaknesses"
              fieldMeta={character.fields.weaknesses}
              draftValue={draft.weaknesses}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
            <TrackedField
              label="Abilities & Powers"
              fieldKey="abilitiesAndPowers"
              fieldMeta={character.fields.abilitiesAndPowers}
              draftValue={draft.abilitiesAndPowers}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
            <TrackedField
              label="Character Motivations"
              fieldKey="motivations"
              fieldMeta={character.fields.motivations}
              draftValue={draft.motivations}
              onChange={handleFieldChange}
              onResolveConflict={handleResolveAndSyncDraft}
              onResetToAi={handleResetAndSyncDraft}
              hint="Comma-separated"
            />
          </div>
        )}

        {activeSection === 'story' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TrackedField
                label="Background"
                fieldKey="background"
                fieldMeta={character.fields.background}
                draftValue={draft.background}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                multiline
              />
              <TrackedField
                label="Character Development"
                fieldKey="characterDevelopment"
                fieldMeta={character.fields.characterDevelopment}
                draftValue={draft.characterDevelopment}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                multiline
              />
              <TrackedField
                label="Important Events"
                fieldKey="importantEvents"
                fieldMeta={character.fields.importantEvents}
                draftValue={draft.importantEvents}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                multiline
                hint="One event per line"
              />
              <TrackedField
                label="Important Dialogue"
                fieldKey="importantDialogue"
                fieldMeta={character.fields.importantDialogue}
                draftValue={draft.importantDialogue}
                onChange={handleFieldChange}
                onResolveConflict={handleResolveAndSyncDraft}
                onResetToAi={handleResetAndSyncDraft}
                multiline
                hint="One quote per line"
              />
            </div>

            {/* Appearances & Source Passages */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-md border border-[#292E39]/80 bg-[#11141B]/70 p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                  Chapters &amp; Scenes Appearing
                </h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-[#9CA3AF]">Chapters: </span>
                    <span className="text-[#F5F5F7]">
                      {character.appearances?.chapters?.length > 0
                        ? character.appearances.chapters.join(', ')
                        : NOT_ESTABLISHED}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF]">Scenes: </span>
                    {character.appearances?.scenes?.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#E5E7EB]">
                        {character.appearances.scenes.map((sc, idx) => (
                          <li key={idx}>• {sc}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-[#9CA3AF]">{NOT_ESTABLISHED}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-[#292E39]/80 bg-[#11141B]/70 p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                  Source Passages
                </h4>
                {character.sourcePassages?.length > 0 ? (
                  <div className="max-h-40 space-y-2 overflow-y-auto">
                    {character.sourcePassages.map((passage, idx) => (
                      <blockquote
                        key={idx}
                        className="rounded border border-[#292E39] bg-[#0D0F14] p-2.5 text-xs leading-relaxed text-[#9CA3AF]"
                      >
                        {passage}
                      </blockquote>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs italic text-[#9CA3AF]/70">
                    No story passages linked yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'references' && (
          <ReferenceImagesPanel
            projectId={projectId}
            storyId={storyId}
            format={format}
            character={character}
            onAddImageMeta={(meta) => onAddImageMeta(character.id, meta)}
            onUpdateImageMeta={(imageId, updates) =>
              onUpdateImageMeta(character.id, imageId, updates)
            }
            onRemoveImage={(imageId) => onRemoveImage(character.id, imageId)}
            onVersionsRecorded={(versions) =>
              onRecordDesignVersions?.(character.id, versions)
            }
            onApproveDesignVersion={(versionId, options) =>
              onApproveDesignVersion?.(character.id, versionId, options)
            }
            onRejectDesignVersion={(versionId) =>
              onRejectDesignVersion?.(character.id, versionId)
            }
            onSetPrimaryApprovedReference={(imageId) =>
              onSetPrimaryApprovedReference?.(character.id, imageId)
            }
            onJumpToProfileTab={() => setActiveSection('physical')}
          />
        )}

        {activeSection === 'consistency' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-[#F5F5F7]">
                Prompt-Ready Character Consistency Data
              </h4>
              <p className="text-xs text-[#9CA3AF]">
                Structured permanent visual identity and reference metadata ready for future storyboard and image-generation pipelines (excludes scene-specific poses, expressions, lighting, and camera angles).
              </p>
            </div>
            <pre className="max-h-[420px] overflow-auto rounded-md border border-[#292E39] bg-[#0D0F14] p-4 text-xs leading-relaxed text-[#C4B5FD]">
              {JSON.stringify(consistencyPayload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
