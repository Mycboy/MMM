import { ArrowRight, BookOpenCheck, ScrollText } from 'lucide-react';

function MangaArtworkPreview() {
  return (
    <div className="relative h-40 w-full overflow-hidden rounded-md border border-[#292E39] bg-[#12141A] p-3">
      {/* Subtle monochrome screentone background */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(#E5E7EB 1px, transparent 1px)',
          backgroundSize: '8px 8px',
        }}
      />
      {/* Traditional multi-panel B&W manga page */}
      <div className="relative z-10 mx-auto grid h-full max-w-[230px] grid-cols-12 grid-rows-6 gap-1.5 rounded-sm bg-[#F5F5F7] p-1.5 shadow-md">
        {/* Top wide establishing panel */}
        <div className="col-span-12 row-span-3 relative overflow-hidden border border-[#11141B] bg-[#181A20]">
          {/* Monochrome horizon & silhouette */}
          <div className="absolute inset-x-0 bottom-0 h-7 bg-[#0D0F14]" />
          <div className="absolute right-5 top-2.5 h-6 w-6 rounded-full border border-[#F5F5F7]/70 bg-[#F5F5F7]/90" />
          {/* Ink speedlines */}
          <div className="absolute inset-0 opacity-30 bg-[repeating-linear-gradient(125deg,transparent,transparent_6px,#F5F5F7_6px,#F5F5F7_7px)]" />
          {/* Speech bubble */}
          <div className="absolute left-2.5 top-2 h-5 w-12 rounded-full border border-[#11141B] bg-[#F5F5F7] px-1.5 flex items-center justify-center gap-0.5">
            <span className="h-0.5 w-6 bg-[#11141B]" />
          </div>
        </div>

        {/* Bottom-left dramatic close-up panel */}
        <div className="col-span-5 row-span-3 relative overflow-hidden border border-[#11141B] bg-[#E5E7EB]">
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(#11141B 1px, transparent 1px)',
              backgroundSize: '5px 5px',
            }}
          />
          <div className="absolute bottom-0 left-2 h-8 w-8 rounded-t-full bg-[#11141B]" />
          <div className="absolute right-1.5 top-1.5 h-4 w-4 rounded-full border border-[#11141B] bg-white" />
        </div>

        {/* Bottom-right action panel */}
        <div className="col-span-7 row-span-3 relative overflow-hidden border border-[#11141B] bg-[#22252E]">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(-30deg,transparent,transparent_5px,rgba(245,245,247,0.22)_5px,rgba(245,245,247,0.22)_6px)]" />
          <div className="absolute bottom-2 left-3 h-3 w-16 -rotate-6 bg-[#F5F5F7]" />
          <div className="absolute bottom-1 right-2 text-[8px] font-black tracking-tighter text-[#F5F5F7]">
            SFX
          </div>
        </div>
      </div>

      {/* Format tag */}
      <span className="absolute right-3 top-3 z-20 rounded border border-[#292E39] bg-[#0D0F14]/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#F5F5F7]">
        B&amp;W Print
      </span>
    </div>
  );
}

function ManhwaArtworkPreview() {
  return (
    <div className="relative h-40 w-full overflow-hidden rounded-md border border-[#292E39] bg-[#10131C] p-3">
      {/* Vertical scrolling webtoon strip */}
      <div className="relative z-10 mx-auto flex h-full w-32 flex-col gap-2">
        {/* Panel 1: Cinematic skyline */}
        <div className="relative flex-1 overflow-hidden rounded-sm border border-[#3B4254] bg-[#1B2236]">
          <div className="absolute inset-0 bg-gradient-to-b from-[#312E81]/60 via-[#1E293B]/70 to-[#0F172A]" />
          <div className="absolute left-1/2 top-2 h-6 w-6 -translate-x-1/2 rounded-full bg-[#A78BFA]/70 blur-[2px]" />
          <div className="absolute bottom-0 inset-x-0 flex items-end justify-around px-2">
            <div className="h-5 w-3 bg-[#090C14]" />
            <div className="h-7 w-4 bg-[#090C14]" />
            <div className="h-4 w-3 bg-[#090C14]" />
            <div className="h-6 w-4 bg-[#090C14]" />
          </div>
        </div>

        {/* Panel 2: Character lighting */}
        <div className="relative flex-1 overflow-hidden rounded-sm border border-[#3B4254] bg-[#1F1A2E]">
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#4C1D95]/45 to-[#0EA5E9]/30" />
          <div className="absolute left-3 top-1.5 h-3.5 w-12 rounded-full bg-[#F5F5F7]/90" />
          <div className="absolute bottom-0 right-4 h-7 w-7 rounded-t-full bg-[#0B0E17] border-t border-r border-[#38BDF8]/60" />
        </div>

        {/* Panel 3: Scroll continuation hint */}
        <div className="h-2.5 rounded-sm border border-[#292E39] bg-[#182032]" />
      </div>

      {/* Format tag */}
      <span className="absolute right-3 top-3 z-20 rounded border border-[#8B5CF6]/40 bg-[#0D0F14]/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#C4B5FD]">
        Full Color
      </span>
    </div>
  );
}

export default function CreationCard({
  format,
  title,
  description,
  buttonLabel,
  onSelect,
}) {
  const isManga = format?.toLowerCase() === 'manga';

  return (
    <div className="group flex flex-col justify-between rounded-lg border border-[#292E39] bg-[#171B24] p-5 transition-colors hover:border-[#3A4150]">
      <div className="space-y-4">
        {isManga ? <MangaArtworkPreview /> : <ManhwaArtworkPreview />}

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {isManga ? (
              <BookOpenCheck className="h-4 w-4 text-[#9CA3AF]" />
            ) : (
              <ScrollText className="h-4 w-4 text-[#8B5CF6]" />
            )}
            <h3 className="text-base font-semibold text-[#F5F5F7]">{title}</h3>
          </div>
          <p className="text-sm leading-relaxed text-[#9CA3AF]">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-5 pt-1">
        <button
          type="button"
          onClick={() => onSelect(format)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-4 py-2.5 text-sm font-medium text-[#F5F5F7] transition-colors hover:bg-[#8B5CF6] hover:border-[#8B5CF6] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <span>{buttonLabel}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
