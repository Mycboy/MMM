import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Film,
  Loader2,
  MapPin,
  MessageSquareQuote,
  RefreshCw,
  Save,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  analyzeChapterRequest,
  buildAnalysisView,
  checkAnalysisHealth,
  getProjectAnalysis,
  saveProjectAnalysis,
} from '../../services/analysisService';
import CharacterList from './CharacterList';
import LocationList from './LocationList';
import SceneTimeline from './SceneTimeline';
import EventList from './EventList';
import DialogueList from './DialogueList';

const TABS = [
  { id: 'characters', label: 'Characters', icon: Users },
  { id: 'locations', label: 'Locations', icon: MapPin },
  { id: 'scenes', label: 'Scenes', icon: Film },
  { id: 'events', label: 'Events', icon: Activity },
  { id: 'dialogue', label: 'Dialogue', icon: MessageSquareQuote },
];

export default function AnalysisDashboard({
  projectId,
  story,
  onAnalysisUpdated,
  onOpenCharacterBible,
}) {
  const [analysisRecord, setAnalysisRecord] = useState(() =>
    getProjectAnalysis(projectId, story.storyId),
  );
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [selectedScope, setSelectedScope] = useState('all');
  const [activeTab, setActiveTab] = useState('characters');

  const [health, setHealth] = useState({
    checked: false,
    reachable: false,
    configured: false,
    model: null,
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusText, setStatusText] = useState('Ready');
  const [progressPercent, setProgressPercent] = useState(0);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    let active = true;
    checkAnalysisHealth().then((result) => {
      if (active) {
        setHealth({ checked: true, ...result });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const chaptersToAnalyze = useMemo(() => {
    if (selectedScope === 'all') return story.chapters;
    return story.chapters.filter((chap) => chap.id === selectedScope);
  }, [story.chapters, selectedScope]);

  const unanalyzedCount = useMemo(() => {
    const analyzedMap = analysisRecord?.chapters || {};
    return chaptersToAnalyze.filter((chap) => !analyzedMap[chap.id]).length;
  }, [analysisRecord, chaptersToAnalyze]);

  const hasExistingForScope = useMemo(() => {
    const analyzedMap = analysisRecord?.chapters || {};
    return chaptersToAnalyze.some((chap) => Boolean(analyzedMap[chap.id]));
  }, [analysisRecord, chaptersToAnalyze]);

  const viewData = useMemo(
    () => buildAnalysisView(analysisRecord, story.chapters, selectedScope),
    [analysisRecord, story.chapters, selectedScope],
  );

  const runAnalysis = async ({ onlyRemaining = false } = {}) => {
    if (isAnalyzing) return;
    setError('');
    setSaveMessage('');

    const queue = onlyRemaining
      ? chaptersToAnalyze.filter((chap) => !analysisRecord?.chapters?.[chap.id])
      : chaptersToAnalyze;

    if (queue.length === 0) {
      setStatusText('All selected chapters are already analyzed.');
      return;
    }

    setIsAnalyzing(true);
    setProgressPercent(5);

    let workingRecord = analysisRecord || {
      projectId,
      storyId: story.storyId,
      analysisVersion: 1,
      provider: 'gemini',
      model: health.model || 'gemini-3.5-flash',
      chapters: {},
    };

    const runningCharacters = [];
    for (const existingChapter of Object.values(workingRecord.chapters)) {
      for (const c of existingChapter.characters || []) {
        runningCharacters.push({ name: c.name, aliases: c.aliases || [] });
      }
    }

    try {
      for (let idx = 0; idx < queue.length; idx += 1) {
        const chapter = queue[idx];
        setStatusText(
          `Analyzing chapter ${idx + 1} of ${queue.length}: "${chapter.title}"...`,
        );

        const chapterResult = await analyzeChapterRequest({
          projectId,
          storyId: story.storyId,
          chapter,
          existingCharacters: runningCharacters,
        });

        for (const char of chapterResult.characters || []) {
          runningCharacters.push({
            name: char.name,
            aliases: char.aliases || [],
          });
        }

        workingRecord = {
          ...workingRecord,
          provider: chapterResult.provider || workingRecord.provider,
          model: chapterResult.model || workingRecord.model,
          chapters: {
            ...workingRecord.chapters,
            [chapter.id]: chapterResult,
          },
        };

        const saved = saveProjectAnalysis(workingRecord);
        setAnalysisRecord(saved);
        setHasUnsavedEdits(false);
        onAnalysisUpdated?.(saved);

        const pct = Math.round(((idx + 1) / queue.length) * 100);
        setProgressPercent(pct);
      }

      setStatusText(
        `Completed analysis for ${queue.length} ${
          queue.length === 1 ? 'chapter' : 'chapters'
        }.`,
      );
    } catch (err) {
      setError(
        err?.message ||
          'Story analysis failed. Check backend configuration and try again.',
      );
      setStatusText('Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveEdits = () => {
    if (!analysisRecord) return;
    setError('');
    try {
      const saved = saveProjectAnalysis(analysisRecord);
      setAnalysisRecord(saved);
      setHasUnsavedEdits(false);
      setSaveMessage('Analysis saved to localStorage.');
    } catch (err) {
      setError(err?.message || 'Failed to save analysis changes.');
    }
  };

  const applyRecordMutation = (updater) => {
    setAnalysisRecord((prev) => {
      if (!prev) return prev;
      return updater(prev);
    });
    setHasUnsavedEdits(true);
    setSaveMessage('');
  };

  const handleUpdateCharacter = (targetChar, updates) => {
    const refs =
      targetChar.sourceRefs?.length > 0
        ? targetChar.sourceRefs
        : [{ chapterId: targetChar.chapterId, charId: targetChar.id }];

    applyRecordMutation((prev) => {
      const nextChapters = { ...prev.chapters };
      for (const ref of refs) {
        const ch = nextChapters[ref.chapterId];
        if (!ch) continue;
        nextChapters[ref.chapterId] = {
          ...ch,
          characters: (ch.characters || []).map((c) =>
            (ref.charId && c.id === ref.charId) ||
            c.name.toLowerCase() === targetChar.name.toLowerCase()
              ? { ...c, ...updates }
              : c,
          ),
        };
      }
      return { ...prev, chapters: nextChapters };
    });
  };

  const handleUpdateLocation = (targetLoc, updates) => {
    applyRecordMutation((prev) => {
      const ch = prev.chapters[targetLoc.chapterId];
      if (!ch) return prev;
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [targetLoc.chapterId]: {
            ...ch,
            locations: (ch.locations || []).map((loc) =>
              (targetLoc.id && loc.id === targetLoc.id) ||
              loc.name === targetLoc.name
                ? { ...loc, ...updates }
                : loc,
            ),
          },
        },
      };
    });
  };

  const handleUpdateScene = (targetScene, updates) => {
    applyRecordMutation((prev) => {
      const ch = prev.chapters[targetScene.chapterId];
      if (!ch) return prev;
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [targetScene.chapterId]: {
            ...ch,
            scenes: (ch.scenes || []).map((sc) =>
              sc.sceneId === targetScene.sceneId ? { ...sc, ...updates } : sc,
            ),
          },
        },
      };
    });
  };

  const handleUpdateEvent = (targetEvent, updates) => {
    applyRecordMutation((prev) => {
      const ch = prev.chapters[targetEvent.chapterId];
      if (!ch) return prev;
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [targetEvent.chapterId]: {
            ...ch,
            events: (ch.events || []).map((ev) =>
              (targetEvent.id && ev.id === targetEvent.id) ||
              (ev.order === targetEvent.order &&
                ev.description === targetEvent.description)
                ? { ...ev, ...updates }
                : ev,
            ),
          },
        },
      };
    });
  };

  const handleUpdateDialogue = (targetDialogue, updates) => {
    applyRecordMutation((prev) => {
      const ch = prev.chapters[targetDialogue.chapterId];
      if (!ch) return prev;
      return {
        ...prev,
        chapters: {
          ...prev.chapters,
          [targetDialogue.chapterId]: {
            ...ch,
            dialogues: (ch.dialogues || []).map((dlg) =>
              (targetDialogue.id && dlg.id === targetDialogue.id) ||
              (dlg.speaker === targetDialogue.speaker &&
                dlg.dialogue === targetDialogue.dialogue)
                ? { ...dlg, ...updates }
                : dlg,
            ),
          },
        },
      };
    });
  };

  const tabCounts = {
    characters: viewData.characters.length,
    locations: viewData.locations.length,
    scenes: viewData.scenes.length,
    events: viewData.events.length,
    dialogue: viewData.dialogues.length,
  };

  return (
    <section
      aria-labelledby="story-analysis-heading"
      className="rounded-lg border border-[#292E39] bg-[#171B24] p-6 space-y-6"
    >
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#292E39] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3
              id="story-analysis-heading"
              className="text-lg font-semibold text-[#F5F5F7]"
            >
              Story Analysis
            </h3>
            {health.checked && (
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium ${
                  !health.reachable
                    ? 'border-red-500/30 bg-red-500/10 text-red-300'
                    : health.configured
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  {!health.reachable
                    ? 'Backend Offline'
                    : health.configured
                      ? `Gemini Ready (${health.model})`
                      : 'GEMINI_API_KEY Missing'}
                </span>
              </span>
            )}
            {hasUnsavedEdits && (
              <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                Unsaved edits
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[#9CA3AF]">
            Extract characters, locations, visual scenes, chronological events, and verbatim dialogue from your uploaded manuscript.
          </p>
        </div>

        {/* Scope & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedScope}
            onChange={(event) => setSelectedScope(event.target.value)}
            disabled={isAnalyzing}
            aria-label="Analysis chapter scope"
            className="h-9 rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs font-medium text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="all">
              All Chapters ({story.chapters.length})
            </option>
            {story.chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.title}
              </option>
            ))}
          </select>

          {hasExistingForScope && unanalyzedCount > 0 && selectedScope === 'all' && (
            <button
              type="button"
              onClick={() => runAnalysis({ onlyRemaining: true })}
              disabled={isAnalyzing}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-3.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:bg-[#8B5CF6]/25 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Resume Remaining ({unanalyzedCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => runAnalysis({ onlyRemaining: false })}
            disabled={isAnalyzing || story.chapters.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#8B5CF6] px-4 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAnalyzing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : hasExistingForScope ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isAnalyzing
                ? 'Analyzing...'
                : hasExistingForScope
                  ? 'Re-analyse'
                  : selectedScope === 'all'
                    ? 'Analyse Story'
                    : 'Analyse Chapter'}
            </span>
          </button>

          {analysisRecord && (
            <button
              type="button"
              onClick={handleSaveEdits}
              disabled={!hasUnsavedEdits}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Save Analysis</span>
            </button>
          )}
        </div>
      </div>

      {/* Setup guidance when backend offline or API key missing */}
      {health.checked && (!health.reachable || !health.configured) && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
          {!health.reachable
            ? 'Analysis backend is not running. Start the backend server from the backend/ folder (`npm start`) on port 5000.'
            : 'GEMINI_API_KEY is not set in backend/.env. Add a valid Google Gemini API key to backend/.env and restart the backend server to run story analysis.'}
        </div>
      )}

      {/* Progress & Status */}
      {(isAnalyzing || progressPercent > 0 || saveMessage) && (
        <div className="rounded-md border border-[#292E39] bg-[#11141B] p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-2 text-[#F5F5F7]">
              {isAnalyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>{saveMessage || statusText}</span>
            </span>
            {progressPercent > 0 && (
              <span className="font-medium text-[#9CA3AF]">
                {progressPercent}%
              </span>
            )}
          </div>
          {(isAnalyzing || progressPercent > 0) && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#171B24]">
              <div
                className="h-full rounded-full bg-[#8B5CF6] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-500/40 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Analysis Metadata Bar */}
      {analysisRecord && viewData.analyzedChapterCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#292E39]/80 bg-[#11141B]/70 px-4 py-2.5 text-xs text-[#9CA3AF]">
          <span>
            Analyzed{' '}
            <span className="font-medium text-[#F5F5F7]">
              {viewData.analyzedChapterCount}
            </span>{' '}
            of {story.chapters.length}{' '}
            {story.chapters.length === 1 ? 'chapter' : 'chapters'}
          </span>
          <span>
            Provider: <span className="text-[#F5F5F7]">{analysisRecord.provider}</span> • Model:{' '}
            <span className="text-[#F5F5F7]">{analysisRecord.model}</span>
          </span>
          {onOpenCharacterBible && viewData.characters.length > 0 && (
            <button
              type="button"
              onClick={onOpenCharacterBible}
              className="inline-flex items-center gap-1.5 rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2.5 py-1 text-[11px] font-medium text-[#F5F5F7] hover:bg-[#8B5CF6]/25"
            >
              <Users className="h-3 w-3 text-[#8B5CF6]" />
              <span>Open Character Bible</span>
            </button>
          )}
        </div>
      )}

      {/* Result Tabs */}
      <div className="space-y-5">
        <div
          role="tablist"
          aria-label="Story analysis categories"
          className="flex flex-wrap gap-1.5 border-b border-[#292E39] pb-3"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F5F5F7]'
                    : 'border-transparent bg-[#11141B] text-[#9CA3AF] hover:border-[#292E39] hover:text-[#F5F5F7]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    isActive ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
                  }`}
                />
                <span>{tab.label}</span>
                <span className="rounded bg-[#0D0F14] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
                  {tabCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {activeTab === 'characters' && (
          <CharacterList
            characters={viewData.characters}
            onUpdateCharacter={handleUpdateCharacter}
          />
        )}
        {activeTab === 'locations' && (
          <LocationList
            locations={viewData.locations}
            onUpdateLocation={handleUpdateLocation}
          />
        )}
        {activeTab === 'scenes' && (
          <SceneTimeline
            scenes={viewData.scenes}
            onUpdateScene={handleUpdateScene}
          />
        )}
        {activeTab === 'events' && (
          <EventList
            events={viewData.events}
            onUpdateEvent={handleUpdateEvent}
          />
        )}
        {activeTab === 'dialogue' && (
          <DialogueList
            dialogues={viewData.dialogues}
            onUpdateDialogue={handleUpdateDialogue}
          />
        )}
      </div>
    </section>
  );
}
