import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Quote,
  Sparkles,
  User,
  X,
} from 'lucide-react';

const CONFIDENCE_STYLES = {
  high: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  low: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
};

function BasisBadge({ basis }) {
  const isExplicit = basis === 'explicit';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
        isExplicit
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          : 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
      }`}
    >
      {!isExplicit && <Sparkles className="h-2.5 w-2.5" />}
      <span>{isExplicit ? 'Fact' : 'AI Interpretation'}</span>
    </span>
  );
}

function DetailRow({ label, value }) {
  const isUnknown = !value || value.toLowerCase() === 'not specified';
  return (
    <div className="space-y-0.5">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
        {label}
      </dt>
      <dd
        className={`text-xs leading-relaxed ${
          isUnknown ? 'italic text-[#9CA3AF]/60' : 'text-[#F5F5F7]'
        }`}
      >
        {value || 'not specified'}
      </dd>
    </div>
  );
}

export default function CharacterCard({ character, onUpdate }) {
  const [showSource, setShowSource] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [draft, setDraft] = useState(null);

  const startEditing = () => {
    setDraft({
      name: character.name,
      aliasesText: (character.aliases || []).join(', '),
      gender: character.gender || 'not specified',
      age: character.age || 'not specified',
      physicalAppearance: character.physicalAppearance || 'not specified',
      hairColorAndStyle: character.hairColorAndStyle || 'not specified',
      eyeColor: character.eyeColor || 'not specified',
      clothing: character.clothing || 'not specified',
      roleInStory: character.roleInStory || 'not specified',
      abilitiesText: (character.abilitiesAndPowers || []).join(', '),
    });
    setIsEditing(true);
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!draft.name.trim()) return;

    const aliases = draft.aliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const abilitiesAndPowers = draft.abilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onUpdate(character, {
      name: draft.name.trim(),
      aliases,
      gender: draft.gender.trim() || 'not specified',
      age: draft.age.trim() || 'not specified',
      physicalAppearance: draft.physicalAppearance.trim() || 'not specified',
      hairColorAndStyle: draft.hairColorAndStyle.trim() || 'not specified',
      eyeColor: draft.eyeColor.trim() || 'not specified',
      clothing: draft.clothing.trim() || 'not specified',
      roleInStory: draft.roleInStory.trim() || 'not specified',
      abilitiesAndPowers,
    });
    setIsEditing(false);
    setDraft(null);
  };

  const confidenceClasses =
    CONFIDENCE_STYLES[character.confidenceLevel] || CONFIDENCE_STYLES.medium;

  return (
    <article className="flex flex-col rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-semibold text-[#F5F5F7]">
                {character.name}
              </h4>
              <span
                className={`rounded border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${confidenceClasses}`}
              >
                {character.confidenceLevel} confidence
              </span>
            </div>

            {character.aliases?.length > 0 && (
              <p className="text-xs text-[#9CA3AF]">
                Aliases: {character.aliases.join(', ')}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs text-[#9CA3AF]">
                Role:{' '}
                <span className="text-[#F5F5F7]">
                  {character.roleInStory || 'not specified'}
                </span>
              </span>
              <BasisBadge basis={character.roleBasis} />
            </div>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            aria-label={`Edit ${character.name}`}
            className="inline-flex items-center gap-1 rounded-md border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:text-[#F5F5F7]"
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
                Name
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
                Aliases (comma-separated)
              </label>
              <input
                type="text"
                value={draft.aliasesText}
                onChange={(e) =>
                  setDraft({ ...draft, aliasesText: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Gender
              </label>
              <input
                type="text"
                value={draft.gender}
                onChange={(e) => setDraft({ ...draft, gender: e.target.value })}
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Age
              </label>
              <input
                type="text"
                value={draft.age}
                onChange={(e) => setDraft({ ...draft, age: e.target.value })}
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Hair Color &amp; Style
              </label>
              <input
                type="text"
                value={draft.hairColorAndStyle}
                onChange={(e) =>
                  setDraft({ ...draft, hairColorAndStyle: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Eye Color
              </label>
              <input
                type="text"
                value={draft.eyeColor}
                onChange={(e) =>
                  setDraft({ ...draft, eyeColor: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Physical Appearance
              </label>
              <input
                type="text"
                value={draft.physicalAppearance}
                onChange={(e) =>
                  setDraft({ ...draft, physicalAppearance: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Clothing
              </label>
              <input
                type="text"
                value={draft.clothing}
                onChange={(e) =>
                  setDraft({ ...draft, clothing: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Role in Story
              </label>
              <input
                type="text"
                value={draft.roleInStory}
                onChange={(e) =>
                  setDraft({ ...draft, roleInStory: e.target.value })
                }
                className="mt-1 h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Abilities &amp; Powers (comma-separated)
              </label>
              <input
                type="text"
                value={draft.abilitiesText}
                onChange={(e) =>
                  setDraft({ ...draft, abilitiesText: e.target.value })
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
          {/* Physical & identity grid */}
          <dl className="grid grid-cols-2 gap-3 border-t border-[#292E39] pt-4 sm:grid-cols-3">
            <DetailRow label="Gender" value={character.gender} />
            <DetailRow label="Age" value={character.age} />
            <DetailRow label="First Seen" value={character.firstAppearance} />
            <DetailRow
              label="Hair"
              value={character.hairColorAndStyle}
            />
            <DetailRow label="Eyes" value={character.eyeColor} />
            <DetailRow label="Clothing" value={character.clothing} />
            <div className="col-span-2 sm:col-span-3">
              <DetailRow
                label="Physical Appearance"
                value={character.physicalAppearance}
              />
            </div>
          </dl>

          {/* Personality Traits */}
          {character.personalityTraits?.length > 0 && (
            <div className="space-y-1.5 border-t border-[#292E39]/80 pt-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Personality Traits
              </p>
              <div className="flex flex-wrap gap-1.5">
                {character.personalityTraits.map((item, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs ${
                      item.basis === 'explicit'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-[#8B5CF6]/40 bg-[#8B5CF6]/10 text-[#E9D5FF]'
                    }`}
                  >
                    <span>{item.trait}</span>
                    <span className="text-[9px] uppercase opacity-75">
                      {item.basis === 'explicit' ? 'Fact' : 'AI'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Abilities & Relationships */}
          {(character.abilitiesAndPowers?.length > 0 ||
            character.relationships?.length > 0) && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#292E39]/80 pt-3 sm:grid-cols-2">
              {character.abilitiesAndPowers?.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                    Abilities &amp; Powers
                  </p>
                  <ul className="space-y-1 text-xs text-[#F5F5F7]">
                    {character.abilitiesAndPowers.map((ab, idx) => (
                      <li key={idx}>• {ab}</li>
                    ))}
                  </ul>
                </div>
              )}

              {character.relationships?.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                    Relationships
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    {character.relationships.map((rel, idx) => (
                      <li key={idx} className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-[#F5F5F7]">
                          {rel.characterName}:
                        </span>
                        <span className="text-[#9CA3AF]">{rel.relationship}</span>
                        <BasisBadge basis={rel.basis} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Explicit Facts vs AI Interpretations */}
          {(character.explicitFacts?.length > 0 ||
            character.interpretations?.length > 0) && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#292E39]/80 pt-3 sm:grid-cols-2">
              <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Explicit Manuscript Facts
                </p>
                {character.explicitFacts?.length > 0 ? (
                  <ul className="space-y-1 text-xs text-[#E5E7EB]">
                    {character.explicitFacts.map((fact, idx) => (
                      <li key={idx}>• {fact}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs italic text-[#9CA3AF]/70">
                    None listed
                  </p>
                )}
              </div>

              <div className="rounded-md border border-[#8B5CF6]/25 bg-[#8B5CF6]/5 p-3 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
                  AI Interpretations
                </p>
                {character.interpretations?.length > 0 ? (
                  <ul className="space-y-1 text-xs text-[#E5E7EB]">
                    {character.interpretations.map((interp, idx) => (
                      <li key={idx}>• {interp}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs italic text-[#9CA3AF]/70">
                    None listed
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Source passage toggle */}
          <div className="border-t border-[#292E39]/80 pt-3">
            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] transition-colors hover:text-[#F5F5F7]"
            >
              <Quote className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>{showSource ? 'Hide source passage' : 'Inspect source passage'}</span>
              {showSource ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showSource && (
              <blockquote className="mt-2 rounded-md border border-[#292E39] bg-[#0D0F14] p-3 text-xs leading-relaxed text-[#9CA3AF] whitespace-pre-line">
                {character.sourcePassage}
              </blockquote>
            )}
          </div>
        </>
      )}
    </article>
  );
}
