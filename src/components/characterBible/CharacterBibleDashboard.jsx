import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  APPROVAL_STATUSES,
  NOT_ESTABLISHED,
  addCharacterReferenceImage,
  approveCharacterDesignVersion,
  createManualCharacter,
  deleteCharacterProfile,
  getFieldValue,
  recordGeneratedCharacterDesignVersions,
  rejectCharacterDesignVersion,
  removeCharacterReferenceImage,
  resetFieldToAiValue,
  resolveFieldConflict,
  setCharacterApproval,
  setPrimaryApprovedReference,
  syncCharactersFromAnalysis,
  updateCharacterProfile,
  updateCharacterReferenceImage,
} from '../../services/characterBibleService';
import { getProjectAnalysis } from '../../services/analysisService';
import CharacterBibleCard from './CharacterBibleCard';
import CharacterProfileEditor from './CharacterProfileEditor';
import AddCharacterModal from './AddCharacterModal';

function parseChapterOrderHint(firstAppearance) {
  if (!firstAppearance || firstAppearance === NOT_ESTABLISHED) {
    return Number.MAX_SAFE_INTEGER;
  }
  if (/prologue/i.test(firstAppearance)) return 0;
  const numMatch = firstAppearance.match(/\d+/);
  if (numMatch) return Number(numMatch[0]);
  if (/epilogue/i.test(firstAppearance)) return Number.MAX_SAFE_INTEGER - 1;
  return Number.MAX_SAFE_INTEGER - 2;
}

