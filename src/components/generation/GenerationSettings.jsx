import { useState } from 'react';
import { Palette, Plus, Save, SlidersHorizontal } from 'lucide-react';
import { getDefaultArtDirection } from '../../services/imageGenerationService';

export default function GenerationSettings({
  format,
  settings,
  customPresets,
  pricingNote,
  onChangeSettings,
  onSavePreset,
}) {
  const [expanded, setExpanded] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetNotice, setPresetNotice] = useState('');

  const art = settings.artDirection || getDefaultArtDirection(format);

  const updateArt = (key, value) => {
    onChangeSettings({
      ...settings,
      artDirection: {
        ...art,
        [key]: value,
      },
    });
  };

  const handleApplyPreset = (preset) => {
    onChangeSettings({
      ...settings,
      aspectRatio: preset.aspectRatio || settings.aspectRatio,
      quality: preset.imageQuality || settings.quality,
      artDirection: { ...preset },
    });
    setPresetNotice(`Applied preset "${preset.presetName}".`);
  };

  const handleSaveCustomPreset = (event) => {
    event.preventDefault();
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;

    onSavePreset({
      ...art,
      presetName: trimmed,
      aspectRatio: settings.aspectRatio,
      imageQuality: settings.quality,
    });
    setPresetNameInput('');
    setPresetNotice(`Saved custom preset "${trimmed}".`);
  };

  return (
    <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4 w-4 text-[#8B5CF6]" />
          <div>
            <h4 className="text-sm font-semibold text-[#F5F5F7]">
              Art Direction &amp; Generation Settings
            </h4>
            <p className="text-xs text-[#9CA3AF]">
              {format === 'manhwa'
                ? 'Manhwa default: Full-color Korean webtoon digital linework & cinematic lighting'
                : 'Manga default: Black-and-white ink aesthetic, screentones & cross-hatching'}
              {' • '}
              {settings.aspectRatio} • {settings.quality} • {settings.variationsPerPanel}{' '}
              {settings.variationsPerPanel === 1 ? 'variation' : 'variations'}/panel
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#3A4150]"
        >
          {expanded ? 'Hide Settings' : 'Configure Art & Limits'}
        </button>
      </div>

      {pricingNote && (
        <p className="rounded border border-[#292E39] bg-[#11141B]/70 px-3 py-2 text-[11px] text-[#9CA3AF]">
          {pricingNote}
        </p>
      )}

      {expanded && (
        <div className="space-y-5 border-t border-[#292E39] pt-4">
          {/* Generation Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Variations / Panel
              </label>
              <select
                value={settings.variationsPerPanel}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    variationsPerPanel: Number(e.target.value),
                  })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value={1}>1 variation (safe default)</option>
                <option value={2}>2 variations</option>
                <option value={3}>3 variations</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Aspect Ratio
              </label>
              <select
                value={settings.aspectRatio}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    aspectRatio: e.target.value,
                    artDirection: { ...art, aspectRatio: e.target.value },
                  })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value="3:4">3:4 (Portrait Panel)</option>
                <option value="2:3">2:3 (Tall Portrait)</option>
                <option value="9:16">9:16 (Vertical Manhwa)</option>
                <option value="1:1">1:1 (Square)</option>
                <option value="4:3">4:3 (Wide Panel)</option>
                <option value="16:9">16:9 (Cinematic Wide)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Quality / Resolution
              </label>
              <select
                value={settings.quality}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    quality: e.target.value,
                    artDirection: { ...art, imageQuality: e.target.value },
                  })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value="512">512 (Fast Draft)</option>
                <option value="1K">1K (Standard)</option>
                <option value="2K">2K (High Detail)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                Batch Job Limit
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.maxJobsLimit}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    maxJobsLimit: Math.min(
                      30,
                      Math.max(1, Number(e.target.value) || 12),
                    ),
                  })
                }
                className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#F5F5F7]">
                <input
                  type="checkbox"
                  checked={Boolean(settings.useReferenceImages)}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      useReferenceImages: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[#292E39] accent-[#8B5CF6]"
                />
                <span>Use Character References</span>
              </label>
            </div>
          </div>

          {/* Art Direction Controls */}
          <div className="space-y-3 border-t border-[#292E39] pt-4">
            <div className="flex items-center gap-2">
              <Palette className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Project Art Direction
              </h5>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#9CA3AF]">
                  Art Style
                </label>
                <input
                  type="text"
                  value={art.artStyle}
                  onChange={(e) => updateArt('artStyle', e.target.value)}
                  className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#9CA3AF]">
                  Linework Detail
                </label>
                <select
                  value={art.lineworkDetail}
                  onChange={(e) => updateArt('lineworkDetail', e.target.value)}
                  className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                >
                  <option value="clean">Clean</option>
                  <option value="balanced">Balanced</option>
                  <option value="intricate">Intricate</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#9CA3AF]">
                  Colour Mode
                </label>
                <select
                  value={art.colorMode}
                  onChange={(e) => updateArt('colorMode', e.target.value)}
                  className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                >
                  <option value="black-and-white">Black &amp; White Ink</option>
                  <option value="monochrome-screentone">
                    Monochrome + Screentones
                  </option>
                  <option value="full-color">Full Colour</option>
                  <option value="muted-color">Muted Colour</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#9CA3AF]">
                  Background Detail
                </label>
                <select
                  value={art.backgroundDetail}
                  onChange={(e) =>
                    updateArt('backgroundDetail', e.target.value)
                  }
                  className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                >
                  <option value="minimal">Minimal</option>
                  <option value="balanced">Balanced</option>
                  <option value="detailed">Detailed</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#9CA3AF]">
                  Character Rendering
                </label>
                <input
                  type="text"
                  value={art.characterRenderingStyle}
                  onChange={(e) =>
                    updateArt('characterRenderingStyle', e.target.value)
                  }
                  className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset(getDefaultArtDirection(format))
                  }
                  className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] text-[#9CA3AF] hover:text-[#F5F5F7]"
                >
                  <Save className="h-3 w-3" />
                  <span>Reset Format Default</span>
                </button>
                {(customPresets || []).map((preset) => (
                  <button
                    key={preset.presetName}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-2.5 py-1 text-[11px] text-[#C4B5FD] hover:bg-[#8B5CF6]/20"
                  >
                    {preset.presetName}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleSaveCustomPreset}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  placeholder="Save preset name..."
                  className="h-8 rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-8 items-center gap-1 rounded border border-[#292E39] bg-[#11141B] px-2.5 text-xs font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50"
                >
                  <Plus className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  <span>Save Preset</span>
                </button>
              </form>
            </div>

            {presetNotice && (
              <p className="text-[11px] text-emerald-300">{presetNotice}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
