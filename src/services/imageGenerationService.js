import { getReferenceImageBlob } from './referenceImageStorage.js';

const ARTWORK_KEY_PREFIX = 'panelforge_artwork_';
const ARTWORK_VERSION = 1;

const API_BASE_URL =
  import.meta?.env?.VITE_API_BASE_URL ||
  (import.meta?.env?.DEV ? '' : 'http://localhost:5000');

export function resolveGeneratedImageUrl(imageUrl) {
  if (!imageUrl) return '';
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${API_BASE_URL}${imageUrl}`;
}

export function getDefaultArtDirection(format = 'manga') {
  if (format === 'manhwa') {
    return {
      presetName: 'Manhwa Webtoon Default',
      artStyle: 'Korean Webtoon Digital Painting',
      lineworkDetail: 'clean',
      colorMode: 'full-color',
      backgroundDetail: 'detailed',
      characterRenderingStyle: 'Clean cel-shaded manhwa line art',
      aspectRatio: '3:4',
      imageQuality: '1K',
    };
  }

  return {
    presetName: 'Manga Ink Default',
    artStyle: 'Japanese Manga Ink & Screentone',
    lineworkDetail: 'balanced',
    colorMode: 'black-and-white',
    backgroundDetail: 'balanced',
    characterRenderingStyle: 'Expressive black-and-white manga line art',
    aspectRatio: '3:4',
    imageQuality: '1K',
  };
}

export function getDefaultGenerationSettings(format = 'manga') {
  return {
    variationsPerPanel: 1,
    aspectRatio: '3:4',
    quality: '1K',
    maxJobsLimit: 12,
    useReferenceImages: true,
    artDirection: getDefaultArtDirection(format),
  };
}

function getStorageKey(projectId) {
  return `${ARTWORK_KEY_PREFIX}${projectId}`;
}

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function createEmptyArtworkRecord(projectId, storyId, format) {
  return {
    version: ARTWORK_VERSION,
    projectId,
    storyId,
    format,
    settings: getDefaultGenerationSettings(format),
    customPresets: [],
    panels: {},
    updatedAt: new Date().toISOString(),
  };
}

export function getProjectArtworkData(projectId, expectedStoryId, format = 'manga') {
  if (!projectId) return null;
  const storage = getStorage();
  if (!storage) return createEmptyArtworkRecord(projectId, expectedStoryId, format);

  try {
    const raw = storage.getItem(getStorageKey(projectId));
    if (!raw) {
      return createEmptyArtworkRecord(projectId, expectedStoryId, format);
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.projectId !== projectId) {
      return createEmptyArtworkRecord(projectId, expectedStoryId, format);
    }
    if (expectedStoryId && parsed.storyId && parsed.storyId !== expectedStoryId) {
      return createEmptyArtworkRecord(projectId, expectedStoryId, format);
    }

    const defaults = getDefaultGenerationSettings(format);
    return {
      version: parsed.version || ARTWORK_VERSION,
      projectId,
      storyId: expectedStoryId || parsed.storyId || '',
      format: parsed.format || format,
      settings: {
        ...defaults,
        ...(parsed.settings || {}),
        artDirection: {
          ...defaults.artDirection,
          ...(parsed.settings?.artDirection || {}),
        },
      },
      customPresets: Array.isArray(parsed.customPresets)
        ? parsed.customPresets
        : [],
      panels:
        parsed.panels && typeof parsed.panels === 'object' ? parsed.panels : {},
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return createEmptyArtworkRecord(projectId, expectedStoryId, format);
  }
}

export function saveProjectArtworkData(record) {
  if (!record?.projectId) {
    throw new Error('Project ID is required to save artwork metadata.');
  }
  const storage = getStorage();
  if (!storage) return record;

  const payload = {
    ...record,
    version: ARTWORK_VERSION,
    updatedAt: new Date().toISOString(),
  };

  storage.setItem(getStorageKey(record.projectId), JSON.stringify(payload));
  return payload;
}

export function updateGenerationSettings(projectId, storyId, format, nextSettings) {
  const current = getProjectArtworkData(projectId, storyId, format);
  return saveProjectArtworkData({
    ...current,
    storyId,
    format,
    settings: nextSettings,
  });
}

export function saveCustomArtPreset(projectId, storyId, format, preset) {
  const current = getProjectArtworkData(projectId, storyId, format);
  const filtered = (current.customPresets || []).filter(
    (p) => p.presetName.toLowerCase() !== preset.presetName.toLowerCase(),
  );
  return saveProjectArtworkData({
    ...current,
    storyId,
    format,
    customPresets: [...filtered, preset],
  });
}

export function recordCompletedJobVersions(projectId, storyId, format, job) {
  if (!job?.panelId || !Array.isArray(job.versions) || job.versions.length === 0) {
    return getProjectArtworkData(projectId, storyId, format);
  }

  const current = getProjectArtworkData(projectId, storyId, format);
  const existingPanel = current.panels[job.panelId] || {
    activeVersionId: null,
    approvedVersionId: null,
    versions: [],
  };

  const existingIds = new Set(existingPanel.versions.map((v) => v.versionId));
  const newVersions = job.versions.filter((v) => !existingIds.has(v.versionId));
  if (newVersions.length === 0) {
    return current;
  }

  const combinedVersions = [...newVersions, ...existingPanel.versions];
  // Never silently replace an approved or user-selected active version
  const nextActiveId =
    existingPanel.activeVersionId || combinedVersions[0]?.versionId || null;

  return saveProjectArtworkData({
    ...current,
    storyId,
    format,
    panels: {
      ...current.panels,
      [job.panelId]: {
        ...existingPanel,
        activeVersionId: nextActiveId,
        versions: combinedVersions,
      },
    },
  });
}

export function setActivePanelVersion(
  projectId,
  storyId,
  format,
  panelId,
  versionId,
) {
  const current = getProjectArtworkData(projectId, storyId, format);
  const panelMeta = current.panels[panelId];
  if (!panelMeta) return current;

  return saveProjectArtworkData({
    ...current,
    panels: {
      ...current.panels,
      [panelId]: {
        ...panelMeta,
        activeVersionId: versionId,
      },
    },
  });
}

export function toggleApprovePanelVersion(
  projectId,
  storyId,
  format,
  panelId,
  versionId,
) {
  const current = getProjectArtworkData(projectId, storyId, format);
  const panelMeta = current.panels[panelId];
  if (!panelMeta) return current;

  const isAlreadyApproved = panelMeta.approvedVersionId === versionId;

  return saveProjectArtworkData({
    ...current,
    panels: {
      ...current.panels,
      [panelId]: {
        ...panelMeta,
        activeVersionId: versionId,
        approvedVersionId: isAlreadyApproved ? null : versionId,
      },
    },
  });
}

export function deleteArtworkByProjectId(projectId) {
  if (!projectId) return;
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(getStorageKey(projectId));
    } catch {
      // Ignore storage error
    }
  }

  if (typeof fetch === 'function') {
    fetch(`${API_BASE_URL}/api/images/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    }).catch(() => {
      // Ignore offline backend errors during local deletion
    });
  }
}

