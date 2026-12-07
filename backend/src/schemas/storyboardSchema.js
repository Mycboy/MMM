import { z } from 'zod';

export const SHOT_TYPES = [
  'extreme wide shot',
  'wide shot',
  'full-body shot',
  'medium shot',
  'close-up',
  'extreme close-up',
  'over-the-shoulder shot',
  'low-angle shot',
  'high-angle shot',
  "bird's-eye view",
  'dutch angle',
  'pov shot',
];

export const BUBBLE_TYPES = [
  'normal speech',
  'thought',
  'shout',
  'whisper',
  'narration box',
  'sound effect',
];

export const DETAIL_LEVELS = ['concise', 'balanced', 'detailed'];
export const DENSITY_LEVELS = ['low', 'medium', 'high'];
export const EMPHASIS_LEVELS = [
  'balanced',
  'action-focused',
  'emotion-focused',
];
export const DIALOGUE_HANDLING_MODES = [
  'preserve-all',
  'prioritize-important',
];

const nonEmptyOrNotEstablished = z
  .string()
  .nullable()
  .optional()
  .transform((val) => (val && val.trim() ? val.trim() : 'Not established'));

export const storyboardSettingsSchema = z.object({
  detail: z.enum(DETAIL_LEVELS).default('balanced'),
  density: z.enum(DENSITY_LEVELS).default('medium'),
  emphasis: z.enum(EMPHASIS_LEVELS).default('balanced'),
  dialogueHandling: z.enum(DIALOGUE_HANDLING_MODES).default('preserve-all'),
});

export const characterBibleEntrySchema = z.object({
  characterId: z.string().min(1),
  canonicalName: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  visualIdentity: z
    .object({
      face: z.string().optional().default(''),
      eyes: z.string().optional().default(''),
      hair: z.string().optional().default(''),
      body: z.string().optional().default(''),
      distinctiveFeatures: z.array(z.string()).default([]),
    })
    .default({}),
  defaultOutfit: z
    .object({
      description: z.string().optional().default(''),
      accessories: z.array(z.string()).default([]),
    })
    .default({}),
  approved: z.boolean().default(false),
});

export const panelCharacterRefSchema = z.object({
  characterId: z.string().min(1).default('unresolved'),
  canonicalName: z.string().min(1),
  action: nonEmptyOrNotEstablished,
  facialExpression: nonEmptyOrNotEstablished,
  bodyPose: nonEmptyOrNotEstablished,
  outfitOverride: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val && val.trim() ? val.trim() : 'default')),
  approved: z.boolean().default(false),
});

export const panelDialogueItemSchema = z.object({
  id: z.string().optional(),
  text: z.string().min(1),
  speakerCharacterId: z.string().min(1).default('unresolved'),
  speakerName: z.string().min(1).default('Unresolved'),
  panelId: z.string().min(1),
  sourceReference: z.string().min(1),
  bubbleType: z.enum(BUBBLE_TYPES).default('normal speech'),
});

export const storyboardPanelSchema = z.object({
  panelId: z.string().min(1),
  sceneId: z.string().min(1),
  chapterId: z.string().min(1),
  sequenceNumber: z.number().int().positive(),
  storyEvent: z.string().min(1),
  visualDescription: z.string().min(1),
  charactersPresent: z.array(panelCharacterRefSchema).default([]),
  characterActions: z.array(z.string()).default([]),
  facialExpressions: z.array(z.string()).default([]),
  bodyPoses: z.array(z.string()).default([]),
  environmentAndBackground: nonEmptyOrNotEstablished,
  cameraAngle: nonEmptyOrNotEstablished,
  shotType: z.enum(SHOT_TYPES).default('medium shot'),
  composition: nonEmptyOrNotEstablished,
  lightingAndAtmosphere: nonEmptyOrNotEstablished,
  dialogueItems: z.array(panelDialogueItemSchema).default([]),
  dialogue: z.array(z.string()).default([]),
  narration: z.array(z.string()).default([]),
  soundEffects: z.array(z.string()).default([]),
  transitionToNext: nonEmptyOrNotEstablished,
  sourcePassage: z.string().min(1),
  sourceReference: z.string().min(1),
  generationStatus: z
    .enum(['generated', 'edited', 'regenerated'])
    .default('generated'),
});

export const sceneStoryboardOutputSchema = z.object({
  sceneId: z.string().min(1),
  chapterId: z.string().min(1),
  format: z.enum(['manga', 'manhwa']),
  panels: z.array(storyboardPanelSchema).min(1),
  omissionsNote: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val && val.trim() ? val.trim() : 'None')),
  generationStatus: z.literal('completed'),
});

