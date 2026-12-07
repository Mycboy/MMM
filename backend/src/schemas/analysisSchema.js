import { z } from 'zod';

const nullableUnspecifiedString = z
  .string()
  .nullable()
  .optional()
  .transform((val) => (val && val.trim() ? val.trim() : 'not specified'));

const basisEnum = z.enum(['explicit', 'interpretation']);
const confidenceEnum = z.enum(['high', 'medium', 'low']);

export const personalityTraitSchema = z.object({
  trait: z.string().min(1),
  basis: basisEnum.default('interpretation'),
});

export const relationshipSchema = z.object({
  characterName: z.string().min(1),
  relationship: z.string().min(1),
  basis: basisEnum.default('explicit'),
});

export const characterSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  aliases: z.array(z.string().min(1)).default([]),
  gender: nullableUnspecifiedString,
  age: nullableUnspecifiedString,
  physicalAppearance: nullableUnspecifiedString,
  hairColorAndStyle: nullableUnspecifiedString,
  eyeColor: nullableUnspecifiedString,
  clothing: nullableUnspecifiedString,
  personalityTraits: z.array(personalityTraitSchema).default([]),
  abilitiesAndPowers: z.array(z.string().min(1)).default([]),
  relationships: z.array(relationshipSchema).default([]),
  roleInStory: nullableUnspecifiedString,
  roleBasis: basisEnum.default('interpretation'),
  firstAppearance: nullableUnspecifiedString,
  explicitFacts: z.array(z.string().min(1)).default([]),
  interpretations: z.array(z.string().min(1)).default([]),
  sourcePassage: z.string().min(1),
  confidenceLevel: confidenceEnum.default('medium'),
});

export const locationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().min(1),
  environment: nullableUnspecifiedString,
  weather: nullableUnspecifiedString,
  timeOfDay: nullableUnspecifiedString,
  importantObjects: z.array(z.string().min(1)).default([]),
  atmosphereAndMood: nullableUnspecifiedString,
  moodBasis: basisEnum.default('interpretation'),
  charactersPresent: z.array(z.string().min(1)).default([]),
  sourcePassage: z.string().min(1),
});

export const sceneSchema = z.object({
  sceneId: z.string().min(1),
  chapterId: z.string().min(1),
  sceneTitle: z.string().min(1),
  location: nullableUnspecifiedString,
  time: nullableUnspecifiedString,
  charactersPresent: z.array(z.string().min(1)).default([]),
  events: z.array(z.string().min(1)).default([]),
  emotionalTone: nullableUnspecifiedString,
  toneBasis: basisEnum.default('interpretation'),
  environment: nullableUnspecifiedString,
  startPosition: z.number().int().nonnegative(),
  endPosition: z.number().int().nonnegative(),
  sourcePassage: z.string().min(1),
});

export const eventSchema = z.object({
  id: z.string().optional(),
  order: z.number().int().positive().optional(),
  description: z.string().min(1),
  charactersInvolved: z.array(z.string().min(1)).default([]),
  location: nullableUnspecifiedString,
  action: z.string().min(1),
  emotionalSignificance: nullableUnspecifiedString,
  significanceBasis: basisEnum.default('interpretation'),
  importanceLevel: confidenceEnum.default('medium'),
  sourceReference: z.string().min(1),
});

export const dialogueSchema = z.object({
  id: z.string().optional(),
  speaker: z.string().min(1),
  dialogue: z.string().min(1),
  chapterId: z.string().min(1),
  sceneId: nullableUnspecifiedString,
  sourceReference: z.string().min(1),
});

export const chapterAnalysisOutputSchema = z.object({
  chapterId: z.string().min(1),
  characters: z.array(characterSchema),
  locations: z.array(locationSchema),
  scenes: z.array(sceneSchema),
  events: z.array(eventSchema),
  dialogues: z.array(dialogueSchema),
  analysisStatus: z.literal('completed'),
});

