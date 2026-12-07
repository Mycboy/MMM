import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardPaste,
  FileUp,
  Upload,
} from 'lucide-react';
import FileDropzone from './FileDropzone';
import {
  parseDocumentFile,
  parsePastedStory,
} from '../services/documentParser';
import { countWords } from '../utils/chapterDetector';

export default function StoryUploader({
  hasExistingStory = false,
  onImportStory,
  onCancelReplace,
}) {
  const [activeTab, setActiveTab] = useState('file');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, stage: '' });
  const [error, setError] = useState('');

  const [pastedText, setPastedText] = useState('');
  const [pendingStory, setPendingStory] = useState(null);

  const commitStory = (parsedStory) => {
    try {
      onImportStory(parsedStory);
      setPendingStory(null);
      setError('');
    } catch (err) {
      setError(
        err?.message ||
          'Unable to store this document. Please check your browser storage space.',
      );
      setPendingStory(null);
    }
  };

  const handleFileSelect = async (file) => {
    setSelectedFile(file);
    setError('');
    setPendingStory(null);
    setIsProcessing(true);
    setProgress({ percent: 5, stage: 'Starting...' });

    try {
      const parsed = await parseDocumentFile(file, (nextProgress) => {
        setProgress(nextProgress);
      });

      if (hasExistingStory) {
        setPendingStory(parsed);
      } else {
        commitStory(parsed);
      }
    } catch (err) {
      setError(
        err?.message ||
          'Unable to process this file. Please try another document.',
      );
      setProgress({ percent: 0, stage: '' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setProgress({ percent: 0, stage: '' });
    setError('');
    setPendingStory(null);
  };

  const handlePasteImport = (event) => {
    event.preventDefault();
    setError('');

    try {
      const parsed = parsePastedStory(pastedText);
      if (hasExistingStory) {
        setPendingStory(parsed);
      } else {
        commitStory(parsed);
      }
    } catch (err) {
      setError(err?.message || 'Please paste your story text before importing.');
    }
  };

  const pastedWordCount = countWords(pastedText);

  return (
    <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#292E39] pb-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-[#F5F5F7]">
            {hasExistingStory ? 'Replace Story Manuscript' : 'Import Your Story'}
          </h3>
          <p className="text-sm text-[#9CA3AF]">
            Upload a novel or manuscript (.pdf, .docx, .txt) or paste your story text directly.
          </p>
        </div>

        {hasExistingStory && onCancelReplace && (
          <button
            type="button"
            onClick={onCancelReplace}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] hover:bg-[#1E2330]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#9CA3AF]" />
            <span>Back to Story</span>
          </button>
        )}
      </div>

      {/* Mode tabs */}
      <div
        role="tablist"
        aria-label="Story import method"
        className="inline-flex rounded-md border border-[#292E39] bg-[#11141B] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'file'}
          onClick={() => {
            setActiveTab('file');
            setError('');
            setPendingStory(null);
          }}
          className={`inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'file'
              ? 'bg-[#8B5CF6] text-white'
              : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
          }`}
        >
          <FileUp className="h-3.5 w-3.5" />
          <span>Upload File</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'paste'}
          onClick={() => {
            setActiveTab('paste');
            setError('');
            setPendingStory(null);
          }}
          className={`inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'paste'
              ? 'bg-[#8B5CF6] text-white'
              : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
          }`}
        >
          <ClipboardPaste className="h-3.5 w-3.5" />
          <span>Paste Text</span>
        </button>
      </div>

      {/* Tab content */}
      {activeTab === 'file' ? (
        <FileDropzone
          selectedFile={selectedFile}
          isProcessing={isProcessing}
          progress={progress}
          error={error}
          onFileSelect={handleFileSelect}
          onClearFile={handleClearFile}
        />
      ) : (
        <form onSubmit={handlePasteImport} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="paste-story-textarea"
                className="font-medium text-[#F5F5F7]"
              >
                Manuscript Text
              </label>
              <span className="text-[#9CA3AF]">
                {pastedWordCount.toLocaleString()}{' '}
                {pastedWordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
            <textarea
              id="paste-story-textarea"
              rows={11}
              value={pastedText}
              onChange={(event) => {
                setPastedText(event.target.value);
                if (error) setError('');
              }}
              placeholder="Paste your novel or chapters here (headings like 'Chapter 1', 'Prologue', 'Part 1' will be detected automatically)..."
              className="w-full resize-y rounded-md border border-[#292E39] bg-[#0D0F14] px-3.5 py-3 text-sm leading-relaxed text-[#F5F5F7] placeholder-[#9CA3AF]/60 transition-colors focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5">
            {pastedText && (
              <button
                type="button"
                onClick={() => {
                  setPastedText('');
                  setError('');
                  setPendingStory(null);
                }}
                className="rounded-md border border-[#292E39] bg-transparent px-3.5 py-2 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:text-[#F5F5F7]"
              >
                Clear Text
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#7C3AED] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <Upload className="h-4 w-4" />
              <span>Import Story</span>
            </button>
          </div>
        </form>
      )}

      {/* Confirmation prompt before replacing an existing story */}
      {pendingStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-replace-heading"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="space-y-1">
              <h4
                id="confirm-replace-heading"
                className="text-sm font-semibold text-[#F5F5F7]"
              >
                Replace existing story?
              </h4>
              <p className="text-xs leading-relaxed text-[#9CA3AF]">
                Importing <span className="font-medium text-[#F5F5F7]">{pendingStory.originalFileName}</span>{' '}
                ({pendingStory.chapters.length}{' '}
                {pendingStory.chapters.length === 1 ? 'chapter' : 'chapters'},{' '}
                {pendingStory.wordCount.toLocaleString()} words) will replace your current story and any chapter edits in this project.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingStory(null)}
              className="rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:text-[#F5F5F7]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => commitStory(pendingStory)}
              className="rounded-md bg-[#8B5CF6] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED]"
            >
              Confirm Replace
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
