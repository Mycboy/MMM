import { z } from 'zod';

export const ASPECT_RATIOS = ['3:4', '2:3', '1:1', '4:3', '9:16', '16:9'];
export const IMAGE_QUALITIES = ['512', '1K', '2K'];
export const COLOR_MODES = [
  'black-and-white',
  'monochrome-screentone',
  'full-color',
  'muted-color',
];

export const artDirectionSchema = z.object({
  presetName: z.string().trim().default('Studio Default'),
  artStyle: z.string().trim().default('Traditional Manga Ink'),
  lineworkDetail: z.enum(['clean', 'balanced', 'intricate']).default('balanced'),
  colorMode: z.enum(COLOR_MODES).default('black-and-white'),
  backgroundDetail: z
    .enum(['minimal', 'balanced', 'detailed'])
    .default('balanced'),
  characterRenderingStyle: z
    .string()
    .trim()
    .default('Expressive manga/manhwa line art'),
  aspectRatio: z.enum(ASPECT_RATIOS).default('3:4'),
  imageQuality: z.enum(IMAGE_QUALITIES).default('1K'),
});

export const generationSettingsSchema = z.object({
  variationsPerPanel: z.number().int().min(1).max(3).default(1),
  aspectRatio: z.enum(ASPECT_RATIOS).default('3:4'),
  quality: z.enum(IMAGE_QUALITIES).default('1K'),
  maxJobsLimit: z.number().int().min(1).max(30).default(12),
  useReferenceImages: z.boolean().default(true),
  artDirection: artDirectionSchema.default({}),
});

export const referenceImageInputSchema = z.object({
  imageId: z.string().min(1),
  characterId: z.string().min(1),
  canonicalName: z.string().min(1),
  label: z.string().default('Front View'),
  notes: z.string().optional().default(''),
  mimeType: z
    .enum(['image/png', 'image/jpeg', 'image/webp'])
    .default('image/png'),
  base64Data: z.string().min(1),
});

export const panelJobInputSchema = z.object({
  panel: z.object({
    panelId: z.string().trim().min(1),
    sceneId: z.string().trim().min(1),
    chapterId: z.string().trim().min(1),
    sequenceNumber: z.number().int().positive(),
    storyEvent: z.string().trim().min(1),
    visualDescription: z.string().trim().min(1),
    charactersPresent: z.array(z.any()).default([]),
    environmentAndBackground: z.string().optional().default('Not established'),
    cameraAngle: z.string().optional().default('eye-level'),
    shotType: z.string().optional().default('medium shot'),
    composition: z.string().optional().default('Balanced framing'),
    lightingAndAtmosphere: z.string().optional().default('Not established'),
    transitionToNext: z.string().optional().default(''),
    sourcePassage: z.string().optional().default(''),
  }),
  previousPanelTransition: z.string().optional().default(''),
  referenceImages: z.array(referenceImageInputSchema).default([]),
});

export const enqueueGenerationRequestSchema = z.object({
  projectId: z.string().trim().min(1, 'projectId is required.'),
  storyId: z.string().trim().min(1, 'storyId is required.'),
  format: z.enum(['manga', 'manhwa']),
  characterBible: z.array(z.any()).default([]),
  settings: generationSettingsSchema.default({}),
  regenerate: z.boolean().default(false),
  completedPanelIds: z.array(z.string()).default([]),
  items: z.array(panelJobInputSchema).min(1, 'At least one panel is required.'),
});