export const analyzeChapterRequestSchema = z.object({
  projectId: z.string().trim().min(1, 'projectId is required.'),
  storyId: z.string().trim().min(1, 'storyId is required.'),
  chapter: z.object({
    id: z.string().trim().min(1, 'chapter.id is required.'),
    title: z.string().trim().min(1, 'chapter.title is required.'),
    content: z.string().trim().min(1, 'chapter.content cannot be empty.'),
    order: z.number().int().nonnegative().optional(),
  }),
  existingCharacters: z
    .array(
      z.object({
        name: z.string().min(1),
        aliases: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  provider: z.string().trim().optional(),
});

export const ANALYSIS_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    chapterId: { type: 'string' },
    analysisStatus: { type: 'string', enum: ['completed'] },
    characters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          aliases: { type: 'array', items: { type: 'string' } },
          gender: { type: 'string', nullable: true },
          age: { type: 'string', nullable: true },
          physicalAppearance: { type: 'string', nullable: true },
          hairColorAndStyle: { type: 'string', nullable: true },
          eyeColor: { type: 'string', nullable: true },
          clothing: { type: 'string', nullable: true },
          personalityTraits: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                trait: { type: 'string' },
                basis: { type: 'string', enum: ['explicit', 'interpretation'] },
              },
              required: ['trait', 'basis'],
            },
          },
          abilitiesAndPowers: { type: 'array', items: { type: 'string' } },
          relationships: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                characterName: { type: 'string' },
                relationship: { type: 'string' },
                basis: { type: 'string', enum: ['explicit', 'interpretation'] },
              },
              required: ['characterName', 'relationship', 'basis'],
            },
          },
          roleInStory: { type: 'string', nullable: true },
          roleBasis: { type: 'string', enum: ['explicit', 'interpretation'] },
          firstAppearance: { type: 'string', nullable: true },
          explicitFacts: { type: 'array', items: { type: 'string' } },
          interpretations: { type: 'array', items: { type: 'string' } },
          sourcePassage: { type: 'string' },
          confidenceLevel: { type: 'string', enum: ['high', 'medium', 'low'] },
        },
        required: [
          'name',
          'aliases',
          'gender',
          'age',
          'physicalAppearance',
          'hairColorAndStyle',
          'eyeColor',
          'clothing',
          'personalityTraits',
          'abilitiesAndPowers',
          'relationships',
          'roleInStory',
          'roleBasis',
          'firstAppearance',
          'explicitFacts',
          'interpretations',
          'sourcePassage',
          'confidenceLevel',
        ],
      },
    },
    locations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          environment: { type: 'string', nullable: true },
          weather: { type: 'string', nullable: true },
          timeOfDay: { type: 'string', nullable: true },
          importantObjects: { type: 'array', items: { type: 'string' } },
          atmosphereAndMood: { type: 'string', nullable: true },
          moodBasis: { type: 'string', enum: ['explicit', 'interpretation'] },
          charactersPresent: { type: 'array', items: { type: 'string' } },
          sourcePassage: { type: 'string' },
        },
        required: [
          'name',
          'description',
          'environment',
          'weather',
          'timeOfDay',
          'importantObjects',
          'atmosphereAndMood',
          'moodBasis',
          'charactersPresent',
          'sourcePassage',
        ],
      },
    },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sceneId: { type: 'string' },
          chapterId: { type: 'string' },
          sceneTitle: { type: 'string' },
          location: { type: 'string', nullable: true },
          time: { type: 'string', nullable: true },
          charactersPresent: { type: 'array', items: { type: 'string' } },
          events: { type: 'array', items: { type: 'string' } },
          emotionalTone: { type: 'string', nullable: true },
          toneBasis: { type: 'string', enum: ['explicit', 'interpretation'] },
          environment: { type: 'string', nullable: true },
          startPosition: { type: 'integer' },
          endPosition: { type: 'integer' },
          sourcePassage: { type: 'string' },
        },
        required: [
          'sceneId',
          'chapterId',
          'sceneTitle',
          'location',
          'time',
          'charactersPresent',
          'events',
          'emotionalTone',
          'toneBasis',
          'environment',
          'startPosition',
          'endPosition',
          'sourcePassage',
        ],
      },
    },
    events: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          order: { type: 'integer' },
          description: { type: 'string' },
          charactersInvolved: { type: 'array', items: { type: 'string' } },
          location: { type: 'string', nullable: true },
          action: { type: 'string' },
          emotionalSignificance: { type: 'string', nullable: true },
          significanceBasis: {
            type: 'string',
            enum: ['explicit', 'interpretation'],
          },
          importanceLevel: { type: 'string', enum: ['high', 'medium', 'low'] },
          sourceReference: { type: 'string' },
        },
        required: [
          'order',
          'description',
          'charactersInvolved',
          'location',
          'action',
          'emotionalSignificance',
          'significanceBasis',
          'importanceLevel',
          'sourceReference',
        ],
      },
    },
    dialogues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          speaker: { type: 'string' },
          dialogue: { type: 'string' },
          chapterId: { type: 'string' },
          sceneId: { type: 'string', nullable: true },
          sourceReference: { type: 'string' },
        },
        required: [
          'speaker',
          'dialogue',
          'chapterId',
          'sceneId',
          'sourceReference',
        ],
      },
    },
  },
  required: [
    'chapterId',
    'analysisStatus',
    'characters',
    'locations',
    'scenes',
    'events',
    'dialogues',
  ],
};
