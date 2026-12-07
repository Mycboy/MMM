import { z } from 'zod';
import {
  ASPECT_RATIOS,
  IMAGE_QUALITIES,
  artDirectionSchema,
} from './imageGenerationSchema.js';

export const CHARACTER_REFERENCE_VIEW_TYPES = [
  'initial_design',
  'front_view',
  'side_view',
  'back_view',
  'expression_sheet',
  'outfit_reference',
];

export const VIEW_TYPE_TO_LABEL = {
  initial_design: 'Initial Design',
  front_view: 'Front View',
  side_view: 'Side View',
  back_view: 'Back View',
  expression_sheet: 'Facial Expression',
  outfit_reference: 'Outfit Reference',
};

export const characterProfileForRefSchema = z.object({
  characterId: z.string().trim().min(1),
  canonicalName: z.string().trim().min(1),
  aliases: z.array(z.string()).default([]),
  gender: z.string().optional().default('Not established'),
  age: z.string().optional().default('Not established'),
  roleInStory: z.string().optional().default('Not established'),
  faceShape: z.string().optional().default('Not established'),
  skinTone: z.string().optional().default('Not established'),
  eyeShapeAndColor: z.string().optional().default('Not established'),
  hairColor: z.string().optional().default('Not established'),
  hairLengthAndStyle: z.string().optional().default('Not established'),
  bodyTypeAndHeight: z.string().optional().default('Not established'),
  distinctiveFeatures: z.array(z.string()).default([]),
  scarsMarksAccessories: z.array(z.string()).default([]),
  defaultOutfit: z.string().optional().default('Not established'),
  upperBodyClothing: z.string().optional().default('Not established'),
  lowerBodyClothing: z.string().optional().default('Not established'),
  footwear: z.string().optional().default('Not established'),
  accessories: z.array(z.string()).default([]),
  personalityTraits: z.array(z.string()).default([]),
});

export const generateCharacterReferenceRequestSchema = z.object({
  projectId: z.string().trim().min(1, 'projectId is required.'),
  storyId: z.string().optional().default(''),
  format: z.enum(['manga', 'manhwa']),
  character: characterProfileForRefSchema,
  viewType: z.enum(CHARACTER_REFERENCE_VIEW_TYPES),
  artDirection: artDirectionSchema.default({}),
  settings: z
    .object({
      aspectRatio: z.enum(ASPECT_RATIOS).default('3:4'),
      quality: z.enum(IMAGE_QUALITIES).default('1K'),
    })
    .default({}),
  approvedBaseReference: z
    .object({
      imageId: z.string().min(1),
      label: z.string().default('Initial Design'),
      mimeType: z
        .enum(['image/png', 'image/jpeg', 'image/webp'])
        .default('image/png'),
      base64Data: z.string().min(1),
    })
    .nullable()
    .optional(),
});