export default function CharacterBibleDashboard({
  projectId,
  story,
  format = 'Manga',
  initialCharacterId = null,
  initialSection = 'identity',
}) {
  const [characters, setCharacters] = useState(() => {
    const analysis = story
      ? getProjectAnalysis(projectId, story.storyId)
      : null;
    return syncCharactersFromAnalysis(
      projectId,
      story?.storyId || null,
      analysis,
      story?.chapters || [],
    );
  });

  const [selectedCharacterId, setSelectedCharacterId] = useState(
    () => initialCharacterId || null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [sortBy, setSortBy] = useState('alpha-asc');
  const [showAddModal, setShowAddModal] = useState(false);
  const [characterToDelete, setCharacterToDelete] = useState(null);
  const [syncNotice, setSyncNotice] = useState('');

  const availableRoles = useMemo(() => {
    const roles = new Set();
    for (const char of characters) {
      const role = getFieldValue(char, 'roleInStory');
      if (role && role !== NOT_ESTABLISHED) {
        roles.add(role);
      }
    }
    return Array.from(roles).sort((a, b) => a.localeCompare(b));
  }, [characters]);

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = characters.filter((char) => {
      const role = getFieldValue(char, 'roleInStory');
      if (roleFilter !== 'all' && role !== roleFilter) {
        return false;
      }

      if (!query) return true;
      const aliases = getFieldValue(char, 'aliases') || [];
      return (
        char.canonicalName.toLowerCase().includes(query) ||
        role.toLowerCase().includes(query) ||
        aliases.some((a) => a.toLowerCase().includes(query))
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'alpha-desc') {
        return b.canonicalName.localeCompare(a.canonicalName);
      }
      if (sortBy === 'first-appearance') {
        const orderA = parseChapterOrderHint(
          getFieldValue(a, 'firstAppearance'),
        );
        const orderB = parseChapterOrderHint(
          getFieldValue(b, 'firstAppearance'),
        );
        if (orderA !== orderB) return orderA - orderB;
        return a.canonicalName.localeCompare(b.canonicalName);
      }
      return a.canonicalName.localeCompare(b.canonicalName);
    });
  }, [characters, searchQuery, roleFilter, sortBy]);

  const unapprovedCount = useMemo(
    () =>
      characters.filter(
        (c) => c.approvalStatus !== APPROVAL_STATUSES.APPROVED,
      ).length,
    [characters],
  );

  const selectedCharacter = useMemo(
    () => characters.find((c) => c.id === selectedCharacterId) || null,
    [characters, selectedCharacterId],
  );

  const handleSyncFromAnalysis = () => {
    const analysis = story
      ? getProjectAnalysis(projectId, story.storyId)
      : null;
    if (!analysis) {
      setSyncNotice('No Story Analysis results found to sync yet.');
      return;
    }
    const next = syncCharactersFromAnalysis(
      projectId,
      story?.storyId || null,
      analysis,
      story?.chapters || [],
    );
    setCharacters(next);
    setSyncNotice(
      'Synced from Story Analysis. Manual edits and approved attributes were preserved.',
    );
  };

  const handleAddCharacter = (input) => {
    const { character, characters: nextList } = createManualCharacter(
      projectId,
      story?.storyId || null,
      input,
    );
    setCharacters(nextList);
    setSelectedCharacterId(character.id);
    setSyncNotice('');
  };

  const handleSaveProfile = (characterId, fieldUpdates) => {
    const { characters: nextList } = updateCharacterProfile(
      projectId,
      characterId,
      fieldUpdates,
    );
    setCharacters(nextList);
  };

  const handleResolveConflict = (characterId, fieldKey, resolution) => {
    const { character, characters: nextList } = resolveFieldConflict(
      projectId,
      characterId,
      fieldKey,
      resolution,
    );
    setCharacters(nextList);
    return character;
  };

  const handleResetToAi = (characterId, fieldKey) => {
    const { character, characters: nextList } = resetFieldToAiValue(
      projectId,
      characterId,
      fieldKey,
    );
    setCharacters(nextList);
    return character;
  };

  const handleSetApproval = (characterId, status) => {
    const { characters: nextList } = setCharacterApproval(
      projectId,
      characterId,
      status,
    );
    setCharacters(nextList);
  };

  const handleAddImageMeta = async (characterId, meta) => {
    const { characters: nextList } = await addCharacterReferenceImage(
      projectId,
      characterId,
      meta,
    );
    setCharacters(nextList);
  };

  const handleUpdateImageMeta = (characterId, imageId, updates) => {
    const { characters: nextList } = updateCharacterReferenceImage(
      projectId,
      characterId,
      imageId,
      updates,
    );
    setCharacters(nextList);
  };

  const handleRemoveImage = async (characterId, imageId) => {
    const { characters: nextList } = await removeCharacterReferenceImage(
      projectId,
      characterId,
      imageId,
    );
    setCharacters(nextList);
  };

  const handleRecordDesignVersions = (characterId, versions) => {
    const { characters: nextList } = recordGeneratedCharacterDesignVersions(
      projectId,
      characterId,
      versions,
    );
    setCharacters(nextList);
  };

  const handleApproveDesignVersion = (characterId, versionId, options) => {
    const { characters: nextList } = approveCharacterDesignVersion(
      projectId,
      characterId,
      versionId,
      options,
    );
    setCharacters(nextList);
  };

  const handleRejectDesignVersion = (characterId, versionId) => {
    const { characters: nextList } = rejectCharacterDesignVersion(
      projectId,
      characterId,
      versionId,
    );
    setCharacters(nextList);
  };

  const handleSetPrimaryApprovedReference = (characterId, imageId) => {
    const { characters: nextList } = setPrimaryApprovedReference(
      projectId,
      characterId,
      imageId,
    );
    setCharacters(nextList);
  };

  const handleConfirmDelete = async () => {
    if (!characterToDelete) return;
    const deletedId = characterToDelete.id;
    const nextList = await deleteCharacterProfile(projectId, deletedId);
    setCharacters(nextList);
    setCharacterToDelete(null);
    if (selectedCharacterId === deletedId) {
      setSelectedCharacterId(null);
    }
  };

  if (selectedCharacter) {
    return (
      <>
        <CharacterProfileEditor
          key={selectedCharacter.id}
          projectId={projectId}
          storyId={story?.storyId || null}
          format={format}
          character={selectedCharacter}
          initialSection={
            selectedCharacter.id === initialCharacterId
              ? initialSection
              : 'identity'
          }
          onBack={() => setSelectedCharacterId(null)}
          onSaveProfile={handleSaveProfile}
          onResolveConflict={handleResolveConflict}
          onResetToAi={handleResetToAi}
          onSetApproval={handleSetApproval}
          onDeleteCharacter={setCharacterToDelete}
          onAddImageMeta={handleAddImageMeta}
          onUpdateImageMeta={handleUpdateImageMeta}
          onRemoveImage={handleRemoveImage}
          onRecordDesignVersions={handleRecordDesignVersions}
          onApproveDesignVersion={handleApproveDesignVersion}
          onRejectDesignVersion={handleRejectDesignVersion}
          onSetPrimaryApprovedReference={handleSetPrimaryApprovedReference}
        />

        {characterToDelete && (
          <DeleteCharacterDialog
            character={characterToDelete}
            onCancel={() => setCharacterToDelete(null)}
            onConfirm={handleConfirmDelete}
          />
        )}
      </>
    );
  }

  return (
    <section aria-labelledby="character-bible-heading" className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-[#292E39] bg-[#171B24] p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3
              id="character-bible-heading"
              className="text-lg font-semibold text-[#F5F5F7]"
            >
              Character Bible
            </h3>
            <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-xs font-medium text-[#9CA3AF]">
              {characters.length}{' '}
              {characters.length === 1 ? 'character' : 'characters'}
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            Manage canonical character identities, physical details, manual corrections, approval state, and visual reference images.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {story && (
            <button
              type="button"
              onClick={handleSyncFromAnalysis}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Sync from Analysis</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#8B5CF6] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Character</span>
          </button>
        </div>
      </div>

      {/* Unapproved warning */}
      {characters.length > 0 && unapprovedCount > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            {unapprovedCount}{' '}
            {unapprovedCount === 1 ? 'character profile is' : 'character profiles are'}{' '}
            not yet approved. Review and approve characters before moving to storyboard or image-generation stages.
          </span>
        </div>
      )}

      {syncNotice && (
        <div className="rounded-md border border-[#292E39] bg-[#171B24] px-4 py-2.5 text-xs text-[#C4B5FD]">
          {syncNotice}
        </div>
      )}

      {/* Search, Role Filter, Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292E39] bg-[#171B24] p-3.5">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search characters or aliases..."
            aria-label="Search characters"
            className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] pl-9 pr-8 text-xs text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:border-[#8B5CF6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear character search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by character role"
            className="h-9 rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="all">All Roles</option>
            {availableRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort characters"
            className="h-9 rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="alpha-asc">Alphabetical (A–Z)</option>
            <option value="alpha-desc">Alphabetical (Z–A)</option>
            <option value="first-appearance">First Appearance</option>
          </select>
        </div>
      </div>

      {/* Grid or Empty State */}
      {filteredAndSorted.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredAndSorted.map((character) => (
            <CharacterBibleCard
              key={character.id}
              character={character}
              onSelect={setSelectedCharacterId}
              onDelete={setCharacterToDelete}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#171B24]/50 px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
            <Users className="h-5 w-5" />
          </div>
          <h4 className="mt-4 text-base font-semibold text-[#F5F5F7]">
            {characters.length === 0
              ? 'No characters in Character Bible yet'
              : 'No matching characters'}
          </h4>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
            {characters.length === 0
              ? 'Run Story Analysis on your uploaded manuscript to populate characters automatically, or add a character manually.'
              : 'Try clearing your search or selecting a different role filter.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {characters.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('all');
                }}
                className="rounded-md border border-[#292E39] bg-[#171B24] px-4 py-2 text-xs font-medium text-[#F5F5F7] hover:border-[#3A4150]"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-4 py-2 text-xs font-medium text-white hover:bg-[#7C3AED]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Add Character Manually</span>
              </button>
            )}
          </div>
        </div>
      )}

      {showAddModal && (
        <AddCharacterModal
          onClose={() => setShowAddModal(false)}
          onAddCharacter={handleAddCharacter}
        />
      )}

      {characterToDelete && (
        <DeleteCharacterDialog
          character={characterToDelete}
          onCancel={() => setCharacterToDelete(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </section>
  );
}

function DeleteCharacterDialog({ character, onCancel, onConfirm }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-character-title"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onCancel}
      />
      <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] p-5 shadow-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500/30 bg-red-500/10 text-red-400">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <h4
            id="delete-character-title"
            className="text-base font-semibold text-[#F5F5F7]"
          >
            Delete Character Profile
          </h4>
        </div>
        <p className="text-sm text-[#9CA3AF]">
          Delete{' '}
          <span className="font-medium text-[#F5F5F7]">
            &ldquo;{character.canonicalName}&rdquo;
          </span>{' '}
          and all uploaded reference images for this character? Original manuscript text will not be affected.
        </p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-[#292E39] px-3.5 py-2 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-500"
          >
            Delete Character
          </button>
        </div>
      </div>
    </div>
  );
}