async function blobToBase64(blob) {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const commaIndex = result.indexOf(',');
        resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
      };
      reader.onerror = () =>
        reject(reader.error || new Error('Failed to read image blob.'));
      reader.readAsDataURL(blob);
    });
  }
  const arrayBuffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function loadReferenceImageBase64(imgMeta) {
  if (!imgMeta) return null;

  if (imgMeta.base64Data) {
    return {
      base64Data: imgMeta.base64Data,
      mimeType: imgMeta.mimeType || 'image/png',
    };
  }

  if (imgMeta.imageId) {
    try {
      const blob = await getReferenceImageBlob(imgMeta.imageId);
      if (blob) {
        const base64Data = await blobToBase64(blob);
        return {
          base64Data,
          mimeType: blob.type || imgMeta.mimeType || 'image/png',
        };
      }
    } catch {
      // Fallback to backend imageUrl when not present in IndexedDB
    }
  }

  if (imgMeta.imageUrl && typeof fetch === 'function') {
    try {
      const resolvedUrl = resolveGeneratedImageUrl(imgMeta.imageUrl);
      const res = await fetch(resolvedUrl);
      if (!res.ok) return null;
      const contentType =
        res.headers?.get?.('content-type') || imgMeta.mimeType || 'image/png';
      const blob = await res.blob();
      const base64Data = await blobToBase64(blob);
      return {
        base64Data,
        mimeType: blob.type || contentType,
      };
    } catch {
      return null;
    }
  }

  return null;
}