export const sceneInputSchema = z.object({
  sceneId: z.string().trim().min(1),
  sceneTitle: z.string().trim().min(1),
  location: z.string().optional().default('Not established'),
  time: z.string().optional().default('Not established'),
  environment: z.string().optional().default('Not established'),
  charactersPresent: z.array(z.string()).default([]),
  events: z.array(z.string()).default([]),
  emotionalTone: z.string().optional().default('Not established'),
  startPosition: z.number().int().nonnegative().default(0),
  endPosition: z.number().int().nonnegative().default(0),
  sourcePassage: z.string().trim().min(1),
});

export const generateSceneStoryboardRequestSchema = z.object({
  projectId: z.string().trim().min(1, 'projectId is required.'),
  storyId: z.string().trim().min(1, 'storyId is required.'),
  format: z.enum(['manga', 'manhwa']),
  chapter: z.object({
    id: z.string().trim().min(1),
    title: z.string().trim().min(1),
    content: z.string().trim().min(1),
  }),
  scene: sceneInputSchema,
  sceneEvents: z.array(z.any()).default([]),
  sceneDialogues: z.array(z.any()).default([]),
  characterBible: z.array(characterBibleEntrySchema).default([]),
  settings: storyboardSettingsSchema.default({}),
});

export const regeneratePanelRequestSchema = z.object({
  projectId: z.string().trim().min(1),
  storyId: z.string().trim().min(1),
  format: z.enum(['manga', 'manhwa']),
  chapter: z.object({
    id: z.string().trim().min(1),
    title: z.string().trim().min(1),
    content: z.string().trim().min(1),
  }),
  scene: sceneInputSchema,
  characterBible: z.array(characterBibleEntrySchema).default([]),
  settings: storyboardSettingsSchema.default({}),
  targetPanel: storyboardPanelSchema,
  instruction: z.string().optional().default(''),
});

const PANEL_JSON_PROPERTIES = {
  panelId: { type: 'string' },
  sceneId: { type: 'string' },
  chapterId: { type: 'string' },
  sequenceNumber: { type: 'integer' },
  storyEvent: { type: 'string' },
  visualDescription: { type: 'string' },
  charactersPresent: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        characterId: { type: 'string' },
        canonicalName: { type: 'string' },
        action: { type: 'string', nullable: true },
        facialExpression: { type: 'string', nullable: true },
        bodyPose: { type: 'string', nullable: true },
        outfitOverride: { type: 'string', nullable: true },
        approved: { type: 'boolean' },
      },
      required: [
        'characterId',
        'canonicalName',
        'action',
        'facialExpression',
        'bodyPose',
        'outfitOverride',
        'approved',
      ],
    },
  },
  characterActions: { type: 'array', items: { type: 'string' } },
  facialExpressions: { type: 'array', items: { type: 'string' } },
  bodyPoses: { type: 'array', items: { type: 'string' } },
  environmentAndBackground: { type: 'string', nullable: true },
  cameraAngle: { type: 'string', nullable: true },
  shotType: { type: 'string', enum: SHOT_TYPES },
  composition: { type: 'string', nullable: true },
  lightingAndAtmosphere: { type: 'string', nullable: true },
  dialogueItems: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        speakerCharacterId: { type: 'string' },
        speakerName: { type: 'string' },
        panelId: { type: 'string' },
        sourceReference: { type: 'string' },
        bubbleType: { type: 'string', enum: BUBBLE_TYPES },
      },
      required: [
        'text',
        'speakerCharacterId',
        'speakerName',
        'panelId',
        'sourceReference',
        'bubbleType',
      ],
    },
  },
  dialogue: { type: 'array', items: { type: 'string' } },
  narration: { type: 'array', items: { type: 'string' } },
  soundEffects: { type: 'array', items: { type: 'string' } },
  transitionToNext: { type: 'string', nullable: true },
  sourcePassage: { type: 'string' },
  sourceReference: { type: 'string' },
  generationStatus: {
    type: 'string',
    enum: ['generated', 'edited', 'regenerated'],
  },
};

const PANEL_REQUIRED_FIELDS = Object.keys(PANEL_JSON_PROPERTIES);

export const SCENE_STORYBOARD_JSON_SCHEMA = {
  type: 'object',
  properties: {
    sceneId: { type: 'string' },
    chapterId: { type: 'string' },
    format: { type: 'string', enum: ['manga', 'manhwa'] },
    omissionsNote: { type: 'string', nullable: true },
    generationStatus: { type: 'string', enum: ['completed'] },
    panels: {
      type: 'array',
      items: {
        type: 'object',
        properties: PANEL_JSON_PROPERTIES,
        required: PANEL_REQUIRED_FIELDS,
      },
    },
  },
  required: [
    'sceneId',
    'chapterId',
    'format',
    'omissionsNote',
    'generationStatus',
    'panels',
  ],
};

export const SINGLE_PANEL_JSON_SCHEMA = {
  type: 'object',
  properties: PANEL_JSON_PROPERTIES,
  required: PANEL_REQUIRED_FIELDS,
};
