import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { formatFileSize } from '../services/documentParser';

const ACCEPTED_TYPES =
  '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

export default function FileDropzone({
  selectedFile,
  isProcessing,
  progress,
  error,
  onFileSelect,
  onClearFile,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isProcessing) setIsDragging(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isProcessing) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isProcessing) return;

    const droppedFile = event.dataTransfer?.files?.[0];
    if (droppedFile) {
      onFileSelect(droppedFile);
    }
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    event.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors ${
          isDragging
            ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
            : 'border-[#292E39] bg-[#0D0F14]/70 hover:border-[#3A4150]'
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#292E39] bg-[#171B24] text-[#8B5CF6]">
          {isProcessing ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <UploadCloud className="h-5 w-5" />
          )}
        </div>

        <h3 className="mt-4 text-sm font-semibold text-[#F5F5F7]">
          {isProcessing
            ? 'Processing your manuscript...'
            : 'Drag and drop your story file here'}
        </h3>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
          Supported formats: <span className="text-[#F5F5F7]">PDF</span>{' '}
          (text-based), <span className="text-[#F5F5F7]">DOCX</span>, and{' '}
          <span className="text-[#F5F5F7]">TXT</span>.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          onChange={handleInputChange}
          disabled={isProcessing}
          className="hidden"
          aria-label="Upload novel or story file"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isProcessing}
          className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#292E39] bg-[#171B24] px-4 py-2 text-sm font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] hover:bg-[#1E2330] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>Browse Files</span>
        </button>
      </div>

      {/* Selected file card & progress */}
      {selectedFile && (
        <div className="rounded-lg border border-[#292E39] bg-[#11141B] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#292E39] bg-[#171B24] text-[#8B5CF6]">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#F5F5F7]">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-[#9CA3AF]">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>

            {!isProcessing && (
              <button
                type="button"
                onClick={onClearFile}
                aria-label="Remove document"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#171B24] px-2.5 py-1.5 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove document</span>
              </button>
            )}
          </div>

          {/* Progress bar & processing status */}
          {(isProcessing || progress.percent > 0) && !error && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-[#9CA3AF]">
                  {progress.percent === 100 && !isProcessing ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : null}
                  <span>{progress.stage || 'Preparing...'}</span>
                </span>
                <span className="font-medium text-[#F5F5F7]">
                  {progress.percent}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#171B24]">
                <div
                  className="h-full rounded-full bg-[#8B5CF6] transition-all duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
