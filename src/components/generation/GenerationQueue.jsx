import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';

const JOB_STATUS_BADGE = {
  pending: {
    label: 'Pending',
    classes: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  },
  queued: {
    label: 'Queued',
    classes: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  },
  generating: {
    label: 'Generating',
    classes: 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#C4B5FD]',
  },
  completed: {
    label: 'Completed',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  failed: {
    label: 'Failed',
    classes: 'border-red-500/40 bg-red-500/10 text-red-300',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  },
};

export default function GenerationQueue({
  queueState,
  onPauseQueue,
  onResumeQueue,
  onCancelJob,
  onRetryJob,
}) {
  const jobs = queueState?.jobs || [];
  if (jobs.length === 0) return null;

  const activeJobs = jobs.filter(
    (j) =>
      j.status === 'pending' ||
      j.status === 'queued' ||
      j.status === 'generating',
  );
  const completedCount = jobs.filter((j) => j.status === 'completed').length;
  const failedCount = jobs.filter((j) => j.status === 'failed').length;
  const progressPct = Math.round((completedCount / jobs.length) * 100);

  return (
    <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-[#F5F5F7]">
              Generation Queue
            </h4>
            <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
              {completedCount}/{jobs.length} completed
              {failedCount > 0 ? ` • ${failedCount} failed` : ''}
            </span>
          </div>
          <div className="h-1.5 w-60 overflow-hidden rounded-full bg-[#11141B]">
            <div
              className="h-full rounded-full bg-[#8B5CF6] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {activeJobs.length > 0 && (
          <div className="flex items-center gap-2">
            {queueState.paused ? (
              <button
                type="button"
                onClick={onResumeQueue}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7C3AED]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Resume Queue</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPauseQueue}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#3A4150]"
              >
                <Pause className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>Pause Queue</span>
              </button>
            )}
          </div>
        )}
      </div>

      <ul className="max-h-56 divide-y divide-[#292E39]/70 overflow-y-auto rounded-md border border-[#292E39] bg-[#11141B]">
        {jobs.map((job) => {
          const badge = JOB_STATUS_BADGE[job.status] || JOB_STATUS_BADGE.pending;
          const canCancel =
            job.status === 'pending' ||
            job.status === 'queued' ||
            job.status === 'generating';
          const canRetry =
            job.status === 'failed' || job.status === 'cancelled';

          return (
            <li
              key={job.jobId}
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  {job.status === 'generating' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
                  ) : job.status === 'completed' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : job.status === 'failed' ? (
                    <AlertCircle className="h-3.5 w-3.5 text-red-400" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-[#9CA3AF]" />
                  )}
                  <span className="font-medium text-[#F5F5F7]">
                    Panel #{job.sequenceNumber}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.classes}`}
                  >
                    {badge.label}
                  </span>
                  <span className="text-[11px] text-[#9CA3AF]">
                    ({job.panelId})
                  </span>
                </div>
                {job.error && (
                  <p className="text-[11px] text-red-300">{job.error}</p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancelJob(job.jobId)}
                    className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#171B24] px-2 py-1 text-[11px] text-[#9CA3AF] hover:border-red-500/40 hover:text-red-300"
                  >
                    <XCircle className="h-3 w-3" />
                    <span>Cancel</span>
                  </button>
                )}
                {canRetry && (
                  <button
                    type="button"
                    onClick={() => onRetryJob(job.jobId)}
                    className="inline-flex items-center gap-1 rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-1 text-[11px] text-[#C4B5FD] hover:bg-[#8B5CF6]/25"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
