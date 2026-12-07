import {
  generateSceneStoryboard,
  regenerateSinglePanel,
} from './storyboardGenerationService.js';

export async function planSceneStoryboard(input, providerClient) {
  return generateSceneStoryboard(input, providerClient);
}

export async function regenerateStoryboardPanel(input, providerClient) {
  return regenerateSinglePanel(input, providerClient);
}
