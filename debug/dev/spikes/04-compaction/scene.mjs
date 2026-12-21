// Print the same request used by the extension, using only the practice story.
import { draftPrompt } from '../../../../src/draft.js';
import { sample } from '../../../scene.js';

console.log(JSON.stringify(draftPrompt(sample)));
