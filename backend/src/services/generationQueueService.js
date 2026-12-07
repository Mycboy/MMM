import crypto from 'node:crypto';
import { executePanelArtworkGeneration } from './imageGenerationService.js';
import { executeCharacterReferenceGeneration } from './characterReferenceService.js';

export const JOB_STATUSES = {
  PENDING: 'pending',
  QUEUED: 'queued',
  GENERATING: 'generating',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
};

const DEFAULT_CONCURRENCY = 1;
const MAX_TRANSIENT_RETRIES = 2;
const BASE_BACKOFF_MS = 1200;

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createGenerationQueueService({
  concurrency = DEFAULT_CONCURRENCY,
  baseBackoffMs = BASE_BACKOFF_MS,
  executor = executePanelArtworkGeneration,
} = {}) {
  const jobsById = new Map();
  const projectPaused = new Map();
  let activeCount = 0;

  const getPublicJob = (job) => ({
    jobId: job.jobId,
    jobType: job.jobType || 'panel',
    projectId: job.projectId,
    storyId: job.storyId,
    chapterId: job.chapterId,
    sceneId: job.sceneId,
    panelId: job.panelId,
    characterId: job.characterId || null,
    viewType: job.viewType || null,
    sequenceNumber: job.sequenceNumber,
    status: job.status,
    attempts: job.attempts,
    error: job.error,
    versions: job.versions || [],
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  });

  const processNext = () => {
    while (activeCount < concurrency) {
      const nextJob = Array.from(jobsById.values()).find(
        (job) =>
          (job.status === JOB_STATUSES.QUEUED ||
            job.status === JOB_STATUSES.PENDING) &&
          !projectPaused.get(job.projectId),
      );

      if (!nextJob) break;

      activeCount += 1;
      runJob(nextJob).finally(() => {
        activeCount -= 1;
        processNext();
      });
    }
  };

  const runJob = async (job) => {
    if (job.status === JOB_STATUSES.CANCELLED) return;

    job.status = JOB_STATUSES.GENERATING;
    job.updatedAt = new Date().toISOString();

    for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
      if (job.status === JOB_STATUSES.CANCELLED) {
        return;
      }

      job.attempts = attempt + 1;

      try {
        const runFn = job.executor || executor;
        const versions = await runFn(job.payload);
        if (job.status === JOB_STATUSES.CANCELLED) {
          return;
        }
        job.versions = versions;
        job.status = JOB_STATUSES.COMPLETED;
        job.error = null;
        job.updatedAt = new Date().toISOString();
        return;
      } catch (error) {
        const isRetryable = Boolean(error?.retryable);
        if (
          isRetryable &&
          attempt < MAX_TRANSIENT_RETRIES &&
          job.status !== JOB_STATUSES.CANCELLED
        ) {
          await delay(baseBackoffMs * 2 ** attempt);
          continue;
        }

        if (job.status !== JOB_STATUSES.CANCELLED) {
          job.status = JOB_STATUSES.FAILED;
          job.error = error?.message || 'Artwork generation failed.';
          job.updatedAt = new Date().toISOString();
        }
        return;
      }
    }
  };

  const enqueueBatch = ({
    projectId,
    storyId,
    format,
    characterBible,
    settings,
    regenerate,
    completedPanelIds,
    items,
  }) => {
    const maxLimit = settings?.maxJobsLimit || 12;
    if (items.length > maxLimit) {
      const err = new Error(
        `Batch exceeds the configured generation limit (${maxLimit} panels max per request). Increase the limit in Generation Settings or select fewer panels.`,
      );
      err.statusCode = 400;
      err.code = 'GENERATION_LIMIT_EXCEEDED';
      throw err;
    }

    const completedSet = new Set(completedPanelIds || []);
    const enqueued = [];
    const skipped = [];

    for (const item of items) {
      const panelId = item.panel.panelId;

      if (!regenerate && completedSet.has(panelId)) {
        skipped.push({ panelId, reason: 'already_completed' });
        continue;
      }

      // Prevent duplicate active jobs from repeated clicks
      const existingActive = Array.from(jobsById.values()).find(
        (job) =>
          job.projectId === projectId &&
          job.panelId === panelId &&
          (job.status === JOB_STATUSES.PENDING ||
            job.status === JOB_STATUSES.QUEUED ||
            job.status === JOB_STATUSES.GENERATING),
      );

      if (existingActive) {
        skipped.push({
          panelId,
          reason: 'already_queued',
          jobId: existingActive.jobId,
        });
        continue;
      }

      const now = new Date().toISOString();
      const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const job = {
        jobId,
        projectId,
        storyId,
        chapterId: item.panel.chapterId,
        sceneId: item.panel.sceneId,
        panelId,
        sequenceNumber: item.panel.sequenceNumber,
        status: JOB_STATUSES.QUEUED,
        attempts: 0,
        error: null,
        versions: [],
        createdAt: now,
        updatedAt: now,
        payload: {
          projectId,
          storyId,
          format,
          panel: item.panel,
          previousPanelTransition: item.previousPanelTransition || '',
          characterBible,
          referenceImages: item.referenceImages || [],
          settings,
        },
      };

      jobsById.set(jobId, job);
      enqueued.push(getPublicJob(job));
    }

    processNext();

    return {
      enqueued,
      skipped,
      paused: Boolean(projectPaused.get(projectId)),
    };
  };

  const getProjectQueue = (projectId) => {
    const jobs = Array.from(jobsById.values())
      .filter((job) => job.projectId === projectId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(getPublicJob);

    return {
      projectId,
      paused: Boolean(projectPaused.get(projectId)),
      jobs,
    };
  };

  const pauseProjectQueue = (projectId) => {
    projectPaused.set(projectId, true);
    return getProjectQueue(projectId);
  };

  const resumeProjectQueue = (projectId) => {
    projectPaused.set(projectId, false);
    processNext();
    return getProjectQueue(projectId);
  };

  const cancelJob = (jobId) => {
    const job = jobsById.get(jobId);
    if (!job) return null;

    if (
      job.status === JOB_STATUSES.PENDING ||
      job.status === JOB_STATUSES.QUEUED ||
      job.status === JOB_STATUSES.GENERATING
    ) {
      job.status = JOB_STATUSES.CANCELLED;
      job.error = 'Cancelled by user.';
      job.updatedAt = new Date().toISOString();
    }

    return getPublicJob(job);
  };

  const retryJob = (jobId) => {
    const job = jobsById.get(jobId);
    if (!job) return null;

    if (
      job.status === JOB_STATUSES.FAILED ||
      job.status === JOB_STATUSES.CANCELLED
    ) {
      job.status = JOB_STATUSES.QUEUED;
      job.error = null;
      job.attempts = 0;
      job.updatedAt = new Date().toISOString();
      processNext();
    }

    return getPublicJob(job);
  };

  const clearProjectQueue = (projectId) => {
    for (const [id, job] of jobsById.entries()) {
      if (job.projectId === projectId) {
        if (job.status === JOB_STATUSES.GENERATING) {
          job.status = JOB_STATUSES.CANCELLED;
        }
        jobsById.delete(id);
      }
    }
    projectPaused.delete(projectId);
  };

  const enqueueCharacterReferenceJob = (
    input,
    customExecutor = executeCharacterReferenceGeneration,
  ) => {
    const { projectId, storyId, character, viewType } = input;
    const dedupeKey = `${character.characterId}:${viewType}`;

    const activeJobsForProject = Array.from(jobsById.values()).filter(
      (job) =>
        job.projectId === projectId &&
        (job.status === JOB_STATUSES.PENDING ||
          job.status === JOB_STATUSES.QUEUED ||
          job.status === JOB_STATUSES.GENERATING),
    );

    if (activeJobsForProject.length >= 12) {
      const err = new Error(
        'Generation queue limit reached (12 active jobs max). Wait for current jobs to finish or cancel queued jobs.',
      );
      err.statusCode = 400;
      err.code = 'GENERATION_LIMIT_EXCEEDED';
      throw err;
    }

    const duplicate = activeJobsForProject.find(
      (job) =>
        job.jobType === 'character-reference' &&
        `${job.characterId}:${job.viewType}` === dedupeKey,
    );

    if (duplicate) {
      return {
        enqueued: [],
        skipped: [
          {
            characterId: character.characterId,
            viewType,
            reason: 'already_queued',
            jobId: duplicate.jobId,
          },
        ],
        paused: Boolean(projectPaused.get(projectId)),
      };
    }

    const now = new Date().toISOString();
    const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const job = {
      jobId,
      jobType: 'character-reference',
      projectId,
      storyId: storyId || '',
      chapterId: 'character-bible',
      sceneId: viewType,
      panelId: character.characterId,
      characterId: character.characterId,
      viewType,
      sequenceNumber: 1,
      status: JOB_STATUSES.QUEUED,
      attempts: 0,
      error: null,
      versions: [],
      createdAt: now,
      updatedAt: now,
      executor: customExecutor,
      payload: input,
    };

    jobsById.set(jobId, job);
    processNext();

    return {
      enqueued: [getPublicJob(job)],
      skipped: [],
      paused: Boolean(projectPaused.get(projectId)),
    };
  };

  return {
    enqueueBatch,
    enqueueCharacterReferenceJob,
    getProjectQueue,
    pauseProjectQueue,
    resumeProjectQueue,
    cancelJob,
    retryJob,
    clearProjectQueue,
  };
}

export const defaultGenerationQueue = createGenerationQueueService();