export async function resolveReferenceImagesForPanel(panel, characterBible) {
  const refs = [];

  for (const charRef of panel.charactersPresent || []) {
    const bibleEntry = (characterBible || []).find(
      (c) => c.characterId === charRef.characterId,
    );
    if (!bibleEntry?.referenceImages?.length) continue;

    // Only approved character reference images may guide panel generation
    const approvedRefs = bibleEntry.referenceImages.filter(
      (img) => img.approved !== false,
    );
    if (approvedRefs.length === 0) continue;

    // Prioritize primary reference image, plus up to 1 additional view per character
    const sorted = [...approvedRefs].sort(
      (a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)),
    );

    for (const imgMeta of sorted.slice(0, 2)) {
      try {
        const loaded = await loadReferenceImageBase64(imgMeta);
        if (!loaded?.base64Data) continue;
        refs.push({
          imageId: imgMeta.imageId,
          characterId: bibleEntry.characterId,
          canonicalName: bibleEntry.canonicalName,
          label: imgMeta.label || 'Front View',
          notes: imgMeta.notes || '',
          mimeType: loaded.mimeType || 'image/png',
          base64Data: loaded.base64Data,
        });
      } catch {
        // Skip unreadable image cleanly
      }
    }
  }

  return refs;
}

export async function checkImageProviderHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/images/health`);
    if (!res.ok) {
      return { reachable: false, configured: false };
    }
    const data = await res.json();
    return {
      reachable: true,
      ...(data.image || {}),
    };
  } catch {
    return { reachable: false, configured: false };
  }
}

export async function enqueueImageGeneration(payload) {
  const res = await fetch(`${API_BASE_URL}/api/images/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to enqueue image generation.');
  }
  return data;
}

export async function enqueueCharacterReferenceGeneration(payload) {
  const res = await fetch(`${API_BASE_URL}/api/images/character-reference`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error || 'Failed to enqueue character reference generation.',
    );
  }
  return data;
}

export async function fetchImageQueue(projectId) {
  const res = await fetch(
    `${API_BASE_URL}/api/images/queue/${encodeURIComponent(projectId)}`,
  );
  if (!res.ok) {
    throw new Error('Failed to fetch generation queue.');
  }
  return res.json();
}

export async function pauseImageQueue(projectId) {
  const res = await fetch(
    `${API_BASE_URL}/api/images/queue/${encodeURIComponent(projectId)}/pause`,
    { method: 'POST' },
  );
  return res.json();
}

export async function resumeImageQueue(projectId) {
  const res = await fetch(
    `${API_BASE_URL}/api/images/queue/${encodeURIComponent(projectId)}/resume`,
    { method: 'POST' },
  );
  return res.json();
}

export async function cancelImageJob(jobId) {
  const res = await fetch(
    `${API_BASE_URL}/api/images/jobs/${encodeURIComponent(jobId)}/cancel`,
    { method: 'POST' },
  );
  return res.json();
}

export async function retryImageJob(jobId) {
  const res = await fetch(
    `${API_BASE_URL}/api/images/jobs/${encodeURIComponent(jobId)}/retry`,
    { method: 'POST' },
  );
  return res.json();
}

export { ARTWORK_KEY_PREFIX };
