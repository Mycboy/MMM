import { Users } from 'lucide-react';
import CharacterCard from './CharacterCard';

export default function CharacterList({ characters, onUpdateCharacter }) {
  if (!characters || characters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#11141B]/60 px-6 py-12 text-center">
        <Users className="h-6 w-6 text-[#9CA3AF]" />
        <p className="mt-3 text-sm font-medium text-[#F5F5F7]">
          No characters extracted yet
        </p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Run Story Analysis on a chapter to inspect character profiles and traits.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {characters.map((character, idx) => (
        <CharacterCard
          key={`${character.chapterId || 'all'}-${character.id || character.name}-${idx}`}
          character={character}
          onUpdate={onUpdateCharacter}
        />
      ))}
    </div>
  );
}
